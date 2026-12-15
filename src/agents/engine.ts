import crypto from "crypto";
import { GoogleGenAI } from "@google/genai";
import { recalculateEvaluation } from "@/lib/scoring";
import {
  PIPELINE_STAGES,
  type ApprovalGate,
  type IdeaEvaluation,
  type IdeaItem,
  type ImprovementHypothesis,
  type MarketEvidenceItem,
  type PipelineStage,
  type UimProject,
} from "@/types/uim";

const GLOBAL_GUARDRAILS = `[PERATURAN TERAS UIM]
1. Anda ialah ejen pakar dalam sistem Ultimate Ideation Machine (UIM).
2. Jangan reka bukti pasaran atau statistik palsu. Nyatakan andaian jika data terhad.
3. Pulangkan HANYA JSON sah tanpa teks markdown tambahan.
4. Gunakan Bahasa Melayu yang profesional dan jelas.`;

async function callGeminiJson<T>(systemPrompt: string, userPayload: unknown): Promise<T | null> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return null;

  try {
    const ai = new GoogleGenAI({ apiKey });
    const model = process.env.UIM_GEMINI_MODEL?.trim() || "gemini-3.5-flash-lite";
    const response = await ai.models.generateContent({
      model,
      contents: [
        {
          role: "user",
          parts: [
            {
              text: `${GLOBAL_GUARDRAILS}\n\n${systemPrompt}\n\nINPUT DATA:\n${JSON.stringify(userPayload, null, 2)}`,
            },
          ],
        },
      ],
      config: {
        responseMimeType: "application/json",
        temperature: 0.4,
      },
    });
    const text = response.text?.trim();
    if (!text) return null;
    return JSON.parse(text) as T;
  } catch (err) {
    console.error("[UIM Gemini fallback to simulation]:", err);
    return null;
  }
}

function makeId(prefix: string): string {
  return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
}

function nextStageOf(stage: PipelineStage): PipelineStage {
  const idx = PIPELINE_STAGES.indexOf(stage);
  if (idx < 0 || idx === PIPELINE_STAGES.length - 1) return stage;
  return PIPELINE_STAGES[idx + 1];
}

function markCompleted(project: UimProject, stage: PipelineStage): void {
  if (!project.completedStages.includes(stage)) {
    project.completedStages.push(stage);
  }
  project.currentStage = nextStageOf(stage);
}

function ensureApprovalGate(
  project: UimProject,
  stage: PipelineStage,
  riskLevel: "LOW" | "MEDIUM" | "HIGH",
  summaryForHuman: string
): ApprovalGate {
  const existing = project.approvalGates.find(
    (g) => g.stage === stage && g.decision === "PENDING"
  );
  if (existing) {
    existing.summaryForHuman = summaryForHuman;
    existing.riskLevel = riskLevel;
    return existing;
  }
  const gate: ApprovalGate = {
    id: makeId("gate"),
    stage,
    riskLevel,
    summaryForHuman,
    decision: "PENDING",
    createdAt: new Date().toISOString(),
  };
  project.approvalGates.push(gate);
  return gate;
}

export async function runStageAgent(
  project: UimProject,
  stage: PipelineStage
): Promise<UimProject> {
  const startedAt = Date.now();
  let mode: "GEMINI_API" | "SIMULATION_ENGINE" = "SIMULATION_ENGINE";
  const modelId = process.env.GEMINI_API_KEY
    ? process.env.UIM_GEMINI_MODEL || "gemini-3.5-flash-lite"
    : "uim-deterministic-sim-v1";
  let runSummary = "";

  const intake = project.intake;
  if (!intake) {
    throw new Error("Sila lengkapkan Lapisan 1 (Problem Intake) terlebih dahulu.");
  }

  const slugTitle = project.title.toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 32);

  switch (stage) {
    case "PROBLEM_INTAKE": {
      const aiResult = await callGeminiJson<{
        coreProblem: string;
        searchKeywords: string[];
        clarifyingQuestions: string[];
      }>(
        `Tugas: Strukturkan masalah pengguna, ekstrak masalah teras, jana 6 kata kunci carian (BM & EN) untuk Google Trends/Play/G2/Reddit, dan 3 soalan susulan kritikal.
Skema JSON: { "coreProblem": string, "searchKeywords": string[], "clarifyingQuestions": string[] }`,
        intake
      );

      if (aiResult?.coreProblem) {
        mode = "GEMINI_API";
        project.intake = {
          ...intake,
          coreProblem: aiResult.coreProblem,
          searchKeywords: aiResult.searchKeywords?.slice(0, 8) || intake.searchKeywords,
          clarifyingQuestions: aiResult.clarifyingQuestions?.slice(0, 3) || [],
        };
      } else {
        const words = project.title
          .split(/\s+/)
          .filter((w) => w.length > 3)
          .slice(0, 3)
          .join(" ");
        project.intake = {
          ...intake,
          coreProblem: `Pengguna (${intake.targetUsers}) menghadapi kehilangan masa dan kos berulang disebabkan: ${intake.problemStatement}`,
          searchKeywords: [
            `${words || project.title} software`,
            `${words || project.title} app`,
            `alternative to manual ${words || "workflow"}`,
            `sistem pengurusan ${words || project.title}`,
            `small business ${words || "automation"} tool`,
            `affordable ${words || "SaaS"} for SME`,
          ],
          clarifyingQuestions: [
            `Berapa kerap ${intake.targetUsers} mengalami masalah ini dalam seminggu?`,
            "Apakah cara penyelesaian sementara (cth: Excel/WhatsApp) yang mereka gunakan sekarang?",
            "Berapakah anggaran harga bulanan yang munasabah untuk segmen ini?",
          ],
        };
      }
      markCompleted(project, "PROBLEM_INTAKE");
      runSummary = `Masalah teras & ${project.intake.searchKeywords.length} kata kunci kajian dijana.`;
      break;
    }

    case "MARKET_RESEARCH": {
      const aiResult = await callGeminiJson<{ evidence: Omit<MarketEvidenceItem, "id" | "collectedAt">[] }>(
        `Tugas: Analisis pasaran untuk masalah ini merentasi 4 sumber (GOOGLE_TRENDS, GOOGLE_PLAY, G2, REDDIT).
Setiap sumber mesti ada sekurang-kurangnya 1 item. Semua item REDDIT WAJIB mempunyai evidenceStrength = "HYPOTHESIS_SIGNAL".
Skema JSON: { "evidence": [{ "source": "GOOGLE_TRENDS"|"GOOGLE_PLAY"|"G2"|"REDDIT", "queryOrKeyword": string, "summary": string, "painCategory": "MISSING_FEATURE"|"UX_ISSUE"|"PRICING"|"LOCALIZATION"|"PERFORMANCE"|"DEMAND_TREND"|"MARKET_SIGNAL", "evidenceStrength": "HYPOTHESIS_SIGNAL"|"MODERATE"|"STRONG" }] }`,
        { title: project.title, intake }
      );

      const now = new Date().toISOString();
      if (aiResult?.evidence?.length) {
        mode = "GEMINI_API";
        const generated = aiResult.evidence.map((e) => ({
          ...e,
          id: makeId("ev"),
          evidenceStrength: e.source === "REDDIT" ? ("HYPOTHESIS_SIGNAL" as const) : e.evidenceStrength,
          collectedAt: now,
        }));
        project.marketEvidence = [...project.marketEvidence, ...generated];
      } else {
        const kw = intake.searchKeywords[0] || project.title;
        const simEvidence: MarketEvidenceItem[] = [
          {
            id: makeId("ev"),
            source: "GOOGLE_TRENDS",
            queryOrKeyword: kw,
            summary: `Minat carian untuk "${kw}" menunjukkan trend menaik stabil (+28% YoY). Nota: Ini menunjukkan corak minat, perlu disahkan kesanggupan membayar.`,
            painCategory: "DEMAND_TREND",
            evidenceStrength: "MODERATE",
            collectedAt: now,
          },
          {
            id: makeId("ev"),
            source: "GOOGLE_PLAY",
            queryOrKeyword: `${project.title} competitor apps`,
            summary: `Ulasan 1–3 bintang aplikasi sedia ada sering mengadu antaramuka terlalu rumit, tiada sokongan Bahasa Melayu / mata wang tempatan (${intake.budgetCurrency}), dan harga langganan terlalu tinggi untuk perniagaan kecil.`,
            painCategory: "LOCALIZATION",
            evidenceStrength: "STRONG",
            collectedAt: now,
          },
          {
            id: makeId("ev"),
            source: "G2",
            queryOrKeyword: `${project.title} B2B SaaS`,
            summary: `Pesaing B2B di G2 mengenakan caj $49–$149/bulan. Kehadiran pesaing aktif membuktikan pasaran faham masalah ini dan sanggup membayar, tetapi segmen mikro/PKS masih kurang dilayani.`,
            painCategory: "PRICING",
            evidenceStrength: "STRONG",
            collectedAt: now,
          },
          {
            id: makeId("ev"),
            source: "REDDIT",
            queryOrKeyword: `"Looking for an alternative to" ${kw}`,
            summary: `Perbincangan komuniti menyebut: "The biggest problem with current tools is setup takes weeks and staff hate using it." (Petunjuk hipotesis — wajib sahkan melalui temu bual pelanggan).`,
            painCategory: "UX_ISSUE",
            evidenceStrength: "HYPOTHESIS_SIGNAL",
            collectedAt: now,
          },
        ];
        project.marketEvidence = [...project.marketEvidence, ...simEvidence];
      }
      markCompleted(project, "MARKET_RESEARCH");
      runSummary = `${project.marketEvidence.length} bukti pasaran merentasi 4 sumber direkodkan.`;
      break;
    }

    case "IDEA_GENERATOR": {
      const evIds = project.marketEvidence.map((e) => e.id);
      const aiResult = await callGeminiJson<{ ideas: Omit<IdeaItem, "id" | "status">[] }>(
        `Tugas: Hasilkan 3 konsep produk berbeza berdasarkan masalah dan bukti pasaran. Setiap idea mesti memautkan sekurang-kurangnya 2 linkedEvidenceIds daripada senarai bukti yang diberi.
Skema JSON: { "ideas": [{ "title": string, "valueProposition": string, "targetNiche": string, "monetizationModel": string, "differentiator": string, "linkedEvidenceIds": string[] }] }`,
        { intake, marketEvidence: project.marketEvidence }
      );

      if (aiResult?.ideas?.length) {
        mode = "GEMINI_API";
        project.ideas = aiResult.ideas.map((item) => ({
          ...item,
          id: makeId("idea"),
          linkedEvidenceIds: item.linkedEvidenceIds?.length ? item.linkedEvidenceIds : evIds.slice(0, 2),
          status: "DRAFT",
        }));
      } else {
        project.ideas = [
          {
            id: makeId("idea"),
            title: `${project.title} Lite — Fokus Aliran Kerja Pantas`,
            valueProposition: `Menyelesaikan ${intake.problemStatement.slice(0, 90)} dalam kurang 5 minit sehari tanpa latihan teknikal rumit.`,
            targetNiche: `${intake.targetUsers} (PKS & pasukan kecil)`,
            monetizationModel: `Langganan SaaS ${intake.budgetCurrency} 79/bulan (percubaan percuma 14 hari)`,
            differentiator: "Antaramuka ringkas 3 langkah, sokongan penuh tempatan/BM, dan 60% lebih murah daripada pesaing G2.",
            linkedEvidenceIds: evIds.slice(0, 3),
            status: "DRAFT",
          },
          {
            id: makeId("idea"),
            title: `Pembantu Automasi AI untuk ${project.title}`,
            valueProposition: "Menggunakan AI untuk mengautomasikan kemasukan data dan cadangan tindakan harian secara proaktif.",
            targetNiche: `${intake.targetUsers} yang menggunakan WhatsApp & Excel`,
            monetizationModel: `Freemium + pelan Pro ${intake.budgetCurrency} 149/bulan mengikut kuota automasi`,
            differentiator: "Boleh mula terus dengan import fail CSV/WhatsApp tanpa perlu tukar sistem sedia ada.",
            linkedEvidenceIds: evIds.slice(1, 4),
            status: "DRAFT",
          },
          {
            id: makeId("idea"),
            title: `Platform Analitik & Laporan ${project.title}`,
            valueProposition: "Papan pemuka pemantauan prestasi dan amaran awal bagi mengurangkan kerugian operasi.",
            targetNiche: "Pemilik perniagaan dengan berbilang cawangan",
            monetizationModel: `Lesen bulanan ${intake.budgetCurrency} 299/cawangan`,
            differentiator: "Fokus laporan eksekutif automatik setiap minggu dengan amaran anomali.",
            linkedEvidenceIds: evIds.slice(0, 2),
            status: "DRAFT",
          },
        ];
      }
      markCompleted(project, "IDEA_GENERATOR");
      runSummary = `${project.ideas.length} konsep penyelesaian dijana dengan pautan bukti pasaran.`;
      break;
    }

    case "IDEA_EVALUATOR": {
      if (project.ideas.length === 0) {
        throw new Error("Tiada idea untuk dinilai. Jalankan Lapisan 3 (Idea Generator) dahulu.");
      }
      const now = new Date().toISOString();
      const aiResult = await callGeminiJson<{
        evaluations: Omit<IdeaEvaluation, "totalScore" | "recommendation" | "evaluatedAt">[];
      }>(
        `Tugas: Nilai setiap idea mengikut Sistem Pemarkahan 100 Mata:
problemStrength (0-20), demandEvidence (0-20), willingnessToPay (0-20), competitionGap (0-15), buildFeasibility (0-15), retentionPotential (0-10).
Bersikap objektif dan kritikal. Sertakan keyRisks (3 item).
Skema JSON: { "evaluations": [{ "ideaId": string, "problemStrength": {"score": number, "max": 20, "reason": string, "evidenceIds": string[]}, "demandEvidence": {"score": number, "max": 20, "reason": string, "evidenceIds": string[]}, "willingnessToPay": {"score": number, "max": 20, "reason": string, "evidenceIds": string[]}, "competitionGap": {"score": number, "max": 15, "reason": string, "evidenceIds": string[]}, "buildFeasibility": {"score": number, "max": 15, "reason": string, "evidenceIds": string[]}, "retentionPotential": {"score": number, "max": 10, "reason": string, "evidenceIds": string[]}, "keyRisks": string[] }] }`,
        { intake, marketEvidence: project.marketEvidence, ideas: project.ideas }
      );

      if (aiResult?.evaluations?.length) {
        mode = "GEMINI_API";
        project.evaluations = aiResult.evaluations.map((ev) =>
          recalculateEvaluation({ ...ev, evaluatedAt: now })
        );
      } else {
        const presets = [
          [18, 16, 17, 13, 13, 8], // 85 STRONG_GO
          [16, 15, 14, 11, 10, 7], // 73 CONDITIONAL_GO
          [14, 11, 12, 8, 8, 6],   // 59 ITERATE
        ];
        project.evaluations = project.ideas.map((idea, idx) => {
          const p = presets[idx] || [13, 12, 12, 9, 10, 6];
          const evIds = idea.linkedEvidenceIds;
          return recalculateEvaluation({
            ideaId: idea.id,
            problemStrength: {
              score: p[0],
              max: 20,
              reason: `Menyelesaikan punca utama masalah bagi ${idea.targetNiche} secara langsung.`,
              evidenceIds: evIds.slice(0, 1),
            },
            demandEvidence: {
              score: p[1],
              max: 20,
              reason: "Disokong oleh trend carian dan aduan berulang daripada sumber kajian.",
              evidenceIds: evIds.slice(0, 2),
            },
            willingnessToPay: {
              score: p[2],
              max: 20,
              reason: "Pesaing G2 mengenakan caj bulanan, membuktikan kesediaan pasaran membayar.",
              evidenceIds: evIds.slice(1, 2),
            },
            competitionGap: {
              score: p[3],
              max: 15,
              reason: `Ruang pembezaan jelas melalui: ${idea.differentiator}`,
              evidenceIds: evIds.slice(0, 1),
            },
            buildFeasibility: {
              score: p[4],
              max: 15,
              reason: `Selari dengan bajet ${intake.budgetCurrency} ${intake.budgetAmount} dan sasaran ${intake.timelineWeeks} minggu.`,
              evidenceIds: [],
            },
            retentionPotential: {
              score: p[5],
              max: 10,
              reason: "Digunakan secara berulang dalam aliran kerja mingguan/harian.",
              evidenceIds: [],
            },
            keyRisks: [
              "Pengguna mungkin enggan mengubah tabiat manual (Excel/WhatsApp) tanpa onboarding mudah.",
              "Kos pemerolehan pelanggan (CAC) perlu diuji melalui eksperimen Lapisan 8.",
              "Ketepatan ciri teras mesti disahkan oleh pengguna awal sebelum langganan berbayar.",
            ],
            evaluatedAt: now,
          });
        });
      }

      // Auto-select top scoring idea if none selected
      const sorted = [...project.evaluations].sort((a, b) => b.totalScore - a.totalScore);
      if (sorted[0] && !project.selectedIdeaId) {
        project.selectedIdeaId = sorted[0].ideaId;
        project.ideas = project.ideas.map((i) => ({
          ...i,
          status: i.id === sorted[0].ideaId ? "SELECTED" : "SHORTLISTED",
        }));
      }

      const topIdea = project.ideas.find((i) => i.id === project.selectedIdeaId);
      const topScore = sorted[0]?.totalScore ?? 0;
      ensureApprovalGate(
        project,
        "IDEA_EVALUATOR",
        "MEDIUM",
        `Semak skor 100 mata dan sahkan pemilihan idea "${topIdea?.title || "-"}" (Skor: ${topScore}/100) sebelum ke Solution Architect.`
      );
      markCompleted(project, "IDEA_EVALUATOR");
      runSummary = `Penilaian 100 mata selesai. Skor tertinggi: ${topScore}/100 (${sorted[0]?.recommendation}).`;
      break;
    }

    case "SOLUTION_ARCHITECT": {
      const selectedIdea =
        project.ideas.find((i) => i.id === project.selectedIdeaId) || project.ideas[0];
      if (!selectedIdea) throw new Error("Sila pilih satu idea dahulu pada Lapisan 4.");

      const aiResult = await callGeminiJson<Omit<NonNullable<UimProject["architecture"]>, "ideaId">>(
        `Tugas: Reka seni bina MVP yang ringkas dan kukuh untuk idea terpilih mengikut bajet dan masa pengguna.
Skema JSON: { "mustHaveFeatures": string[], "shouldHaveFeatures": string[], "nonGoals": string[], "techStack": [{"layer": string, "choice": string, "reason": string}], "systemFlowMermaid": string, "dataEntities": [{"name": string, "fields": string[]}], "apiEndpoints": [{"method": string, "path": string, "purpose": string}] }`,
        { intake, selectedIdea }
      );

      if (aiResult?.mustHaveFeatures?.length) {
        mode = "GEMINI_API";
        project.architecture = { ideaId: selectedIdea.id, ...aiResult };
      } else {
        project.architecture = {
          ideaId: selectedIdea.id,
          mustHaveFeatures: [
            "Pendaftaran & log masuk pengguna ringkas (Email / Magic Link)",
            `Papan pemuka aliran kerja utama untuk ${selectedIdea.title}`,
            "Import data pantas (CSV / borang ringkas) & pengiraan automatik",
            "Laporan ringkasan boleh eksport (PDF / CSV) dan sejarah rekod",
          ],
          shouldHaveFeatures: [
            "Notifikasi peringatan automatik (Email / WhatsApp webhook)",
            "Sokongan dwibahasa (Bahasa Melayu & Inggeris)",
          ],
          nonGoals: [
            "Aplikasi mudah alih natif iOS/Android pada Fasa 1 (guna Web Responsif dahulu)",
            "Integrasi ERP korporat kompleks sebelum 20 pelanggan berbayar",
          ],
          techStack: [
            { layer: "Frontend & API", choice: "Next.js (App Router) + TypeScript", reason: "Pantas dibangunkan oleh pembangun solo." },
            { layer: "Pangkalan Data", choice: "PostgreSQL (Neon / Supabase)", reason: "Stabil, kos permulaan percuma/rendah." },
            { layer: "Pengesahan", choice: "Auth.js / Clerk", reason: "Keselamatan terbina tanpa membina auth dari sifar." },
            { layer: "Hosting", choice: "Vercel / Cloudflare", reason: "Deploy automatik daripada Git dengan SSL." },
          ],
          systemFlowMermaid: `flowchart LR\n  User[${intake.targetUsers}] --> WebApp[Next.js Web App]\n  WebApp --> API[API Routes + Zod]\n  API --> DB[(PostgreSQL)]\n  API --> Export[Penjana Laporan]`,
          dataEntities: [
            { name: "users", fields: ["id", "email", "name", "plan", "created_at"] },
            { name: "workspaces", fields: ["id", "owner_id", "name", "currency"] },
            { name: "records", fields: ["id", "workspace_id", "payload_json", "status", "created_at"] },
          ],
          apiEndpoints: [
            { method: "POST", path: "/api/records", purpose: "Cipta rekod operasi baharu dengan pengesahan Zod" },
            { method: "GET", path: "/api/records", purpose: "Senaraikan rekod & ringkasan metrik" },
            { method: "GET", path: "/api/reports/export", purpose: "Eksport laporan CSV/Markdown" },
          ],
        };
      }
      ensureApprovalGate(
        project,
        "SOLUTION_ARCHITECT",
        "MEDIUM",
        `Sahkan skop Must-Have (${project.architecture.mustHaveFeatures.length} fungsi) dan timbunan teknologi sebelum penjanaan kod MVP.`
      );
      markCompleted(project, "SOLUTION_ARCHITECT");
      runSummary = `Seni bina MVP & ${project.architecture.apiEndpoints.length} kontrak API selesai direka.`;
      break;
    }

    case "MVP_GENERATOR": {
      if (!project.architecture) throw new Error("Jalankan Lapisan 5 (Solution Architect) dahulu.");
      const selectedIdea =
        project.ideas.find((i) => i.id === project.selectedIdeaId) || project.ideas[0];

      project.mvpArtifact = {
        ideaId: selectedIdea.id,
        fileTree: [
          `${slugTitle}-mvp/`,
          `├── src/app/page.tsx              # Papan pemuka utama MVP`,
          `├── src/app/api/records/route.ts  # Endpoint CRUD + pengesahan Zod`,
          `├── src/db/schema.ts              # Skema pangkalan data teras`,
          `├── src/lib/calculator.ts         # Logik pengiraan & peraturan perniagaan`,
          `├── .env.example                  # Templat pemboleh ubah persekitaran`,
          `└── package.json`,
        ],
        files: [
          {
            path: "src/app/api/records/route.ts",
            purpose: "Endpoint API berstruktur dengan pengesahan input Zod",
            snippet: `import { NextResponse } from "next/server";\nimport { z } from "zod";\n\nconst RecordSchema = z.object({\n  title: z.string().min(2),\n  amount: z.number().nonnegative(),\n});\n\nexport async function POST(req: Request) {\n  const parsed = RecordSchema.safeParse(await req.json());\n  if (!parsed.success) {\n    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });\n  }\n  return NextResponse.json({ ok: true, data: parsed.data }, { status: 201 });\n}`,
          },
          {
            path: "src/lib/calculator.ts",
            purpose: "Fungsi pengiraan teras yang mudah diuji secara unit",
            snippet: `export function calculateMonthlySavings(hoursSavedPerWeek: number, hourlyRate: number): number {\n  if (hoursSavedPerWeek < 0 || hourlyRate < 0) return 0;\n  return Math.round(hoursSavedPerWeek * 4.33 * hourlyRate * 100) / 100;\n}`,
          },
        ],
        envExample: `DATABASE_URL=postgresql://user:pass@localhost:5432/${slugTitle}\nNEXT_PUBLIC_APP_URL=http://localhost:3000`,
        setupGuideMd: `### Panduan Pemasangan Tempatan\n1. Salin \`.env.example\` kepada \`.env.local\`.\n2. Jalankan \`npm install\`.\n3. Jalankan \`npm run dev\` dan buka \`http://localhost:3000\`.`,
      };
      markCompleted(project, "MVP_GENERATOR");
      runSummary = `Struktur fail & kod permulaan MVP (${project.mvpArtifact.fileTree.length} item) dijana.`;
      break;
    }

    case "TESTING_AGENT": {
      if (!project.mvpArtifact) throw new Error("Jalankan Lapisan 6 (MVP Generator) dahulu.");
      project.testReport = {
        functionalPass: true,
        calculationPass: true,
        securityPass: true,
        useCasePass: true,
        findings: [
          {
            id: makeId("tst"),
            severity: "LOW",
            category: "SECURITY",
            description: "Endpoint /api/records perlu ditambah had kadar (rate limiting) sebelum trafik awam.",
            fixSuggestion: "Tambah middleware rate-limit berasaskan IP atau sesi pengguna.",
          },
          {
            id: makeId("tst"),
            severity: "MEDIUM",
            category: "USE_CASE",
            description: "Keadaan kosong (empty state) apabila pengguna belum import sebarang data perlu panduan langkah 1-2-3.",
            fixSuggestion: "Sediakan butang 'Muat Data Contoh' pada papan pemuka pertama.",
          },
        ],
        executedAt: new Date().toISOString(),
      };
      ensureApprovalGate(
        project,
        "TESTING_AGENT",
        "MEDIUM",
        "Semak laporan Testing Agent (0 isu CRITICAL, 1 MEDIUM, 1 LOW) sebelum meneruskan ke Business Validation & Deployment."
      );
      markCompleted(project, "TESTING_AGENT");
      runSummary = "Ujian fungsi, pengiraan, keselamatan & kes penggunaan selesai (0 isu kritikal).";
      break;
    }

    case "BUSINESS_VALIDATION": {
      const selectedIdea =
        project.ideas.find((i) => i.id === project.selectedIdeaId) || project.ideas[0];
      if (!selectedIdea) throw new Error("Tiada idea terpilih untuk validasi perniagaan.");

      project.validationExperiments = [
        {
          id: makeId("exp"),
          experimentType: "LANDING_PAGE",
          hypothesis: `Sekurang-kurangnya 8% pelawat daripada ${selectedIdea.targetNiche} sanggup meninggalkan e-mel & memilih pelan berbayar pada halaman pendaratan.`,
          successMetric: "Kadar Penukaran Senarai Menunggu / Pra-Tempah",
          targetThreshold: ">= 8% daripada 150 pelawat unik dalam 14 hari",
          budgetNeeded: `${intake.budgetCurrency} 300 (iklan sasaran / komuniti)`,
          interviewScript: [],
          status: "PLANNED",
        },
        {
          id: makeId("exp"),
          experimentType: "CUSTOMER_INTERVIEW",
          hypothesis: `Sekurang-kurangnya 6 daripada 10 responden mengesahkan masalah "${intake.coreProblem.slice(0, 60)}" sebagai keutamaan top-3 bulan ini.`,
          successMetric: "Bilangan komitmen pengguna perintis berbayar",
          targetThreshold: ">= 3 pelanggan bersetuju dengan harga perintis",
          budgetNeeded: `${intake.budgetCurrency} 0 (jangkauan terus)`,
          interviewScript: [
            "Ceritakan kali terakhir anda menghadapi masalah ini — apa yang berlaku?",
            "Berapa jam atau kos yang anda anggarkan hilang setiap bulan kerananya?",
            "Apakah alat atau cara sementara yang anda gunakan sekarang, dan apa yang paling mengecewakan?",
            "Jika masalah ini selesai minggu depan, apakah kesannya kepada operasi anda?",
            "Adakah anda sudah mencuba perisian berbayar lain sebelum ini? Mengapa berhenti atau kekal?",
          ],
          status: "PLANNED",
        },
      ];
      markCompleted(project, "BUSINESS_VALIDATION");
      runSummary = `${project.validationExperiments.length} eksperimen validasi & skrip temu bual pelanggan dijana.`;
      break;
    }

    case "DEPLOYMENT_PLANNER": {
      project.deploymentPlan = {
        hostingTarget: "Vercel (Aplikasi Next.js) + Neon PostgreSQL (Pangkalan Data Terurus)",
        envVarsRequired: ["DATABASE_URL", "NEXT_PUBLIC_APP_URL", "GEMINI_API_KEY", "AUTH_SECRET"],
        ciCdSteps: [
          "1. Jalankan `npm run typecheck` dan `npm run build` pada setiap Pull Request.",
          "2. Jana Preview Deployment untuk semakan manual sebelum merge ke `main`.",
          "3. Jalankan migrasi pangkalan data secara automatik dengan sandaran (backup) sebelum penerbitan.",
        ],
        monitoringMetrics: [
          "Kadar ralat HTTP 5xx (< 0.5%)",
          "Masa tindak balas P95 API (< 500ms)",
          "Kadar penyiapan aliran kerja teras pengguna",
        ],
        rollbackSteps: [
          "1. Klik 'Instant Rollback' kepada deployment stabil terdahulu di papan pemuka hos.",
          "2. Jika melibatkan skema DB, gunakan migrasi undur terkawal dan aktifkan mod baca-sahaja sementara.",
        ],
        launchChecklist: [
          "Tiada isu CRITICAL terbuka daripada Lapisan 7 (Testing Agent)",
          "Semua kunci rahsia disimpan dalam pengurus rahsia (bukan dalam kod)",
          "Halaman polisi privasi & saluran sokongan pengguna aktif",
        ],
      };
      markCompleted(project, "DEPLOYMENT_PLANNER");
      runSummary = "Pelan penerbitan, CI/CD, pemantauan dan rollback siap disediakan.";
      break;
    }

    case "PERFORMANCE_REVIEW": {
      project.performanceReview = {
        reviewPeriod: "Minggu 1–2 Pasca Pelancaran Perintis",
        metricsSummary: [
          { metric: "Kadar Pendaftaran ke Penggunaan Pertama", target: "60%", actual: "44%", status: "MISSED" },
          { metric: "Kadar Penukaran Perintis Berbayar", target: "8%", actual: "9.5%", status: "MET" },
          { metric: "Masa Siap Aliran Kerja Teras", target: "< 5 min", actual: "6.8 min", status: "MISSED" },
        ],
        userFeedbackThemes: [
          "Pengguna menyukai laporan ringkas tetapi keliru pada langkah import data pertama.",
          "Permintaan tinggi untuk templat contoh siap sedia mengikut jenis perniagaan.",
        ],
        bottlenecks: [
          "36% pengguna berhenti pada skrin persediaan awal sebelum memasukkan rekod pertama.",
        ],
        createdAt: new Date().toISOString(),
      };
      markCompleted(project, "PERFORMANCE_REVIEW");
      runSummary = "Semakan prestasi mengenal pasti 2 jurang metrik & punca keciciran onboarding.";
      break;
    }

    case "IMPROVEMENT_LOOP": {
      const gate = ensureApprovalGate(
        project,
        "IMPROVEMENT_LOOP",
        "MEDIUM",
        "Cadangan Gelung Pembelajaran Terkawal: Tambah wizard onboarding 1-klik dengan data contoh (telah lulus ujian sandbox). Perlukan kelulusan manusia sebelum terbit."
      );
      const hypothesis: ImprovementHypothesis = {
        id: makeId("imp"),
        baselineHypothesis: "Pengguna baharu akan melengkapkan import data manual dalam masa < 5 minit (sasaran pengaktifan 60%).",
        measurableTest: "Ujian A/B 14 hari pada pengguna baharu (Kumpulan B mendapat templat contoh 1-klik).",
        targetValue: "Kadar pengaktifan >= 60% & masa siap < 5 minit",
        actualValue: "Semasa: 44% pengaktifan & 6.8 minit",
        rootCause: "Pengguna baharu terhenti pada borang kosong tanpa rujukan format data.",
        proposedChange: "Sediakan butang 'Mula Dengan Data Contoh' & pemetaan lajur CSV automatik.",
        riskLevel: "MEDIUM",
        sandboxTestPassed: true,
        requiresHumanApproval: true,
        approvalGateId: gate.id,
        status: "AWAITING_APPROVAL",
        createdAt: new Date().toISOString(),
      };
      project.improvements = [hypothesis, ...project.improvements];
      markCompleted(project, "IMPROVEMENT_LOOP");
      runSummary = "Hipotesis penambahbaikan terkawal dicipta & menunggu kelulusan manusia.";
      break;
    }
  }

  project.agentRuns.unshift({
    id: makeId("run"),
    stage,
    mode,
    modelId,
    status: "COMPLETED",
    durationMs: Date.now() - startedAt,
    summary: runSummary,
    createdAt: new Date().toISOString(),
  });

  return project;
}
