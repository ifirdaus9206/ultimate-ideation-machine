import crypto from "crypto";
import { NextResponse } from "next/server";
import { calculateCostsFromHours, normalizeProblem } from "@/lib/discovery-scoring";
import { deleteDiscovery, getDiscovery, saveDiscovery } from "@/lib/discovery-store";
import type { IdeaDiscovery, SeverityLevel } from "@/types/discovery";

export async function GET(_req: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const discovery = await getDiscovery(id);
  if (!discovery) return NextResponse.json({ error: "Sesi tidak ditemui" }, { status: 404 });
  return NextResponse.json({ discovery });
}

export async function PATCH(req: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const body = await req.json();
  let discovery: IdeaDiscovery | undefined = (await getDiscovery(id)) || body.discovery;
  if (!discovery) return NextResponse.json({ error: "Sesi tidak ditemui" }, { status: 404 });

  if (body.customization) {
    discovery.customization = { ...discovery.customization, ...body.customization };
    discovery.status = "CUSTOMIZED";
  }

  if (body.market) {
    discovery.market = { ...discovery.market, ...body.market };
  }

  if (body.rate) {
    discovery.rate = { ...discovery.rate, ...body.rate };
  }

  if (Array.isArray(body.problems)) {
    discovery.problems = body.problems;
  }

  if (Array.isArray(body.aiEnhancements)) {
    discovery.aiEnhancements = body.aiEnhancements;
  }

  if (body.blueprint) {
    discovery.blueprint = { ...discovery.blueprint, ...body.blueprint };
  }

  if (body.addUserProblem && typeof body.addUserProblem.title === "string") {
    const sev = (body.addUserProblem.severity as SeverityLevel) || "HIGH";
    const baseScore = sev === "HIGH" ? 82 : sev === "MEDIUM" ? 56 : 30;
    const newProb = normalizeProblem({
      id: `prob-${crypto.randomUUID().slice(0, 6)}`,
      title: body.addUserProblem.title.trim(),
      affectedUsers: discovery.targetUsersHint || `Pengguna ${discovery.ideaTitle}`,
      frequency: sev === "HIGH" ? "HARIAN" : "MINGGUAN",
      impact: body.addUserProblem.impact || "Masalah ditambah sendiri oleh pemilik projek.",
      severity: sev,
      severityScore: baseScore,
      factors: { impact: baseScore, frequency: baseScore, reach: baseScore, noAlternative: baseScore },
      evidenceHint: "Input terus daripada pemilik projek.",
      confidence: "TINGGI",
      source: "USER",
      selected: true,
    });
    discovery.problems = [newProb, ...discovery.problems];
  }

  if (typeof body.restoreVersion === "number") {
    const snap = discovery.versions.find((v) => v.version === body.restoreVersion);
    if (snap) {
      discovery.customization = snap.customization;
      if (snap.analysis) discovery.analysis = snap.analysis;
      if (snap.blueprint) discovery.blueprint = snap.blueprint;
    }
  }

  // Always keep costs synced with active platform & developer rate
  const activePlatform =
    discovery.customization.platformOverride || discovery.platformFit.recommended;
  discovery.costs = calculateCostsFromHours(
    discovery.market.region,
    discovery.rate.hourlyRate,
    discovery.rate.type,
    activePlatform
  );

  const saved = await saveDiscovery(discovery);
  return NextResponse.json({ discovery: saved });
}

export async function DELETE(_req: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  await deleteDiscovery(id);
  return NextResponse.json({ deleted: true });
}
