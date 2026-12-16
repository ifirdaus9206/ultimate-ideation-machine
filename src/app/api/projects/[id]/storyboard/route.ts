import { NextResponse } from "next/server";
import { generateStoryboardForProject } from "@/lib/storyboard-gen";
import { getProject, saveProject } from "@/lib/store";

export async function POST(req: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await context.params;
    const project = await getProject(id);
    if (!project) {
      return NextResponse.json({ error: "Projek tidak ditemui" }, { status: 404 });
    }

    const body = await req.json().catch(() => ({}));
    const deviceMode = body.deviceMode === "WEB" ? "WEB" : "MOBILE";

    const storyboard = await generateStoryboardForProject(project, deviceMode);
    project.storyboard = storyboard;
    const saved = await saveProject(project);
    return NextResponse.json({ project: saved });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Gagal menjana storyboard skrin";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
