import { NextResponse } from "next/server";
import { runBlueprintAgent, runTailoredAnalysisAgent } from "@/agents/discovery-engine";
import { getDiscovery, saveDiscovery } from "@/lib/discovery-store";
import type { IdeaDiscovery } from "@/types/discovery";

export async function POST(req: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await context.params;
    const body = await req.json().catch(() => ({}));
    const discovery: IdeaDiscovery | undefined = (await getDiscovery(id)) || body.discovery;
    if (!discovery) return NextResponse.json({ error: "Sesi tidak ditemui" }, { status: 404 });

    const analysis = await runTailoredAnalysisAgent(discovery);
    discovery.analysis = analysis;
    discovery.status = "ANALYZED";

    if (body.includeBlueprint) {
      const blueprint = await runBlueprintAgent(discovery);
      discovery.blueprint = blueprint;
      discovery.status = "BLUEPRINTED";
    }

    const nextVer = (discovery.versions[discovery.versions.length - 1]?.version ?? 0) + 1;
    discovery.versions.push({
      version: nextVer,
      label: body.includeBlueprint
        ? `v${nextVer} — Analisis & Pelan Projek Lengkap`
        : `v${nextVer} — Analisis Tersuai`,
      createdAt: new Date().toISOString(),
      customization: JSON.parse(JSON.stringify(discovery.customization)),
      analysis: JSON.parse(JSON.stringify(discovery.analysis)),
      blueprint: discovery.blueprint ? JSON.parse(JSON.stringify(discovery.blueprint)) : undefined,
    });

    const saved = await saveDiscovery(discovery);
    return NextResponse.json({ discovery: saved });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Gagal menjana analisis";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
