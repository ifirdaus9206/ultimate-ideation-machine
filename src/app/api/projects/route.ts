import crypto from "crypto";
import { NextResponse } from "next/server";
import { runStageAgent } from "@/agents/engine";
import { listProjects, saveProject } from "@/lib/store";
import {
  createDefaultWorkflowPlan,
  ProblemIntakeInputSchema,
  type UimProject,
} from "@/types/uim";

export async function GET() {
  const projects = await listProjects();
  return NextResponse.json({
    projects,
    aiMode: process.env.GEMINI_API_KEY ? "GEMINI_API" : "SIMULATION_ENGINE",
  });
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = ProblemIntakeInputSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Input tidak sah", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const now = new Date().toISOString();
    const data = parsed.data;
    const project: UimProject = {
      id: `proj-${crypto.randomUUID().slice(0, 8)}`,
      title: data.title,
      currentStage: "PROBLEM_INTAKE",
      completedStages: [],
      workflowPlan: createDefaultWorkflowPlan(),
      intake: {
        problemStatement: data.problemStatement,
        coreProblem: data.problemStatement,
        targetUsers: data.targetUsers,
        budgetAmount: data.budgetAmount,
        budgetCurrency: data.budgetCurrency,
        timelineWeeks: data.timelineWeeks,
        desiredOutcome: data.desiredOutcome,
        constraints: data.constraints,
        searchKeywords: [],
        clarifyingQuestions: [],
      },
      marketEvidence: [],
      ideas: [],
      evaluations: [],
      validationExperiments: [],
      improvements: [],
      approvalGates: [],
      agentRuns: [],
      createdAt: now,
      updatedAt: now,
    };

    const processed = await runStageAgent(project, "PROBLEM_INTAKE");
    const saved = await saveProject(processed);
    return NextResponse.json({ project: saved }, { status: 201 });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Ralat mencipta projek";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
