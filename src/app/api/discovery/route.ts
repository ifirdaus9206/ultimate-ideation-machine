import { NextResponse } from "next/server";
import { z } from "zod";
import { runDiscoveryAgent } from "@/agents/discovery-engine";
import { getDefaultHourlyRate } from "@/lib/discovery-scoring";
import { listDiscoveries, saveDiscovery } from "@/lib/discovery-store";

const StartDiscoverySchema = z.object({
  ideaTitle: z.string().min(3, "Sila masukkan tajuk projek atau idea (min 3 aksara)"),
  userIdeaNotes: z.string().optional(),
  userRequestedPages: z.array(z.string()).optional(),
  targetUsersHint: z.string().optional(),
  region: z.enum(["MALAYSIA", "GLOBAL"]).default("MALAYSIA"),
  exportLanguage: z.enum(["BM", "EN"]).optional(),
  rateType: z.enum(["SELF", "FREELANCER", "AGENCY", "CUSTOM"]).default("FREELANCER"),
  customHourlyRate: z.coerce.number().min(0).optional(),
  maxBudget: z.coerce.number().min(0).nullable().optional(),
});

export async function GET() {
  const discoveries = await listDiscoveries();
  return NextResponse.json({ discoveries });
}

export async function POST(req: Request) {
  try {
    const parsed = StartDiscoverySchema.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Input tidak sah", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const currency = d.region === "MALAYSIA" ? "MYR" : "USD";
    const exportLanguage = d.exportLanguage || (d.region === "MALAYSIA" ? "BM" : "EN");
    const hourlyRate =
      d.rateType === "CUSTOM"
        ? d.customHourlyRate ?? getDefaultHourlyRate(d.region, "FREELANCER")
        : getDefaultHourlyRate(d.region, d.rateType);

    const discovery = await runDiscoveryAgent({
      ideaTitle: d.ideaTitle,
      userIdeaNotes: d.userIdeaNotes?.trim() || undefined,
      userRequestedPages: d.userRequestedPages?.filter(Boolean),
      targetUsersHint: d.targetUsersHint?.trim() || undefined,
      market: { region: d.region, currency, exportLanguage },
      rate: { type: d.rateType, hourlyRate },
      maxBudget: d.maxBudget && d.maxBudget > 0 ? d.maxBudget : null,
    });

    const saved = await saveDiscovery(discovery);
    return NextResponse.json({ discovery: saved }, { status: 201 });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Gagal menjalankan AI Discovery";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
