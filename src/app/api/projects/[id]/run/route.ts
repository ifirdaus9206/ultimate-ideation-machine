import { NextResponse } from "next/server";
import { runStageAgent } from "@/agents/engine";
import { getProject, saveProject } from "@/lib/store";
import { PIPELINE_STAGES, type PipelineStage } from "@/types/uim";

export async function POST(req: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await context.params;
    const body = await req.json();
    const project = (await getProject(id)) || body.project;
    if (!project) {
      return NextResponse.json({ error: "Projek tidak ditemui" }, { status: 404 });
    }

    const stage = body.stage as PipelineStage;
    if (!PIPELINE_STAGES.includes(stage)) {
      return NextResponse.json({ error: "Tahap saluran paip tidak sah" }, { status: 400 });
    }

    const updated = await runStageAgent(project, stage);
    const saved = await saveProject(updated);
    return NextResponse.json({ project: saved });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Ralat menjalankan ejen";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
