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

    if (!discovery.analysis) {
      discovery.analysis = await runTailoredAnalysisAgent(discovery);
    }

    discovery.blueprint = await runBlueprintAgent(discovery);
    discovery.status = "BLUEPRINTED";

    const nextVer = (discovery.versions[discovery.versions.length - 1]?.version ?? 0) + 1;
    discovery.versions.push({
      version: nextVer,
      label: `v${nextVer} — Pelan Projek & Peta Lokasi Skrin`,
      createdAt: new Date().toISOString(),
      customization: JSON.parse(JSON.stringify(discovery.customization)),
      analysis: JSON.parse(JSON.stringify(discovery.analysis)),
      blueprint: JSON.parse(JSON.stringify(discovery.blueprint)),
    });

    const saved = await saveDiscovery(discovery);
    return NextResponse.json({ discovery: saved });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Gagal menjana Pelan Projek";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
