import { NextResponse } from "next/server";
import { recalculateEvaluation } from "@/lib/scoring";
import { deleteProject, getProject, saveProject } from "@/lib/store";

export async function GET(_req: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const project = await getProject(id);
  if (!project) {
    return NextResponse.json({ error: "Projek tidak ditemui" }, { status: 404 });
  }
  return NextResponse.json({ project });
}

export async function PATCH(req: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const project = await getProject(id);
  if (!project) {
    return NextResponse.json({ error: "Projek tidak ditemui" }, { status: 404 });
  }

  const body = await req.json();

  if (typeof body.selectedIdeaId === "string") {
    project.selectedIdeaId = body.selectedIdeaId;
    project.ideas = project.ideas.map((idea) => ({
      ...idea,
      status: idea.id === body.selectedIdeaId ? "SELECTED" : "SHORTLISTED",
    }));
  }

  if (body.updateEvaluation && typeof body.updateEvaluation.ideaId === "string") {
    const { ideaId, scores } = body.updateEvaluation;
    project.evaluations = project.evaluations.map((ev) => {
      if (ev.ideaId !== ideaId) return ev;
      return recalculateEvaluation({
        ...ev,
        problemStrength: { ...ev.problemStrength, score: scores.problemStrength ?? ev.problemStrength.score },
        demandEvidence: { ...ev.demandEvidence, score: scores.demandEvidence ?? ev.demandEvidence.score },
        willingnessToPay: { ...ev.willingnessToPay, score: scores.willingnessToPay ?? ev.willingnessToPay.score },
        competitionGap: { ...ev.competitionGap, score: scores.competitionGap ?? ev.competitionGap.score },
        buildFeasibility: { ...ev.buildFeasibility, score: scores.buildFeasibility ?? ev.buildFeasibility.score },
        retentionPotential: { ...ev.retentionPotential, score: scores.retentionPotential ?? ev.retentionPotential.score },
      });
    });
  }

  if (body.workflowPlan) {
    project.workflowPlan = body.workflowPlan;
  }

  if (body.storyboard) {
    project.storyboard = {
      ...body.storyboard,
      updatedAt: new Date().toISOString(),
    };
  }

  const saved = await saveProject(project);
  return NextResponse.json({ project: saved });
}

export async function DELETE(_req: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const ok = await deleteProject(id);
  if (!ok) {
    return NextResponse.json({ error: "Projek tidak ditemui" }, { status: 404 });
  }
  return NextResponse.json({ deleted: true });
}
