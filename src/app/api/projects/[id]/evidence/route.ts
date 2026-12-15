import crypto from "crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getProject, saveProject } from "@/lib/store";

const AddEvidenceSchema = z.object({
  source: z.enum(["GOOGLE_TRENDS", "GOOGLE_PLAY", "G2", "REDDIT", "CUSTOMER_INTERVIEW", "OTHER"]),
  sourceUrl: z.string().optional(),
  queryOrKeyword: z.string().min(2),
  summary: z.string().min(5),
  painCategory: z
    .enum([
      "MISSING_FEATURE",
      "UX_ISSUE",
      "PRICING",
      "LOCALIZATION",
      "PERFORMANCE",
      "DEMAND_TREND",
      "MARKET_SIGNAL",
    ])
    .default("MARKET_SIGNAL"),
  evidenceStrength: z.enum(["HYPOTHESIS_SIGNAL", "MODERATE", "STRONG"]).default("MODERATE"),
});

export async function POST(req: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const project = await getProject(id);
  if (!project) {
    return NextResponse.json({ error: "Projek tidak ditemui" }, { status: 404 });
  }

  const parsed = AddEvidenceSchema.safeParse(await req.json());
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Data bukti tidak sah", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const data = parsed.data;
  project.marketEvidence.unshift({
    id: `ev-${crypto.randomUUID().slice(0, 8)}`,
    source: data.source,
    sourceUrl: data.sourceUrl,
    queryOrKeyword: data.queryOrKeyword,
    summary: data.summary,
    painCategory: data.painCategory,
    // Enforce rule: Reddit is always a hypothesis signal until validated by interviews
    evidenceStrength: data.source === "REDDIT" ? "HYPOTHESIS_SIGNAL" : data.evidenceStrength,
    collectedAt: new Date().toISOString(),
  });

  const saved = await saveProject(project);
  return NextResponse.json({ project: saved }, { status: 201 });
}
