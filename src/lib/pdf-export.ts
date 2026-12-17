import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage } from "pdf-lib";
import { getPresetById, type AntiSlopPresetId } from "@/lib/anti-slop-design";
import type {
  AiEnhancementIdea,
  ChatPlanNote,
  IdeaDiscovery,
  ProjectBlueprint,
} from "@/types/discovery";

function cleanPdfText(input: unknown): string {
  const raw =
    typeof input === "string"
      ? input
      : input === null || input === undefined
      ? ""
      : typeof input === "object"
      ? JSON.stringify(input)
      : String(input);

  return raw
    .replace(/[→⇒➜]/g, "->")
    .replace(/[←]/g, "<-")
    .replace(/[–—]/g, "-")
    .replace(/[“”]/g, '"')
    .replace(/[‘’]/g, "'")
    .replace(/[•·✦★]/g, "-")
    .replace(/≥/g, ">=")
    .replace(/≤/g, "<=")
    .replace(/×/g, "x")
    .replace(/[^\x20-\x7E\n]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function asArr<T>(v: unknown): T[] {
  return Array.isArray(v) ? (v as T[]) : [];
}

function wrapText(text: string, font: PDFFont, fontSize: number, maxWidth: number): string[] {
  const safe = cleanPdfText(text);
  if (!safe) return [];
  const words = safe.split(" ");
  const lines: string[] = [];
  let current = "";

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (font.widthOfTextAtSize(candidate, fontSize) <= maxWidth) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines;
}

export async function generateProjectPlanPdf(
  discovery: IdeaDiscovery,
  designPresetId?: AntiSlopPresetId
): Promise<Uint8Array> {
  const pdfDoc = await PDFDocument.create();
  const fontRegular = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

  const pageWidth = 595.28; // A4
  const pageHeight = 841.89;
  const marginX = 48;
  const maxWidth = pageWidth - marginX * 2;
  const bottomLimit = 56;

  let page: PDFPage = pdfDoc.addPage([pageWidth, pageHeight]);
  let cursorY = pageHeight - 52;

  const ensureSpace = (needed: number) => {
    if (cursorY - needed < bottomLimit) {
      page = pdfDoc.addPage([pageWidth, pageHeight]);
      cursorY = pageHeight - 52;
    }
  };

  const drawHeading = (title: string) => {
    ensureSpace(34);
    cursorY -= 8;
    page.drawRectangle({
      x: marginX,
      y: cursorY - 6,
      width: maxWidth,
      height: 22,
      color: rgb(0.94, 0.95, 0.98),
    });
    page.drawText(cleanPdfText(title), {
      x: marginX + 8,
      y: cursorY,
      size: 11.5,
      font: fontBold,
      color: rgb(0.11, 0.16, 0.28),
    });
    cursorY -= 22;
  };

  const drawParagraph = (text: string, opts?: { bold?: boolean; indent?: number; size?: number }) => {
    const size = opts?.size ?? 9.5;
    const indent = opts?.indent ?? 0;
    const font = opts?.bold ? fontBold : fontRegular;
    const lines = wrapText(text, font, size, maxWidth - indent);
    for (const line of lines) {
      ensureSpace(size + 5);
      page.drawText(line, {
        x: marginX + indent,
        y: cursorY,
        size,
        font,
        color: rgb(0.18, 0.2, 0.24),
      });
      cursorY -= size + 4.5;
    }
  };

  const drawBullet = (text: string) => {
    drawParagraph(`- ${cleanPdfText(text)}`, { indent: 10 });
  };

  // Cover Header Banner (100% neutral — zero UIM branding)
  page.drawRectangle({
    x: 0,
    y: pageHeight - 108,
    width: pageWidth,
    height: 108,
    color: rgb(0.08, 0.11, 0.2),
  });
  page.drawText(cleanPdfText(discovery.ideaTitle), {
    x: marginX,
    y: pageHeight - 48,
    size: 18,
    font: fontBold,
    color: rgb(1, 1, 1),
  });
  const activePlatform =
    discovery.customization.platformOverride || discovery.platformFit.recommended;
  const preset = getPresetById(designPresetId);
  page.drawText(
    cleanPdfText(
      `Master Project Plan & Architecture Blueprint | Market: ${discovery.market.region} (${discovery.market.currency}) | Platform: ${activePlatform}`
    ),
    {
      x: marginX,
      y: pageHeight - 72,
      size: 9.5,
      font: fontRegular,
      color: rgb(0.75, 0.82, 0.95),
    }
  );
  page.drawText(
    cleanPdfText(
      `Generated: ${new Date().toISOString().slice(0, 10)} | Design System: ${preset.name} (${preset.headingFont} + ${preset.bodyFont})`
    ),
    {
      x: marginX,
      y: pageHeight - 90,
      size: 8.5,
      font: fontRegular,
      color: rgb(0.6, 0.7, 0.85),
    }
  );

  cursorY = pageHeight - 130;

  // Section 1: United Concept (User Idea + AI Enhancements)
  drawHeading("1. Pelan Bersatu: Idea Asal Pengguna + Perkembangan AI");
  drawParagraph(`Idea Teras Pengguna: ${discovery.userIdeaNotes || discovery.ideaTitle}`, { bold: true });
  if (discovery.analysis?.executiveSummary) {
    drawParagraph(discovery.analysis.executiveSummary);
  }
  const selectedEnh = asArr<AiEnhancementIdea>(discovery.aiEnhancements).filter((e) => e.selected);
  if (selectedEnh.length > 0) {
    cursorY -= 4;
    drawParagraph("Cadangan Perkembangan Dari Sudut AI Yang Disatukan:", { bold: true });
    for (const enh of selectedEnh) {
      drawBullet(`[${enh.category}] ${enh.title}: ${enh.detail} (Kesatuan: ${enh.howItUnitesWithUserIdea})`);
    }
  }
  const chatNotes = asArr<ChatPlanNote>(discovery.chatPlanNotes);
  if (chatNotes.length > 0) {
    cursorY -= 4;
    drawParagraph("Penjelasan & Arah Tambahan Daripada Perbincangan AI:", { bold: true });
    for (const note of chatNotes) {
      drawBullet(`[${note.topic}] ${note.explanation}`);
    }
  }

  // Section 2: Prioritized Problems
  drawHeading("2. Masalah Fokus (Tinggi / Sederhana / Rendah)");
  const selectedProblems = discovery.problems.filter((p) => p.selected);
  for (const p of selectedProblems) {
    drawBullet(`[${p.severity} | ${p.severityScore}/100] ${p.title} - Impak: ${p.impact}`);
  }

  // Section 3: Cost & Platform Fit
  drawHeading("3. Anggaran Kos & Kesesuaian Platform");
  drawParagraph(
    `Kos Bina MVP (${discovery.costs.currency}): ${discovery.costs.totalBuildExpected.toLocaleString()} (Julat: ${discovery.costs.totalBuildLow.toLocaleString()} - ${discovery.costs.totalBuildHigh.toLocaleString()})`,
    { bold: true }
  );
  drawParagraph(
    `Kos Operasi Bulanan: ${discovery.costs.currency} ${discovery.costs.totalMonthlyExpected.toLocaleString()}/bulan | Anggaran Kos Masalah Pengguna: ${discovery.costs.currency} ${discovery.costs.userPainCostMonthly.toLocaleString()}/bulan`
  );
  drawParagraph(`Platform Dipilih: ${activePlatform} | Laluan Naik Taraf: ${discovery.platformFit.upgradePath}`);
  if (discovery.analysis?.finalCostSummary?.budgetAdvice) {
    drawParagraph(`Status Bajet: ${discovery.analysis.finalCostSummary.budgetAdvice}`);
  }

  // Section 4: MVP Scope, Risks & Roadmap
  if (discovery.analysis) {
    drawHeading("4. Skop Ciri MVP, Risiko & Pelan Mingguan");
    drawParagraph(`Skor Kesesuaian Projek: ${discovery.analysis.fitScore}/100 | Model Harga: ${discovery.analysis.pricingModel}`, { bold: true });
    drawParagraph("Ciri Wajib (Must-Have):", { bold: true });
    for (const f of asArr(discovery.analysis.features?.must)) drawBullet(cleanPdfText(f));
    drawParagraph("Ciri Fasa Seterusnya (Should / Later):", { bold: true });
    for (const f of asArr(discovery.analysis.features?.should)) drawBullet(cleanPdfText(f));
    drawParagraph("Pelan Mingguan:", { bold: true });
    for (const w of asArr<{ week?: string; focus?: string; deliverable?: string }>(discovery.analysis.weeklyPlan)) {
      drawBullet(`${w.week}: ${w.focus} -> ${w.deliverable}`);
    }
    drawParagraph("Risiko Utama & Mitigasi:", { bold: true });
    for (const r of asArr<{ level?: string; title?: string; mitigation?: string }>(discovery.analysis.risks)) {
      drawBullet(`[${r.level}] ${r.title} - ${r.mitigation}`);
    }
  }

  // Section 5: Master Big Map (Sitemap, Dashboard, API, DB & Tasks)
  const bp: ProjectBlueprint | undefined = discovery.blueprint;
  if (bp) {
    drawHeading("5. Peta Besar Pembangunan (Skrin -> Dashboard -> API -> Data)");
    drawParagraph("Peta Lokasi Skrin & Fail:", { bold: true });
    for (const s of asArr<ProjectBlueprint["sitemap"][number]>(bp.sitemap)) {
      drawBullet(`${s.screenName} (${s.route}) -> ${s.filePath} | ${s.layoutNotes}`);
    }

    cursorY -= 4;
    drawParagraph(`Susun Atur Dashboard (${bp.dashboardLayout?.navigationStyle || "Responsif"}):`, { bold: true });
    for (const w of asArr<ProjectBlueprint["dashboardLayout"]["widgets"][number]>(bp.dashboardLayout?.widgets)) {
      drawBullet(`${w.name} [${w.location}] -> ${w.componentFile}: ${w.purpose}`);
    }

    cursorY -= 4;
    drawParagraph("Kontrak API & Pangkalan Data:", { bold: true });
    for (const a of asArr<ProjectBlueprint["apiContracts"][number]>(bp.apiContracts)) {
      drawBullet(`${a.method} ${a.path} (In: ${a.input} | Out: ${a.output})`);
    }
    for (const t of asArr<ProjectBlueprint["dataModel"][number]>(bp.dataModel)) {
      drawBullet(`Jadual ${t.table}: ${asArr<string>(t.fields).join(", ")}`);
    }

    drawHeading("6. Senarai Tugasan Serahan Pembangunan (TASKS)");
    for (const tk of asArr<ProjectBlueprint["tasks"][number]>(bp.tasks)) {
      drawBullet(`${tk.id} [${tk.phase}] ${tk.title} | Kriteria Lulus: ${tk.acceptanceCriteria}`);
    }
  }

  // Section 7: Design Contract (Anti-AI-Slop)
  drawHeading("7. Kontrak Reka Bentuk Visual (Anti-AI-Slop)");
  drawParagraph(
    `Sistem: ${preset.name} | Fon: ${preset.headingFont} (Tajuk) + ${preset.bodyFont} (Teks) | Warna 60-30-10: Canvas ${preset.canvasBg}, Teks ${preset.textPrimary}, Aksen ${preset.accentHex}`
  );
  drawParagraph(`Bentuk & Responsif: ${preset.radiusIntent}. Wajib muat kemas pada telefon tegak (375px) dan desktop.`);

  // Page numbers on all pages
  const allPages = pdfDoc.getPages();
  allPages.forEach((p, idx) => {
    p.drawText(`Halaman ${idx + 1} daripada ${allPages.length}`, {
      x: pageWidth - marginX - 95,
      y: 26,
      size: 8.5,
      font: fontRegular,
      color: rgb(0.5, 0.55, 0.62),
    });
  });

  return pdfDoc.save();
}
