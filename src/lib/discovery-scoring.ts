import type {
  CostEstimate,
  CostLineItem,
  DeveloperRateType,
  DiscoveredProblem,
  IdeaDiscovery,
  MarketRegion,
  PlatformChoice,
  PlatformFit,
  ReadinessReport,
  SeverityFactors,
  SeverityLevel,
} from "@/types/discovery";

export function getDefaultHourlyRate(region: MarketRegion, type: DeveloperRateType): number {
  if (type === "SELF") return 0;
  if (region === "MALAYSIA") {
    if (type === "FREELANCER") return 90; // RM 60-120/jam
    if (type === "AGENCY") return 200; // RM 150-250/jam
    return 100;
  }
  // GLOBAL (USD)
  if (type === "FREELANCER") return 45; // USD 25-60/hr
  if (type === "AGENCY") return 115; // USD 80-150/hr
  return 50;
}

export function clamp100(val: number): number {
  if (!Number.isFinite(val)) return 50;
  return Math.max(0, Math.min(100, Math.round(val)));
}

/**
 * Formula telus & konsisten di pelayan:
 * Impak 40% + Kekerapan 30% + Bilangan terkesan 20% + Tiada alternatif 10%
 */
export function computeSeverity(factors: SeverityFactors): {
  score: number;
  level: SeverityLevel;
} {
  const score = Math.round(
    clamp100(factors.impact) * 0.4 +
      clamp100(factors.frequency) * 0.3 +
      clamp100(factors.reach) * 0.2 +
      clamp100(factors.noAlternative) * 0.1
  );
  const level: SeverityLevel = score >= 70 ? "HIGH" : score >= 40 ? "MEDIUM" : "LOW";
  return { score, level };
}

export function normalizeProblem(p: DiscoveredProblem): DiscoveredProblem {
  const { score, level } = computeSeverity(p.factors);
  return {
    ...p,
    severityScore: score,
    severity: level,
  };
}

export function calculateCostsFromHours(
  region: MarketRegion,
  hourlyRate: number,
  rateType: DeveloperRateType,
  platform: PlatformChoice
): CostEstimate {
  const currency = region === "MALAYSIA" ? "MYR" : "USD";
  const mult = platform === "BOTH" ? 1.55 : platform === "NATIVE_APP" ? 1.25 : 1.0;

  const baseTasks: { item: string; hours: number }[] = [
    { item: "Reka Bentuk UI/UX & Aliran Skrin", hours: Math.round(24 * mult) },
    { item: "Pembangunan Frontend / Antaramuka", hours: Math.round(52 * mult) },
    { item: "Backend API & Logik Perniagaan", hours: Math.round(44 * mult) },
    { item: "Pangkalan Data, Auth & Keselamatan", hours: 24 },
    { item: "Ujian QA, Pembaikan & Deploy Produksi", hours: 20 },
  ];

  const effectiveRate = rateType === "SELF" ? 0 : Math.max(10, hourlyRate);
  const buildCost: CostLineItem[] = baseTasks.map((t) => {
    const expected = Math.round(t.hours * effectiveRate);
    return {
      item: t.item,
      hours: t.hours,
      low: Math.round(expected * 0.8),
      expected,
      high: Math.round(expected * 1.3),
    };
  });

  const totalBuildLow = buildCost.reduce((acc, x) => acc + x.low, 0);
  const totalBuildExpected = buildCost.reduce((acc, x) => acc + x.expected, 0);
  const totalBuildHigh = buildCost.reduce((acc, x) => acc + x.high, 0);

  const fx = region === "MALAYSIA" ? 4.5 : 1;
  const monthlyOpsCost = [
    {
      item: "Hosting & CDN (Vercel / Cloudflare)",
      low: 0,
      expected: Math.round(20 * fx),
      high: Math.round(50 * fx),
    },
    {
      item: "Pangkalan Data Awan (PostgreSQL / Supabase)",
      low: 0,
      expected: Math.round(25 * fx),
      high: Math.round(60 * fx),
    },
    {
      item: "API AI / E-mel / Notifikasi",
      low: Math.round(5 * fx),
      expected: Math.round(20 * fx),
      high: Math.round(65 * fx),
    },
    {
      item: "Domain & Yuran Store (jika App)",
      low: Math.round(2 * fx),
      expected: Math.round((platform === "NATIVE_APP" || platform === "BOTH" ? 12 : 3) * fx),
      high: Math.round(20 * fx),
    },
  ];

  const totalMonthlyLow = monthlyOpsCost.reduce((acc, x) => acc + x.low, 0);
  const totalMonthlyExpected = monthlyOpsCost.reduce((acc, x) => acc + x.expected, 0);
  const totalMonthlyHigh = monthlyOpsCost.reduce((acc, x) => acc + x.high, 0);

  const userPainCostMonthly = region === "MALAYSIA" ? 850 : 280;

  return {
    currency,
    buildCost,
    totalBuildLow,
    totalBuildExpected,
    totalBuildHigh,
    monthlyOpsCost,
    totalMonthlyLow,
    totalMonthlyExpected,
    totalMonthlyHigh,
    userPainCostMonthly,
    userPainExplanation:
      region === "MALAYSIA"
        ? "Anggaran kerugian masa kerja manual (~10–15 jam/bulan) dan keciciran jualan jika masalah tidak diselesaikan."
        : "Estimated monthly productivity loss (~10–15 hrs/month) and missed revenue without a dedicated solution.",
    assumptions: [
      rateType === "SELF"
        ? "Mod Bina Sendiri: kos tenaga pembangun ditetapkan 0 (kos sebenar ialah ~164 jam masa anda)."
        : `Kadar pembangun digunakan: ${currency} ${effectiveRate}/jam (${rateType}).`,
      "Semua angka ialah anggaran AI untuk MVP Fasa 1 — perlu disahkan sebelum kontrak sebenar.",
    ],
  };
}

export function evaluatePlatformFit(
  ideaTitle: string,
  budget: number | null,
  region: MarketRegion
): PlatformFit {
  const lower = ideaTitle.toLowerCase();
  const needsMobileHardware = /delivery|penghantaran|gps|peta|map|gunting|barber|tempahan|booking|rider|scan|qr|kamera|food|makan/.test(
    lower
  );
  const dataHeavy = /inventori|inventory|dashboard|analitik|laporan|invois|quotation|sebut harga|erp|crm|sop|hr|akaun/.test(
    lower
  );
  const lowBudgetThreshold = region === "MALAYSIA" ? 12000 : 3500;
  const tightBudget = budget !== null && budget > 0 && budget < lowBudgetThreshold;

  const pwaScore = clamp100(76 + (needsMobileHardware ? 12 : 4) + (tightBudget ? 10 : 0));
  const webScore = clamp100(70 + (dataHeavy ? 22 : 4) - (needsMobileHardware ? 8 : 0) + (tightBudget ? 8 : 0));
  const nativeScore = clamp100(58 + (needsMobileHardware ? 28 : -6) - (tightBudget ? 18 : 0));
  const bothScore = clamp100(52 + (needsMobileHardware && dataHeavy ? 28 : 8) - (tightBudget ? 22 : 0));

  const options = [
    {
      platform: "PWA" as PlatformChoice,
      label: "PWA (Web Boleh Pasang di Telefon)",
      score: pwaScore,
      reasons: [
        "Satu codebase berjalan lancar di telefon (mod tegak) & desktop.",
        "Tiada yuran & tempoh kelulusan App Store / Play Store untuk MVP.",
        "Kos bina lebih rendah dan mudah dikemas kini serta-merta.",
      ],
    },
    {
      platform: "WEB_APP" as PlatformChoice,
      label: "Web App (Pelayar Desktop & Mudah Alih)",
      score: webScore,
      reasons: [
        "Terbaik untuk papan pemuka data, jadual, laporan dan carian Google (SEO).",
        "Pengguna boleh terus cuba melalui pautan tanpa muat turun.",
        "Pantas dibina dan diselenggara dengan Next.js.",
      ],
    },
    {
      platform: "NATIVE_APP" as PlatformChoice,
      label: "Mobile App Natif (iOS & Android)",
      score: nativeScore,
      reasons: [
        "Akses penuh GPS latar belakang, kamera, notifikasi push & prestasi tinggi.",
        "Sesuai untuk penggunaan harian yang kerap di telefon.",
        "Kos pembinaan & penyelenggaraan lebih tinggi untuk 2 platform.",
      ],
    },
    {
      platform: "BOTH" as PlatformChoice,
      label: "Kedua-dua (Web Admin + Mobile App)",
      score: bothScore,
      reasons: [
        "Paling lengkap apabila peniaga perlukan Web Dashboard dan pelanggan guna App.",
        "Memerlukan bajet dan masa pembangunan ~1.5× lebih besar.",
        "Disyorkan untuk Fasa 2 selepas validasi pasaran berjaya.",
      ],
    },
  ].sort((a, b) => b.score - a.score);

  const recommended = options[0].platform;
  const upgradePath =
    recommended === "PWA" || recommended === "WEB_APP"
      ? "Mulakan dengan Web/PWA untuk sahkan permintaan dalam 4–6 minggu; bina App natif (React Native/Expo) selepas mencapai 300–500 pengguna aktif."
      : "Mulakan MVP teras pada platform disyorkan dahulu, kemudian tambah papan pemuka pelengkap pada Fasa 2.";

  return { recommended, options, upgradePath };
}

export function evaluateReadiness(d: IdeaDiscovery): ReadinessReport {
  const selectedProblems = d.problems.filter((p) => p.selected);
  const bp = d.blueprint;
  const items = [
    {
      key: "problems",
      label: "Masalah Fokus Dipilih (≥ 2 masalah)",
      passed: selectedProblems.length >= 2,
      detail: `${selectedProblems.length} masalah dipilih daripada ${d.problems.length}.`,
    },
    {
      key: "costs",
      label: "Anggaran Kos & Kesesuaian Platform",
      passed: d.costs.buildCost.length > 0 && d.platformFit.options.length > 0,
      detail: `Platform: ${d.customization.platformOverride || d.platformFit.recommended}.`,
    },
    {
      key: "analysis",
      label: "Analisis Tersuai & Ciri MVP",
      passed: Boolean(d.analysis && d.analysis.features.must.length >= 2),
      detail: d.analysis
        ? `${d.analysis.features.must.length} ciri wajib · Skor kesesuaian ${d.analysis.fitScore}/100.`
        : "Belum dijana.",
    },
    {
      key: "sitemap",
      label: "Peta Lokasi Skrin → Laluan → Fail (termasuk Dashboard)",
      passed: Boolean(bp && bp.sitemap.length >= 4 && bp.dashboardLayout.widgets.length >= 2),
      detail: bp
        ? `${bp.sitemap.length} laluan skrin & ${bp.dashboardLayout.widgets.length} widget dashboard dipetakan.`
        : "Belum dijana.",
    },
    {
      key: "data_api",
      label: "Model Data & Kontrak API Lengkap",
      passed: Boolean(bp && bp.dataModel.length >= 2 && bp.apiContracts.length >= 3),
      detail: bp
        ? `${bp.dataModel.length} jadual data & ${bp.apiContracts.length} endpoint API.`
        : "Belum dijana.",
    },
    {
      key: "tasks_test",
      label: "Senarai Tugasan Ejen (TASKS.md) + Kriteria Lulus & Pelan Ujian",
      passed: Boolean(
        bp &&
          bp.tasks.length >= 4 &&
          bp.tasks.every((t) => Boolean(t.acceptanceCriteria)) &&
          bp.testPlan.e2eFlows.length >= 2
      ),
      detail: bp
        ? `${bp.tasks.length} tugasan bernombor berkriteria lulus.`
        : "Belum dijana.",
    },
  ];

  const passedCount = items.filter((i) => i.passed).length;
  const percentage = Math.round((passedCount / items.length) * 100);
  return {
    percentage,
    ready: percentage === 100,
    items,
  };
}

export function getStarterPrompt(discovery: IdeaDiscovery): string {
  const isEn = discovery.market?.exportLanguage === "EN";
  if (isEn) {
    return `Read AGENTS.md, PLAN.md, and docs/02-sitemap.md first. Then build the "${discovery.ideaTitle}" project step by step following TASKS.md starting from T-01. Verify each task against its acceptance criteria and mark it [x] before moving to the next task.`;
  }
  return `Baca AGENTS.md, PLAN.md, dan docs/02-sitemap.md terlebih dahulu. Kemudian bina projek "${discovery.ideaTitle}" langkah demi langkah mengikut TASKS.md bermula dari T-01. Sahkan setiap tugasan lulus kriteria penerimaan dan tandakan [x] sebelum beralih ke tugasan seterusnya.`;
}
