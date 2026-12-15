import { NextResponse } from "next/server";
import { z } from "zod";
import { getProject, saveProject } from "@/lib/store";

const ApprovalDecisionSchema = z.object({
  gateId: z.string().min(1),
  decision: z.enum(["APPROVED", "REJECTED"]),
  decisionNotes: z.string().optional(),
});

export async function POST(req: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const project = await getProject(id);
  if (!project) {
    return NextResponse.json({ error: "Projek tidak ditemui" }, { status: 404 });
  }

  const parsed = ApprovalDecisionSchema.safeParse(await req.json());
  if (!parsed.success) {
    return NextResponse.json({ error: "Keputusan kelulusan tidak sah" }, { status: 400 });
  }

  const { gateId, decision, decisionNotes } = parsed.data;
  const gate = project.approvalGates.find((g) => g.id === gateId);
  if (!gate) {
    return NextResponse.json({ error: "Pintu kelulusan tidak ditemui" }, { status: 404 });
  }

  gate.decision = decision;
  gate.decisionNotes = decisionNotes;
  gate.decidedAt = new Date().toISOString();

  // Sync status on linked improvement hypotheses if applicable
  project.improvements = project.improvements.map((imp) => {
    if (imp.approvalGateId !== gateId) return imp;
    return {
      ...imp,
      status: decision === "APPROVED" ? "APPROVED" : "REJECTED",
    };
  });

  const saved = await saveProject(project);
  return NextResponse.json({ project: saved });
}
