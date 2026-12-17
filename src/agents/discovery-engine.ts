import crypto from "crypto";
import { GoogleGenAI } from "@google/genai";
import {
  calculateCostsFromHours,
  clamp100,
  evaluatePlatformFit,
  normalizeProblem,
} from "@/lib/discovery-scoring";
import type {
  AiEnhancementIdea,
  ChatProposedChange,
  DiscoveredProblem,
  IdeaDiscovery,
  MarketConfig,
  PlatformChoice,
  ProjectBlueprint,
  RateConfig,
  SeverityLevel,
  TailoredAnalysis,
} from "@/types/discovery";

function did(prefix: string): string {
  return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
}

async function callGeminiJson<T>(prompt: string): Promise<T | null> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return null;
  try {
    const ai = new GoogleGenAI({ apiKey });
    const model = process.env.UIM_GEMINI_MODEL?.trim() || "gemini-3.5-flash-lite";
    const res = await ai.models.generateContent({
      model,
      contents: [{ role: "user", parts: [{ text: prompt }] }],
      config: { responseMimeType: "application/json", temperature: 0.4 },
    });
    const text = res.text?.trim();
    if (!text) return null;
    return JSON.parse(text) as T;
  } catch (err) {
    console.error("[Discovery Gemini fallback]:", err);
    return null;
  }
}

export async function runDiscoveryAgent(input: {
  ideaTitle: string;
  userIdeaNotes?: string;
  userRequestedPages?: string[];
  targetUsersHint?: string;
  market: MarketConfig;
  rate: RateConfig;
  maxBudget: number | null;
}): Promise<IdeaDiscovery> {
  const now = new Date().toISOString();
  const { ideaTitle, userIdeaNotes, userRequestedPages, targetUsersHint, market, rate, maxBudget } = input;
  const langLabel = market.exportLanguage === "EN" ? "English" : "Bahasa Melayu";

  const aiProblems = await callGeminiJson<{
    problems: {
      title: string;
      affectedUsers: string;
      frequency: "HARIAN" | "MINGGUAN" | "BULANAN";
      impact: string;
      factors: { impact: number; frequency: number; reach: number; noAlternative: number };
      evidenceHint: string;
      confidence: "TINGGI" | "SEDERHANA" | "ANDAIAN";
    }[];
    aiEnhancements?: {
      title: string;
      category: "PENYELESAIAN_MASALAH" | "UX" | "AUTOMASI" | "PENGEWANGAN" | "PERKEMBANGAN";
      detail: string;
      howItUnitesWithUserIdea: string;
    }[];
  }>(
    `Anda ialah Pakar Penemuan & Pembangunan Produk.
Idea Asal Pengguna (TERAS UTAMA): "${ideaTitle}".
Penerangan Idea Pengguna: "${userIdeaNotes || "Gunakan tajuk idea pengguna sebagai teras"}".
Halaman Diminta Pengguna: ${JSON.stringify(userRequestedPages || [])}.
Pasaran: ${market.region} (${market.currency}). Sasaran pengguna: ${targetUsersHint || "Teka sasaran paling tepat"}.

Tugas anda ada DUA bahagian yang saling melengkapi:
1. Hasilkan 7 masalah sebenar berkaitan idea pengguna ini (2 TINGGI >=70, 3 SEDERHANA 40-69, 2 RENDAH <40).
2. Hasilkan 4 "aiEnhancements" — iaitu cadangan perkembangan & penambahbaikan terperinci DARI SUDUT AI yang boleh BERSATU dengan idea pengguna supaya projek lebih lengkap, mantap, dan boleh dikembangkan jangka panjang (tanpa membuang idea asal pengguna).

Gunakan ${langLabel}. Pulangkan HANYA JSON sah:
{
  "problems": [
    {
      "title": string,
      "affectedUsers": string,
      "frequency": "HARIAN"|"MINGGUAN"|"BULANAN",
      "impact": string,
      "factors": { "impact": 0-100, "frequency": 0-100, "reach": 0-100, "noAlternative": 0-100 },
      "evidenceHint": string,
      "confidence": "TINGGI"|"SEDERHANA"|"ANDAIAN"
    }
  ],
  "aiEnhancements": [
    {
      "title": string,
      "category": "PENYELESAIAN_MASALAH"|"UX"|"AUTOMASI"|"PENGEWANGAN"|"PERKEMBANGAN",
      "detail": string,
      "howItUnitesWithUserIdea": string
    }
  ]
}`
  );

  let problems: DiscoveredProblem[];
  if (aiProblems?.problems?.length) {
    problems = aiProblems.problems.map((p) =>
      normalizeProblem({
        id: did("prob"),
        title: p.title,
        affectedUsers: p.affectedUsers,
        frequency: p.frequency || "MINGGUAN",
        impact: p.impact,
        severity: "MEDIUM",
        severityScore: 50,
        factors: p.factors || { impact: 60, frequency: 60, reach: 50, noAlternative: 50 },
        evidenceHint: p.evidenceHint,
        confidence: p.confidence || "SEDERHANA",
        source: "AI",
        selected: true,
      })
    );
  } else {
    const audience = targetUsersHint || `Pengguna & pengendali ${ideaTitle}`;
    const fallbackSeeds = [
      {
        title: `Proses manual lambat & banyak kesilapan dalam ${ideaTitle}`,
        freq: "HARIAN" as const,
        impact: "Membazir 1–2 jam setiap hari dan menyebabkan aduan pelanggan.",
        factors: { impact: 88, frequency: 90, reach: 78, noAlternative: 65 },
        hint: "Aduan berulang di Google Play & komuniti perniagaan tempatan.",
        conf: "TINGGI" as const,
      },
      {
        title: `Tiada penjejakan status masa nyata untuk pengguna ${ideaTitle}`,
        freq: "HARIAN" as const,
        impact: "Pelanggan terpaksa bertanya berulang kali melalui WhatsApp/panggilan.",
        factors: { impact: 82, frequency: 85, reach: 75, noAlternative: 60 },
        hint: "Ulasan 1–3 bintang aplikasi pesaing menyebut status tidak dikemas kini.",
        conf: "TINGGI" as const,
      },
      {
        title: `Kos perisian pesaing terlalu tinggi untuk segmen ${market.region}`,
        freq: "BULANAN" as const,
        impact: "Peniaga kecil terpaksa kekal guna Excel/kertas kerana harga langganan mahal.",
        factors: { impact: 70, frequency: 55, reach: 70, noAlternative: 55 },
        hint: "Perbandingan harga pesaing di G2 & perbincangan Reddit.",
        conf: "SEDERHANA" as const,
      },
      {
        title: "Antaramuka pesaing terlalu rumit untuk staf baharu",
        freq: "MINGGUAN" as const,
        impact: "Latihan staf mengambil masa lama dan kadar penggunaan rendah.",
        factors: { impact: 60, frequency: 65, reach: 55, noAlternative: 50 },
        hint: "Tema ulasan UX negatif pada aplikasi kategori berkaitan.",
        conf: "SEDERHANA" as const,
      },
      {
        title: "Laporan prestasi & jualan sukar dieksport untuk semakan pemilik",
        freq: "MINGGUAN" as const,
        impact: "Keputusan perniagaan dibuat berdasarkan agak-agak tanpa data.",
        factors: { impact: 58, frequency: 52, reach: 50, noAlternative: 45 },
        hint: "Permintaan ciri eksport PDF/CSV yang kerap disebut pengguna.",
        conf: "SEDERHANA" as const,
      },
      {
        title: "Kurang sokongan bahasa tempatan & format mata wang setempat",
        freq: "BULANAN" as const,
        impact: "Menyebabkan kekeliruan resit/invois dan kurang mesra pengguna tempatan.",
        factors: { impact: 38, frequency: 35, reach: 40, noAlternative: 30 },
        hint: "Andaian berdasarkan jurang penyetempatan — perlu disahkan.",
        conf: "ANDAIAN" as const,
      },
      {
        title: "Tiada mod gelap & penyesuaian tema jenama sendiri",
        freq: "BULANAN" as const,
        impact: "Kesan estetik kecil tetapi membantu penjenamaan jangka panjang.",
        factors: { impact: 25, frequency: 25, reach: 30, noAlternative: 20 },
        hint: "Permintaan tambahan Fasa 2.",
        conf: "ANDAIAN" as const,
      },
    ];

    problems = fallbackSeeds.map((s) =>
      normalizeProblem({
        id: did("prob"),
        title: s.title,
        affectedUsers: audience,
        frequency: s.freq,
        impact: s.impact,
        severity: "MEDIUM",
        severityScore: 50,
        factors: s.factors,
        evidenceHint: s.hint,
        confidence: s.conf,
        source: "AI",
        selected: s.factors.impact >= 55,
      })
    );
  }

  const platformFit = evaluatePlatformFit(ideaTitle, maxBudget, market.region);
  const costs = calculateCostsFromHours(
    market.region,
    rate.hourlyRate,
    rate.type,
    platformFit.recommended
  );

  const selectedIds = problems.filter((p) => p.selected).map((p) => p.id);
  const customization = {
    selectedProblemIds: selectedIds.length ? selectedIds : problems.slice(0, 3).map((p) => p.id),
    severityOverrides: {},
    platformOverride: null,
    maxBudget,
    timelineWeeks: 6,
    targetUsersOverride: targetUsersHint,
    mustHaveFeatures: [],
    excludedFeatures: [],
    stackTemplate:
      platformFit.recommended === "NATIVE_APP"
        ? ("REACT_NATIVE_EXPO" as const)
        : ("NEXTJS" as const),
  };

  const aiEnhancements: AiEnhancementIdea[] = aiProblems?.aiEnhancements?.length
    ? aiProblems.aiEnhancements.map((e) => ({
        id: did("enh"),
        title: e.title,
        category: e.category || "PERKEMBANGAN",
        detail: e.detail,
        howItUnitesWithUserIdea: e.howItUnitesWithUserIdea,
        selected: true,
      }))
    : [
        {
          id: did("enh"),
          title: `Automasi Peringatan & Status Masa Nyata untuk ${ideaTitle}`,
          category: "AUTOMASI",
          detail: "Menghantar kemas kini status automatik (WhatsApp/E-mel) apabila rekod atau tempahan berubah status.",
          howItUnitesWithUserIdea: "Menguatkan aliran teras idea anda supaya pelanggan tidak perlu bertanya berulang kali.",
          selected: true,
        },
        {
          id: did("enh"),
          title: "Papan Pemuka Analitik & Amaran Awal Pemilik",
          category: "PENYELESAIAN_MASALAH",
          detail: "Ringkasan KPI harian, kadar siap, dan amaran automatik jika terdapat kelewatan operasi.",
          howItUnitesWithUserIdea: "Memberi pemilik data konkrit daripada setiap transaksi yang dijalankan dalam sistem anda.",
          selected: true,
        },
        {
          id: did("enh"),
          title: "Onboarding 1-Klik & Templat Contoh Sedia Guna",
          category: "UX",
          detail: "Pengguna baharu terus nampak cara sistem berfungsi dalam < 2 minit tanpa skrin kosong.",
          howItUnitesWithUserIdea: "Memastikan pengguna benar-benar kekal menggunakan idea anda selepas pendaftaran pertama.",
          selected: true,
        },
        {
          id: did("enh"),
          title: "Pelan Naik Taraf Berperingkat (PKS → Berbilang Cawangan)",
          category: "PERKEMBANGAN",
          detail: "Seni bina siap sokong berbilang staf/cawangan dan pelan langganan Pro untuk pertumbuhan jangka panjang.",
          howItUnitesWithUserIdea: "Membolehkan projek anda berkembang daripada MVP kecil kepada platform berpendapatan berulang.",
          selected: false,
        },
      ];

  return {
    id: did("disc"),
    ideaTitle,
    userIdeaNotes,
    userRequestedPages,
    strictUserIdeaMode: true,
    aiEnhancements,
    targetUsersHint,
    market,
    rate,
    status: "DISCOVERED",
    problems,
    costs,
    platformFit,
    customization,
    chatHistory: [],
    versions: [
      {
        version: 1,
        label: "v1 — Penemuan Awal AI",
        createdAt: now,
        customization,
      },
    ],
    createdAt: now,
    updatedAt: now,
  };
}

export async function runTailoredAnalysisAgent(
  discovery: IdeaDiscovery
): Promise<TailoredAnalysis> {
  const activePlatform: PlatformChoice =
    discovery.customization.platformOverride || discovery.platformFit.recommended;
  const recalculatedCosts = calculateCostsFromHours(
    discovery.market.region,
    discovery.rate.hourlyRate,
    discovery.rate.type,
    activePlatform
  );
  discovery.costs = recalculatedCosts;

  const selectedProblems = discovery.problems
    .filter((p) => p.selected)
    .map((p) => ({
      ...p,
      severity: discovery.customization.severityOverrides[p.id] || p.severity,
    }));

  const maxBudget = discovery.customization.maxBudget;
  const overBudget =
    maxBudget !== null &&
    maxBudget > 0 &&
    recalculatedCosts.totalBuildExpected > maxBudget;

  const selectedEnhancements = (discovery.aiEnhancements || []).filter((e) => e.selected);

  const aiResult = await callGeminiJson<
    Omit<TailoredAnalysis, "finalCostSummary" | "finalPlatform">
  >(
    `Anda ialah Arkitek Produk & Perniagaan. Jana Analisis Tersuai yang MENYATUKAN idea asal pengguna + cadangan perkembangan AI terpilih untuk projek "${discovery.ideaTitle}".
Idea Asal Pengguna: "${discovery.userIdeaNotes || discovery.ideaTitle}".
Cadangan Perkembangan AI Yang Dipilih Pengguna Untuk Disatukan: ${JSON.stringify(selectedEnhancements.map((e) => ({ title: e.title, detail: e.detail })))}
Pasaran: ${discovery.market.region} (${discovery.market.currency}).
Platform muktamad: ${activePlatform}. Timbunan dipilih: ${discovery.customization.stackTemplate}.
Tempoh: ${discovery.customization.timelineWeeks} minggu. Bajet maksimum: ${maxBudget ?? "Tiada had ditetapkan"}.
Masalah dipilih pengguna: ${JSON.stringify(selectedProblems.map((p) => ({ title: p.title, severity: p.severity })))}
Ciri wajib tambahan pengguna: ${JSON.stringify(discovery.customization.mustHaveFeatures)}
Ciri dikecualikan pengguna: ${JSON.stringify(discovery.customization.excludedFeatures)}

Pulangkan HANYA JSON sah dalam ${discovery.market.exportLanguage === "EN" ? "English" : "Bahasa Melayu"}:
{
  "executiveSummary": string,
  "focusProblems": [{ "problemTitle": string, "severity": "HIGH"|"MEDIUM"|"LOW", "proposedSolution": string }],
  "features": { "must": string[], "should": string[], "later": string[] },
  "risks": [{ "title": string, "level": "HIGH"|"MEDIUM"|"LOW", "mitigation": string }],
  "techStack": [{ "layer": string, "choice": string, "reason": string }],
  "weeklyPlan": [{ "week": string, "focus": string, "deliverable": string }],
  "pricingModel": string,
  "fitScore": number
}`
  );

  const budgetAdvice = overBudget
    ? `Anggaran kos bina (${recalculatedCosts.currency} ${recalculatedCosts.totalBuildExpected.toLocaleString()}) melebihi bajet anda (${recalculatedCosts.currency} ${maxBudget?.toLocaleString()}). Cadangan: fokus pada 3 ciri Must-Have sahaja atau guna mod PWA dahulu.`
    : maxBudget
    ? `Anggaran kos (${recalculatedCosts.currency} ${recalculatedCosts.totalBuildExpected.toLocaleString()}) berada dalam lingkungan bajet anda (${recalculatedCosts.currency} ${maxBudget.toLocaleString()}).`
    : "Tiada had bajet ditetapkan — pelan disusun mengikut skop MVP paling cekap.";

  if (aiResult?.executiveSummary) {
    return {
      ...aiResult,
      fitScore: clamp100(aiResult.fitScore || (overBudget ? 68 : 84)),
      finalPlatform: activePlatform,
      finalCostSummary: {
        estimatedExpected: recalculatedCosts.totalBuildExpected,
        userMaxBudget: maxBudget,
        overBudget,
        budgetAdvice,
      },
    };
  }

  const isNative = discovery.customization.stackTemplate === "REACT_NATIVE_EXPO";
  return {
    executiveSummary: `Projek "${discovery.ideaTitle}" disasarkan untuk menyelesaikan ${selectedProblems.length} masalah utama melalui platform ${activePlatform} dalam masa ${discovery.customization.timelineWeeks} minggu bagi pasaran ${discovery.market.region}.`,
    focusProblems: selectedProblems.map((p) => ({
      problemTitle: p.title,
      severity: p.severity,
      proposedSolution: `Modul automasi khusus yang memendekkan proses kepada < 2 minit dengan paparan status masa nyata.`,
    })),
    features: {
      must: [
        "Log masuk & peranan pengguna (Pemilik / Staf / Pelanggan)",
        "Dashboard Utama dengan kad KPI & status langsung",
        `Aliran kerja teras bagi ${discovery.ideaTitle}`,
        ...discovery.customization.mustHaveFeatures,
      ],
      should: [
        "Notifikasi automatik (E-mel / WhatsApp)",
        "Eksport laporan CSV / PDF",
      ],
      later: [
        "Integrasi gerbang pembayaran penuh & program kesetiaan",
        "Aplikasi mudah alih natif berasingan (jika mula dengan Web/PWA)",
      ],
    },
    finalCostSummary: {
      estimatedExpected: recalculatedCosts.totalBuildExpected,
      userMaxBudget: maxBudget,
      overBudget,
      budgetAdvice,
    },
    risks: [
      {
        title: "Skop MVP terlalu besar (Scope Creep)",
        level: "HIGH",
        mitigation: "Kunci hanya ciri Must-Have untuk Fasa 1 dan tangguhkan ciri tambahan ke Fasa 2.",
      },
      {
        title: "Pengguna awal enggan tukar tabiat manual",
        level: "MEDIUM",
        mitigation: "Sediakan data contoh 1-klik dan aliran onboarding < 3 minit.",
      },
      {
        title: "Kos operasi API meningkat jika trafik naik mendadak",
        level: "LOW",
        mitigation: "Pasang had kadar (rate limit) dan caching pada panggilan API.",
      },
    ],
    finalPlatform: activePlatform,
    techStack: isNative
      ? [
          { layer: "Mobile App", choice: "React Native + Expo + TypeScript", reason: "Satu codebase untuk iOS & Android." },
          { layer: "Backend API", choice: "Next.js Route Handlers / Supabase", reason: "Pantas dibina dan berskala." },
          { layer: "Pangkalan Data", choice: "PostgreSQL (Neon / Supabase)", reason: "Stabil & selamat untuk data transaksi." },
          { layer: "Deploy", choice: "EAS Build + Vercel API", reason: "CI/CD automatik tanpa urus pelayan." },
        ]
      : [
          { layer: "Frontend & API", choice: "Next.js (App Router) + TypeScript + Tailwind", reason: "Responsif telefon (PWA) & desktop dalam satu projek." },
          { layer: "Pengesahan Data", choice: "Zod", reason: "Elak ralat input pada semua endpoint API." },
          { layer: "Pangkalan Data", choice: "PostgreSQL + Drizzle ORM", reason: "Skema kukuh, mudah diselenggara." },
          { layer: "Hosting", choice: "Vercel", reason: "Deploy terus daripada GitHub dengan SSL." },
        ],
    weeklyPlan: [
      { week: "Minggu 1", focus: "Asas, Auth & Skema Data", deliverable: "Projek berjalan + jadual DB + log masuk." },
      { week: "Minggu 2–3", focus: "Dashboard & Aliran Kerja Teras", deliverable: "Semua skrin Must-Have berfungsi." },
      { week: "Minggu 4", focus: "Laporan, Notifikasi & Responsif", deliverable: "Paparan telefon tegak & eksport siap." },
      { week: `Minggu 5–${Math.max(5, discovery.customization.timelineWeeks)}`, focus: "Ujian QA & Pelancaran", deliverable: "Ujian lulus 100% + deploy produksi." },
    ],
    pricingModel:
      discovery.market.region === "MALAYSIA"
        ? "Freemium (percuma 14 hari) + Pelan Asas RM 59/bulan + Pelan Pro RM 149/bulan."
        : "14-day free trial + Starter $19/mo + Pro $49/mo.",
    fitScore: overBudget ? 68 : 86,
  };
}

export async function runBlueprintAgent(
  discovery: IdeaDiscovery
): Promise<ProjectBlueprint> {
  const slug =
    discovery.ideaTitle
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 36) || "new-project";
  const isNative = discovery.customization.stackTemplate === "REACT_NATIVE_EXPO";
  const prefix = isNative ? "app" : "src/app";
  const compPrefix = isNative ? "components" : "src/components";

  const aiBp = await callGeminiJson<ProjectBlueprint>(
    `Anda ialah Principal Software Architect. BINA BETUL-BETUL DARIPADA CADANGAN IDEA PENGGUNA — JANGAN tukar atau reka konsep lain.
Projek Pengguna: "${discovery.ideaTitle}".
Cadangan Idea Pengguna: "${discovery.userIdeaNotes || discovery.ideaTitle}".
Halaman/Ciri Diminta Pengguna: ${JSON.stringify(discovery.userRequestedPages || [])}.
Timbunan: ${discovery.customization.stackTemplate}. Prefix laluan fail: ${prefix}.
Ciri Wajib: ${JSON.stringify(discovery.analysis?.features.must || [])}
Masalah Fokus: ${JSON.stringify(discovery.problems.filter((p) => p.selected).map((p) => p.title))}

WAJIB sertakan:
1. sitemap (>= 5 skrin, WAJIB masukkan halaman yang diminta pengguna + Dashboard di /dashboard, Login, Rekod utama, Butiran, Tetapan) dengan laluan, filePath, dataUsed, accessRoles, layoutNotes.
2. dashboardLayout dengan navigationStyle dan >= 4 widgets (name, location, componentFile, purpose).
3. screens, dataModel (>= 3 jadual + sampleRecord), apiContracts (>= 4 endpoint), rolesAndPermissions, designTokens, tasks (>= 6 tugasan bernombor T-01..T-06 dengan files, steps, acceptanceCriteria), testPlan, deployPlan.

Pulangkan HANYA JSON sah mengikut struktur ProjectBlueprint (projectSlug = "${slug}").`
  );

  if (
    aiBp &&
    Array.isArray(aiBp.sitemap) &&
    aiBp.sitemap.length >= 4 &&
    Array.isArray(aiBp.dashboardLayout?.widgets) &&
    aiBp.dashboardLayout.widgets.length >= 2 &&
    Array.isArray(aiBp.tasks) &&
    aiBp.tasks.length >= 4 &&
    Array.isArray(aiBp.dataModel) &&
    Array.isArray(aiBp.apiContracts)
  ) {
    return { ...aiBp, projectSlug: slug };
  }

  return {
    projectSlug: slug,
    sitemap: [
      {
        screenName: "Halaman Utama / Landing",
        route: "/",
        filePath: `${prefix}/page.tsx`,
        dataUsed: ["public_summary"],
        accessRoles: ["Awam"],
        layoutNotes: "Hero ringkas, penerangan nilai, dan butang CTA ke /login atau /dashboard.",
      },
      {
        screenName: "Log Masuk & Daftar",
        route: "/login",
        filePath: `${prefix}/login/page.tsx`,
        dataUsed: ["users"],
        accessRoles: ["Awam"],
        layoutNotes: "Borang e-mel & kata laluan responsif di tengah skrin.",
      },
      {
        screenName: "Dashboard Utama",
        route: "/dashboard",
        filePath: `${prefix}/dashboard/page.tsx`,
        dataUsed: ["kpi_summary", "recent_items", "alerts"],
        accessRoles: ["Pemilik", "Staf"],
        layoutNotes:
          "Bar sisi navigasi di desktop (menu bawah di telefon), 4 kad KPI di atas, carta trend di kiri, dan jadual aktiviti terkini di kanan.",
      },
      {
        screenName: "Pengurusan Rekod Utama",
        route: "/dashboard/items",
        filePath: `${prefix}/dashboard/items/page.tsx`,
        dataUsed: ["items", "categories"],
        accessRoles: ["Pemilik", "Staf"],
        layoutNotes: "Bar carian, penapis status, butang '+ Tambah Baharu', dan senarai kad/jadual responsif.",
      },
      {
        screenName: "Butiran & Tindakan Item",
        route: "/dashboard/items/[id]",
        filePath: `${prefix}/dashboard/items/[id]/page.tsx`,
        dataUsed: ["item_detail", "activity_logs"],
        accessRoles: ["Pemilik", "Staf"],
        layoutNotes: "Paparan butiran penuh, kemas kini status, dan log sejarah.",
      },
      {
        screenName: "Laporan & Tetapan",
        route: "/dashboard/settings",
        filePath: `${prefix}/dashboard/settings/page.tsx`,
        dataUsed: ["workspace_settings", "team_members"],
        accessRoles: ["Pemilik"],
        layoutNotes: "Tetapan jenama, mata wang, eksport CSV, dan pengurusan staf.",
      },
    ],
    dashboardLayout: {
      navigationStyle:
        isNative
          ? "Bottom Tab Navigation (Utama, Rekod, Analitik, Profil)"
          : "Sidebar Kiri (Desktop) + Bottom Navigation / Drawer (Telefon Tegak)",
      widgets: [
        {
          name: "Bar KPI Ringkasan (4 Kad)",
          location: "Bahagian Atas Dashboard (/dashboard)",
          componentFile: `${compPrefix}/dashboard/KpiCards.tsx`,
          purpose: "Memaparkan jumlah rekod aktif, kadar siap, penjimatan masa, dan amaran segera.",
        },
        {
          name: "Carta Prestasi Mingguan",
          location: "Lajur Kiri Tengah (/dashboard)",
          componentFile: `${compPrefix}/dashboard/TrendChart.tsx`,
          purpose: "Visualisasi trend operasi 7–30 hari.",
        },
        {
          name: "Senarai Tindakan & Status Langsung",
          location: "Lajur Kanan Tengah (/dashboard)",
          componentFile: `${compPrefix}/dashboard/RecentActivityTable.tsx`,
          purpose: "Membenarkan staf mengemas kini status terus dalam 1 klik.",
        },
        {
          name: "Panel Cipta Pantas (Quick Action)",
          location: "Bucu Kanan Atas Header Dashboard",
          componentFile: `${compPrefix}/dashboard/QuickCreateModal.tsx`,
          purpose: "Menambah rekod baharu dalam < 30 saat tanpa meninggalkan dashboard.",
        },
      ],
    },
    screens: [
      { name: "Landing", route: "/", blocks: ["Hero", "Ciri Utama", "CTA Mula"] },
      { name: "Log Masuk", route: "/login", blocks: ["Borang Auth", "Lupa Kata Laluan"] },
      { name: "Dashboard Utama", route: "/dashboard", blocks: ["4 Kad KPI", "Carta Trend", "Jadual Aktiviti", "Butang Tambah"] },
      { name: "Senarai Rekod", route: "/dashboard/items", blocks: ["Carian & Penapis", "Jadual/Kad Rekod", "Borang Tambah"] },
      { name: "Tetapan", route: "/dashboard/settings", blocks: ["Profil Perniagaan", "Eksport Laporan"] },
    ],
    dataModel: [
      {
        table: "users",
        fields: ["id (UUID PK)", "email (TEXT UNIQUE)", "name (TEXT)", "role ('OWNER'|'STAFF'|'CUSTOMER')", "created_at (TIMESTAMPTZ)"],
        relations: "1 user memiliki banyak workspaces / records",
        sampleRecord: `{ "id": "u-01", "email": "admin@contoh.my", "name": "Ahmad", "role": "OWNER" }`,
      },
      {
        table: "items",
        fields: ["id (UUID PK)", "owner_id (UUID FK)", "title (TEXT)", "status ('PENDING'|'IN_PROGRESS'|'DONE')", "amount (NUMERIC)", "notes (TEXT)", "created_at (TIMESTAMPTZ)"],
        relations: "items.owner_id → users.id",
        sampleRecord: `{ "id": "it-01", "title": "Rekod Pertama", "status": "IN_PROGRESS", "amount": 120 }`,
      },
      {
        table: "activity_logs",
        fields: ["id (UUID PK)", "item_id (UUID FK)", "actor_id (UUID FK)", "action (TEXT)", "created_at (TIMESTAMPTZ)"],
        relations: "activity_logs.item_id → items.id",
        sampleRecord: `{ "id": "log-01", "item_id": "it-01", "action": "STATUS_UPDATED_TO_DONE" }`,
      },
    ],
    apiContracts: [
      { method: "GET", path: "/api/dashboard/summary", roles: ["Pemilik", "Staf"], input: "Query: range=7d|30d", output: "{ kpis, trend[], recentItems[] }" },
      { method: "GET", path: "/api/items", roles: ["Pemilik", "Staf"], input: "Query: q, status", output: "{ items[] }" },
      { method: "POST", path: "/api/items", roles: ["Pemilik", "Staf"], input: "{ title, amount, notes } (Zod validated)", output: "201 { item }" },
      { method: "PATCH", path: "/api/items/[id]", roles: ["Pemilik", "Staf"], input: "{ status?, title?, amount? }", output: "200 { item }" },
      { method: "DELETE", path: "/api/items/[id]", roles: ["Pemilik"], input: "Path param id", output: "200 { deleted: true }" },
    ],
    rolesAndPermissions: [
      { role: "Pemilik (OWNER)", permissions: ["Akses penuh Dashboard", "Cipta/Sunting/Padam rekod", "Urus tetapan & eksport laporan"] },
      { role: "Staf (STAFF)", permissions: ["Lihat Dashboard", "Cipta & kemas kini status rekod"] },
      { role: "Pelanggan (CUSTOMER)", permissions: ["Lihat halaman awam & status pesanan sendiri"] },
    ],
    designTokens: {
      primaryColor: "#4f46e5 (Indigo) / #f97316 (Oren pilihan)",
      surfaceColor: "#090d16 (Latar Gelap) atau #ffffff (Kad Cerah)",
      fontFamily: "Inter / System UI Sans",
      spacingScale: "4px base (p-4 / gap-4 telefon, p-6 / gap-6 desktop)",
    },
    tasks: [
      {
        id: "T-01",
        phase: "Fasa 1: Asas Projek",
        title: "Sediakan projek, TypeScript, Tailwind & pemboleh ubah persekitaran",
        files: ["package.json", "tsconfig.json", ".env.example", ".gitignore"],
        steps: ["Pasang dependensi teras", "Sediakan .env.example tanpa rahsia sebenar", "Sahkan npm run typecheck lulus"],
        acceptanceCriteria: "npm run typecheck & npm run build lulus dengan 0 ralat.",
      },
      {
        id: "T-02",
        phase: "Fasa 1: Data & API",
        title: "Bina model data, skema Zod & endpoint CRUD /api/items + /api/dashboard/summary",
        files: ["src/types/domain.ts", "src/app/api/items/route.ts", "src/app/api/dashboard/summary/route.ts"],
        steps: ["Takrifkan jadual users, items, activity_logs", "Tambah pengesahan Zod pada POST/PATCH", "Uji status kod 200/201/400"],
        acceptanceCriteria: "Semua 5 endpoint API mengembalikan JSON sah dan menolak input tidak sah (400).",
      },
      {
        id: "T-03",
        phase: "Fasa 2: Dashboard & Navigasi",
        title: "Bina Dashboard Utama (/dashboard) dengan 4 widget & navigasi responsif",
        files: [
          `${prefix}/dashboard/page.tsx`,
          `${compPrefix}/dashboard/KpiCards.tsx`,
          `${compPrefix}/dashboard/TrendChart.tsx`,
          `${compPrefix}/dashboard/RecentActivityTable.tsx`,
        ],
        steps: ["Bina susun atur sidebar desktop + drawer/tab bawah telefon", "Sambung kad KPI & jadual ke /api/dashboard/summary"],
        acceptanceCriteria: "Dashboard memaparkan data sebenar dan muat kemas di skrin telefon tegak (375px).",
      },
      {
        id: "T-04",
        phase: "Fasa 2: Pengurusan Rekod",
        title: "Bina halaman Senarai & Butiran (/dashboard/items & /dashboard/items/[id])",
        files: [`${prefix}/dashboard/items/page.tsx`, `${prefix}/dashboard/items/[id]/page.tsx`],
        steps: ["Tambah carian, penapis status, modal cipta baharu, dan kemas kini status"],
        acceptanceCriteria: "Pengguna boleh cipta, cari, ubah status dan padam rekod tanpa ralat.",
      },
      {
        id: "T-05",
        phase: "Fasa 3: Pengesahan & Tetapan",
        title: "Bina halaman Log Masuk (/login) dan Tetapan (/dashboard/settings)",
        files: [`${prefix}/login/page.tsx`, `${prefix}/dashboard/settings/page.tsx`],
        steps: ["Sambung pengesahan pengguna dan eksport laporan CSV"],
        acceptanceCriteria: "Pengguna tidak log masuk diarahkan ke /login; eksport CSV memuat turun fail sah.",
      },
      {
        id: "T-06",
        phase: "Fasa 4: Ujian & Pelancaran",
        title: "Jalankan ujian akhir, semak keselamatan rahsia & deploy ke produksi",
        files: ["docs/07-testing.md", "docs/08-deploy.md"],
        steps: ["Jalankan typecheck & production build", "Sahkan .env.local tidak dikomit", "Deploy ke hos pilihan"],
        acceptanceCriteria: "URL produksi memulangkan HTTP 200 dan aliran utama berfungsi hujung-ke-hujung.",
      },
    ],
    testPlan: {
      unitTests: [
        "Pengesahan skema Zod menolak amaun negatif dan tajuk kosong",
        "Pengiraan ringkasan KPI memulangkan angka tepat termasuk keadaan kosong (0 rekod)",
      ],
      e2eFlows: [
        "Log masuk → buka /dashboard → cipta rekod baharu → sahkan muncul dalam jadual",
        "Ubah status rekod → muat semula halaman → sahkan status kekal",
      ],
      edgeCases: [
        "Paparan skrin telefon tegak (375×667) tiada limpahan mendatar",
        "Keadaan tanpa data (empty state) memaparkan panduan langkah pertama",
      ],
    },
    deployPlan: {
      hosting: isNative ? "Expo EAS (App) + Vercel (Backend API)" : "Vercel (Next.js) + Neon PostgreSQL",
      envVars: ["DATABASE_URL", "NEXT_PUBLIC_APP_URL", "AUTH_SECRET"],
      launchChecklist: [
        "Semua tugasan T-01 hingga T-06 ditandakan [x] dan lulus kriteria penerimaan",
        "Tiada kunci rahsia dalam repositori Git",
        "Pemantauan ralat dan sandaran pangkalan data diaktifkan",
      ],
    },
  };
}

export async function runDiscoveryChatAgent(
  discovery: IdeaDiscovery,
  userMessage: string,
  contextTag?: string
): Promise<{ reply: string; proposedChange?: ChatProposedChange }> {
  const aiRes = await callGeminiJson<{
    reply: string;
    proposedChange?: {
      summary: string;
      patch: ChatProposedChange["patch"];
    } | null;
  }>(
    `Anda ialah Penasihat Produk AI dalam sesi perancangan projek "${discovery.ideaTitle}".
Konteks kad yang diklik pengguna: ${contextTag || "Umum"}.
Pasaran: ${discovery.market.region} (${discovery.market.currency}).
Platform semasa: ${discovery.customization.platformOverride || discovery.platformFit.recommended}.
Bajet maksimum semasa: ${discovery.customization.maxBudget ?? "Belum ditetapkan"}.
Masalah sedia ada: ${JSON.stringify(discovery.problems.map((p) => ({ title: p.title, severity: p.severity, selected: p.selected })))}
Ciri wajib semasa: ${JSON.stringify(discovery.customization.mustHaveFeatures)}

Mesej pengguna: "${userMessage}"

Tugas anda:
1. Jawab soalan pengguna dengan terperinci, jelas dan praktikal dalam ${discovery.market.exportLanguage === "EN" ? "English" : "Bahasa Melayu"}.
2. Jika pengguna meminta atau membayangkan perubahan pada pelan (contoh: tukar platform ke PWA/Web/App, ubah bajet, tambah ciri baharu, tambah masalah baharu, ubah tempoh), sertakan objek "proposedChange" supaya pengguna boleh klik "Guna Perubahan Ini". Jika sekadar soalan penerangan, biarkan "proposedChange": null.

Pulangkan HANYA JSON sah:
{
  "reply": string,
  "proposedChange": {
    "summary": string,
    "patch": {
      "platformOverride"?: "NATIVE_APP"|"WEB_APP"|"PWA"|"BOTH",
      "maxBudget"?: number,
      "timelineWeeks"?: number,
      "addMustHaveFeature"?: string,
      "addProblemTitle"?: string,
      "addProblemSeverity"?: "HIGH"|"MEDIUM"|"LOW"
    }
  } | null
}`
  );

  if (aiRes?.reply) {
    return {
      reply: aiRes.reply,
      proposedChange: aiRes.proposedChange
        ? {
            id: did("chg"),
            summary: aiRes.proposedChange.summary,
            applied: false,
            ignored: false,
            patch: aiRes.proposedChange.patch || {},
          }
        : undefined,
    };
  }

  // Deterministic smart fallback
  const lower = userMessage.toLowerCase();
  let proposedChange: ChatProposedChange | undefined;

  if (/pwa|web app|mobile app|natif|kedua/.test(lower)) {
    const target: PlatformChoice = /pwa/.test(lower)
      ? "PWA"
      : /natif|mobile app/.test(lower)
      ? "NATIVE_APP"
      : /kedua/.test(lower)
      ? "BOTH"
      : "WEB_APP";
    proposedChange = {
      id: did("chg"),
      summary: `Tukar platform sasaran projek kepada ${target}`,
      applied: false,
      ignored: false,
      patch: { platformOverride: target },
    };
  } else if (/tambah ciri|nak tambah|add feature|loyalti|whatsapp|pembayaran/.test(lower)) {
    proposedChange = {
      id: did("chg"),
      summary: `Tambah ciri wajib baharu: "${userMessage.slice(0, 70)}"`,
      applied: false,
      ignored: false,
      patch: { addMustHaveFeature: userMessage.slice(0, 80) },
    };
  }

  return {
    reply: `Berdasarkan konteks "${contextTag || discovery.ideaTitle}", cadangan terbaik ialah memastikan skop MVP kekal fokus pada masalah tahap TINGGI dahulu supaya kos (${discovery.costs.currency} ${discovery.costs.totalBuildExpected.toLocaleString()}) kekal terkawal. ${
      proposedChange
        ? "Saya telah sediakan kad cadangan perubahan di bawah jika anda mahu menerapkannya terus ke pelan."
        : "Beritahu saya jika anda mahu saya ubah platform, bajet, atau tambah ciri tertentu ke dalam pelan."
    }`,
    proposedChange,
  };
}
