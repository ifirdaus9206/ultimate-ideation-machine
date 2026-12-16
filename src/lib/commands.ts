import { GoogleGenAI } from "@google/genai";
import type { CustomSkill } from "@/lib/skills-store";

export interface BuiltInCommand {
  command: string;
  category: "DISPATCHER" | "SKILL" | "SLASH_COMMAND";
  title: string;
  description: string;
}

export const BUILT_IN_COMMANDS: BuiltInCommand[] = [
  {
    command: "/auto-skill-dispatcher",
    category: "DISPATCHER",
    title: "Auto Skill Dispatcher",
    description: "Memilih & mengaktifkan skill terbaik secara automatik untuk apa-apa tugasan",
  },
  {
    command: "/plan",
    category: "SLASH_COMMAND",
    title: "Plan Mode",
    description: "Susun pelan langkah demi langkah terlebih dahulu sebelum menulis kod",
  },
  {
    command: "/grill-me",
    category: "SLASH_COMMAND",
    title: "Grill Me (Temu Bual Reka Bentuk)",
    description: "Soal jawab interaktif untuk selaraskan reka bentuk & fungsi sebelum dibina",
  },
  {
    command: "/teamwork",
    category: "SLASH_COMMAND",
    title: "Teamwork (Pasukan Ejen)",
    description: "Projek berskala besar yang perlukan pasukan agen autonomi bekerja bersama",
  },
  {
    command: "/goal",
    category: "SLASH_COMMAND",
    title: "Goal Mode",
    description: "Tugasan menyeluruh dengan senarai semak sasaran & pengesahan akhir",
  },
  {
    command: "/web-app-development",
    category: "SKILL",
    title: "Web App Development",
    description: "Membina atau mereka bentuk semula web app, landing page, dashboard, UI",
  },
  {
    command: "/generative_ui",
    category: "SKILL",
    title: "Generative UI",
    description: "Menghasilkan paparan interaktif HTML, monitor langsung, carta & diagram",
  },
  {
    command: "/github",
    category: "SKILL",
    title: "GitHub Workflow",
    description: "Mengurus GitHub (klon repo, PR, issues, releases & nyahpepijat CI)",
  },
  {
    command: "/env-setup",
    category: "SKILL",
    title: "Env Setup",
    description: "Memeriksa projek, memasang dependensi, menguji binaan & skrip setup",
  },
  {
    command: "/migrate-workflows",
    category: "SKILL",
    title: "Migrate Workflows",
    description: "Menukar workflow lama kepada format skill (SKILL.md) moden",
  },
];

export const COMMAND_TEMPLATES = [
  {
    label: "Tiru daripada Gambar / UI",
    prompt:
      "/web-app-development /generative_ui Tiru reka bentuk dalam gambar ini dengan tepat, jadikan ia interaktif, dan jalankan paparan preview untuk saya monitor.",
  },
  {
    label: "Tiru / Jalankan daripada GitHub",
    prompt:
      "/github /env-setup Semak dan klon https://github.com/contoh/projek, pasang keperluan projek, jalankan, dan buka paparan monitor preview.",
  },
  {
    label: "Bina Projek Penuh dari Awal",
    prompt:
      "/plan /auto-skill-dispatcher Saya mahu bina aplikasi pengurusan tempahan klinik dengan ciri kalendar, peringatan WhatsApp, dan papan pemuka bil. Rancang dahulu kemudian bina dan jalankan preview.",
  },
  {
    label: "Selaraskan Reka Bentuk (/grill-me)",
    prompt:
      "/grill-me Saya mahu bina platform e-dagang mikro untuk peniaga makanan tempatan. Soal saya dahulu untuk muktamadkan skop MVP.",
  },
  {
    label: "Orkestrasi Pasukan Ejen (/teamwork)",
    prompt:
      "/teamwork Bahagikan pembinaan SaaS analitik stok kepada pasukan ejen (Frontend, Backend API, QA & Keselamatan, DevOps).",
  },
];

export interface CommandExecutionResult {
  detectedCommands: string[];
  selectedSkills: string[];
  mode: "GEMINI_API" | "SIMULATION_ENGINE";
  summary: string;
  sections: { heading: string; items: string[] }[];
  recommendedNextCommand: string;
}

function detectCommands(input: string, customSkills: CustomSkill[]): string[] {
  const tokens = input.match(/\/[a-zA-Z0-9_-]+/g) ?? [];
  const lowerTokens = tokens.map((t) => t.toLowerCase());
  const known = new Set([
    ...BUILT_IN_COMMANDS.map((c) => c.command.toLowerCase()),
    ...customSkills.map((s) => s.command.toLowerCase()),
  ]);
  const matched = lowerTokens.filter((t) => known.has(t));
  return matched.length > 0 ? Array.from(new Set(matched)) : ["/auto-skill-dispatcher"];
}

function autoRouteSkills(prompt: string, detected: string[]): string[] {
  const lower = prompt.toLowerCase();
  const picked = new Set<string>(detected.filter((c) => c !== "/auto-skill-dispatcher"));
  if (/github|repo|klon|clone|pr\b|actions/.test(lower)) picked.add("/github");
  if (/pasang|install|setup|env|build|dependensi/.test(lower)) picked.add("/env-setup");
  if (/ui|dashboard|web|landing|gambar|tangkapan|next\.js|react|html/.test(lower)) {
    picked.add("/web-app-development");
  }
  if (/carta|diagram|graf|monitor|interaktif|visual/.test(lower)) picked.add("/generative_ui");
  if (/workflow|skill\.md|migra/.test(lower)) picked.add("/migrate-workflows");
  if (picked.size === 0) picked.add("/plan");
  return Array.from(picked);
}

export async function executeSlashCommand(
  rawPrompt: string,
  customSkills: CustomSkill[],
  activeProjectTitle?: string
): Promise<CommandExecutionResult> {
  const detectedCommands = detectCommands(rawPrompt, customSkills);
  const selectedSkills = autoRouteSkills(rawPrompt, detectedCommands);
  const cleanTask = rawPrompt.replace(/\/[a-zA-Z0-9_-]+/g, "").trim() || rawPrompt;

  const matchedCustom = customSkills.filter((s) =>
    detectedCommands.includes(s.command.toLowerCase())
  );

  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (apiKey) {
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
                text: `Anda ialah Antigravity Command & Skill Dispatcher di dalam Ultimate Ideation Machine (UIM).
Arahan dikesan: ${detectedCommands.join(", ")}
Skill dipilih secara automatik: ${selectedSkills.join(", ")}
Projek UIM aktif: ${activeProjectTitle || "Tiada projek aktif"}
Skill tersuai yang dipadankan: ${JSON.stringify(matchedCustom)}
Tugasan pengguna: "${cleanTask}"

Peraturan mengikut mod:
- Jika mengandungi /plan: hasilkan pelan fasa langkah demi langkah, risiko utama, dan kriteria siap.
- Jika mengandungi /grill-me: hasilkan 5 soalan temu bual tajam (pilihan/keutamaan reka bentuk) sebelum menulis kod.
- Jika mengandungi /teamwork: susun pasukan agen autonomi (Peranan, Tanggungjawab, Artefak, Urutan Kerja).
- Jika mengandungi /goal: susun sasaran akhir, senarai semak pengesahan, dan syarat lulus.
- Jika /auto-skill-dispatcher atau skill lain: jelaskan sebab pemilihan skill dan langkah pelaksanaan konkrit.

Pulangkan HANYA JSON sah dalam Bahasa Melayu dengan skema tepat:
{
  "summary": "Ringkasan 1-2 ayat",
  "sections": [{ "heading": "Tajuk Seksyen", "items": ["Butiran 1", "Butiran 2"] }],
  "recommendedNextCommand": "/arahan-seterusnya ..."
}`,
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
      if (text) {
        const parsed = JSON.parse(text) as {
          summary: string;
          sections: { heading: string; items: string[] }[];
          recommendedNextCommand: string;
        };
        return {
          detectedCommands,
          selectedSkills,
          mode: "GEMINI_API",
          summary: parsed.summary,
          sections: parsed.sections || [],
          recommendedNextCommand: parsed.recommendedNextCommand || "/plan Teruskan pelaksanaan",
        };
      }
    } catch (err) {
      console.error("[Command Dispatcher Gemini fallback]:", err);
    }
  }

  // Deterministic fallback when API key is missing or temporarily unavailable
  if (detectedCommands.includes("/grill-me")) {
    return {
      detectedCommands,
      selectedSkills,
      mode: "SIMULATION_ENGINE",
      summary: `Mod /grill-me diaktifkan untuk menyelaraskan keperluan "${cleanTask.slice(0, 80)}" sebelum penulisan kod.`,
      sections: [
        {
          heading: "5 Soalan Penyelarasan Reka Bentuk",
          items: [
            "Siapakah pengguna utama pada hari pertama pelancaran dan peranti apa yang paling kerap mereka guna (telefon atau desktop)?",
            "Apakah 3 fungsi teras (Must-Have) yang wajib ada dalam MVP, dan apa yang boleh ditangguhkan ke Fasa 2?",
            "Adakah data perlu disimpan dalam pangkalan data awan (PostgreSQL/Supabase) atau memadai storan ringkas dahulu?",
            "Bagaimana pengguna akan log masuk — perlu akaun berbilang pengguna atau kegunaan tunggal dahulu?",
            "Apakah metrik kejayaan paling penting untuk mengesahkan produk ini berfungsi dengan baik?",
          ],
        },
      ],
      recommendedNextCommand: `/plan Bina pelan lengkap berdasarkan jawapan di atas untuk: ${cleanTask.slice(0, 60)}`,
    };
  }

  if (detectedCommands.includes("/teamwork")) {
    return {
      detectedCommands,
      selectedSkills,
      mode: "SIMULATION_ENGINE",
      summary: `Mod /teamwork mengagihkan tugasan "${cleanTask.slice(0, 80)}" kepada 4 agen autonomi selari.`,
      sections: [
        {
          heading: "Struktur Pasukan Agen Autonomi",
          items: [
            "Agen Arkitek & Data: Mereka bentuk skema data, kontrak API Zod, dan aliran sistem.",
            "Agen Frontend & UI (/web-app-development): Membina antaramuka responsif telefon tegak & desktop.",
            "Agen QA & Keselamatan: Menjalankan typecheck, ujian kes pinggir, dan semakan keselamatan rahsia.",
            "Agen DevOps (/github + /env-setup): Mengurus push GitHub bersih dan deploy produksi Vercel.",
          ],
        },
        {
          heading: "Urutan Koordinasi",
          items: [
            "Fasa 1: Arkitek memuktamadkan kontrak JSON & jenis TypeScript.",
            "Fasa 2: Frontend & Backend dibina serentak berasaskan kontrak yang sama.",
            "Fasa 3: QA mengesahkan binaan lulus 100% sebelum DevOps menerbitkan ke pengeluaran.",
          ],
        },
      ],
      recommendedNextCommand: `/goal Laksanakan semua fasa pasukan di atas sehingga ujian lulus`,
    };
  }

  return {
    detectedCommands,
    selectedSkills,
    mode: "SIMULATION_ENGINE",
    summary: `Auto-Skill Dispatcher mengaktifkan ${selectedSkills.join(", ")} untuk tugasan "${cleanTask.slice(0, 80)}".`,
    sections: [
      {
        heading: "Pelan Pelaksanaan Langkah Demi Langkah",
        items: [
          "Langkah 1: Audit keperluan & struktur projek semasa serta sahkan kekangan teknikal.",
          `Langkah 2: Jalankan aliran kerja ${selectedSkills.join(" + ")} mengikut skop Must-Have.`,
          "Langkah 3: Uji semakan jenis (typecheck), binaan produksi (build), dan responsif telefon.",
          "Langkah 4: Sediakan pautan preview langsung dan rekod laporan pengesahan.",
        ],
      },
    ],
    recommendedNextCommand: `/grill-me Semak semula andaian reka bentuk bagi pelan ini`,
  };
}
