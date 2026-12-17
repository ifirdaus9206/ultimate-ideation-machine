import crypto from "crypto";
import { NextResponse } from "next/server";
import { runDiscoveryChatAgent } from "@/agents/discovery-engine";
import { calculateCostsFromHours, normalizeProblem } from "@/lib/discovery-scoring";
import { getDiscovery, saveDiscovery } from "@/lib/discovery-store";
import type { IdeaDiscovery } from "@/types/discovery";

export async function POST(req: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await context.params;
    const body = await req.json();
    const discovery: IdeaDiscovery | undefined = (await getDiscovery(id)) || body.discovery;
    if (!discovery) return NextResponse.json({ error: "Sesi tidak ditemui" }, { status: 404 });

    // Add an AI explanation message directly into the Project Plan
    if (body.action === "ADD_NOTE_TO_PLAN" && typeof body.messageId === "string") {
      const msg = discovery.chatHistory.find((m) => m.id === body.messageId && m.role === "assistant");
      if (msg) {
        const notes = discovery.chatPlanNotes || [];
        const already = notes.some((n) => n.messageId === msg.id);
        if (!already) {
          notes.push({
            id: `note-${crypto.randomUUID().slice(0, 6)}`,
            messageId: msg.id,
            topic: msg.contextTag || "Penjelasan & Arah AI",
            explanation: msg.content,
            addedAt: new Date().toISOString(),
          });
          discovery.chatPlanNotes = notes;
          const nextVer = (discovery.versions[discovery.versions.length - 1]?.version ?? 0) + 1;
          discovery.versions.push({
            version: nextVer,
            label: `v${nextVer} — Tambah Penjelasan AI (${(msg.contextTag || "Pelan").slice(0, 28)})`,
            createdAt: new Date().toISOString(),
            customization: JSON.parse(JSON.stringify(discovery.customization)),
            analysis: discovery.analysis ? JSON.parse(JSON.stringify(discovery.analysis)) : undefined,
            blueprint: discovery.blueprint ? JSON.parse(JSON.stringify(discovery.blueprint)) : undefined,
          });
        }
      }
      const saved = await saveDiscovery(discovery);
      return NextResponse.json({ discovery: saved });
    }

    // Apply or Ignore a proposed change from an assistant message
    if (body.action === "APPLY_CHANGE" || body.action === "IGNORE_CHANGE") {
      const msg = discovery.chatHistory.find((m) => m.proposedChange?.id === body.changeId);
      if (msg?.proposedChange) {
        if (body.action === "IGNORE_CHANGE") {
          msg.proposedChange.ignored = true;
        } else {
          msg.proposedChange.applied = true;
          const p = msg.proposedChange.patch;
          if (p.platformOverride) discovery.customization.platformOverride = p.platformOverride;
          if (typeof p.maxBudget === "number") discovery.customization.maxBudget = p.maxBudget;
          if (typeof p.timelineWeeks === "number") discovery.customization.timelineWeeks = p.timelineWeeks;
          if (p.addMustHaveFeature) {
            discovery.customization.mustHaveFeatures = Array.from(
              new Set([...discovery.customization.mustHaveFeatures, p.addMustHaveFeature])
            );
          }
          if (p.addProblemTitle) {
            const sev = p.addProblemSeverity || "HIGH";
            const sc = sev === "HIGH" ? 80 : sev === "MEDIUM" ? 55 : 30;
            discovery.problems.unshift(
              normalizeProblem({
                id: `prob-${crypto.randomUUID().slice(0, 6)}`,
                title: p.addProblemTitle,
                affectedUsers: discovery.targetUsersHint || `Pengguna ${discovery.ideaTitle}`,
                frequency: "MINGGUAN",
                impact: "Ditambah daripada perbincangan Peti Mesej AI.",
                severity: sev,
                severityScore: sc,
                factors: { impact: sc, frequency: sc, reach: sc, noAlternative: sc },
                evidenceHint: "Cadangan perbincangan AI yang diluluskan pengguna.",
                confidence: "TINGGI",
                source: "USER",
                selected: true,
              })
            );
          }

          const activePlatform =
            discovery.customization.platformOverride || discovery.platformFit.recommended;
          discovery.costs = calculateCostsFromHours(
            discovery.market.region,
            discovery.rate.hourlyRate,
            discovery.rate.type,
            activePlatform
          );

          const nextVer = (discovery.versions[discovery.versions.length - 1]?.version ?? 0) + 1;
          discovery.versions.push({
            version: nextVer,
            label: `v${nextVer} — ${msg.proposedChange.summary.slice(0, 42)}`,
            createdAt: new Date().toISOString(),
            customization: JSON.parse(JSON.stringify(discovery.customization)),
            analysis: discovery.analysis ? JSON.parse(JSON.stringify(discovery.analysis)) : undefined,
            blueprint: discovery.blueprint ? JSON.parse(JSON.stringify(discovery.blueprint)) : undefined,
          });
        }
      }
      const saved = await saveDiscovery(discovery);
      return NextResponse.json({ discovery: saved });
    }

    // Normal chat message
    const userText = String(body.message || "").trim();
    if (!userText) return NextResponse.json({ error: "Mesej kosong" }, { status: 400 });

    const now = new Date().toISOString();
    discovery.chatHistory.push({
      id: `msg-${crypto.randomUUID().slice(0, 6)}`,
      role: "user",
      content: userText,
      contextTag: body.contextTag,
      createdAt: now,
    });

    const { reply, proposedChange } = await runDiscoveryChatAgent(
      discovery,
      userText,
      body.contextTag
    );

    discovery.chatHistory.push({
      id: `msg-${crypto.randomUUID().slice(0, 6)}`,
      role: "assistant",
      content: reply,
      contextTag: body.contextTag,
      proposedChange,
      createdAt: new Date().toISOString(),
    });

    const saved = await saveDiscovery(discovery);
    return NextResponse.json({ discovery: saved });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Ralat Peti Mesej AI";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
