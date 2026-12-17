import crypto from "crypto";
import { NextResponse } from "next/server";
import { getDiscovery, saveDiscovery } from "@/lib/discovery-store";
import { saveProject } from "@/lib/store";
import { generateStoryboardForProject } from "@/lib/storyboard-gen";
import type { IdeaDiscovery } from "@/types/discovery";
import { createDefaultWorkflowPlan, type UimProject } from "@/types/uim";

export async function POST(req: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await context.params;
    const body = await req.json().catch(() => ({}));
    const discovery: IdeaDiscovery | undefined = (await getDiscovery(id)) || body.discovery;
    if (!discovery) return NextResponse.json({ error: "Sesi tidak ditemui" }, { status: 404 });

    const now = new Date().toISOString();
    const selectedProblems = discovery.problems.filter((p) => p.selected);
    const selectedEnh = (discovery.aiEnhancements || []).filter((e) => e.selected);
    const chatNotes = discovery.chatPlanNotes || [];
    const activePlatform =
      discovery.customization.platformOverride || discovery.platformFit.recommended;
    const autoRun = Boolean(body.autoRun);

    const plan = createDefaultWorkflowPlan();
    if (autoRun) {
      plan.status = "DISPATCHED";
      plan.dispatchedAt = now;
    }

    const combinedProblemStatement = [
      discovery.userIdeaNotes ? `Idea Pengguna: ${discovery.userIdeaNotes}` : "",
      selectedEnh.length
        ? `Perkembangan AI Disatukan: ${selectedEnh.map((e) => e.title).join(", ")}`
        : "",
      chatNotes.length
        ? `Penjelasan & Arah AI Ditambah: ${chatNotes.map((n) => `[${n.topic}] ${n.explanation.slice(0, 140)}`).join(" ; ")}`
        : "",
      selectedProblems.length
        ? `Masalah Fokus: ${selectedProblems.map((p) => p.title).join("; ")}`
        : "",
    ]
      .filter(Boolean)
      .join(" | ");

    const project: UimProject = {
      id: `proj-${crypto.randomUUID().slice(0, 8)}`,
      title: discovery.ideaTitle,
      currentStage: "MARKET_RESEARCH",
      completedStages: ["PROBLEM_INTAKE"],
      workflowPlan: plan,
      intake: {
        problemStatement: combinedProblemStatement || discovery.ideaTitle,
        coreProblem:
          discovery.analysis?.executiveSummary ||
          discovery.userIdeaNotes ||
          selectedProblems[0]?.title ||
          discovery.ideaTitle,
        targetUsers:
          discovery.customization.targetUsersOverride ||
          discovery.targetUsersHint ||
          selectedProblems[0]?.affectedUsers ||
          `Pengguna ${discovery.ideaTitle}`,
        budgetAmount:
          discovery.customization.maxBudget || discovery.costs.totalBuildExpected || 5000,
        budgetCurrency: discovery.market.currency,
        timelineWeeks: discovery.customization.timelineWeeks || 6,
        desiredOutcome:
          discovery.analysis?.features.must.slice(0, 3).join(", ") ||
          `Membina ${discovery.ideaTitle} (${activePlatform})`,
        constraints: discovery.customization.excludedFeatures,
        searchKeywords: [
          `${discovery.ideaTitle} software`,
          `${discovery.ideaTitle} app`,
          `best ${discovery.ideaTitle} ${discovery.market.region.toLowerCase()}`,
        ],
        clarifyingQuestions: [],
      },
      marketEvidence: selectedProblems.map((p) => ({
        id: `ev-${crypto.randomUUID().slice(0, 6)}`,
        source: "OTHER",
        queryOrKeyword: discovery.ideaTitle,
        summary: `[${p.severity} · ${p.severityScore}/100] ${p.title} — ${p.evidenceHint}`,
        painCategory: "MARKET_SIGNAL",
        evidenceStrength: p.confidence === "TINGGI" ? "STRONG" : "HYPOTHESIS_SIGNAL",
        collectedAt: now,
      })),
      ideas: [],
      evaluations: [],
      validationExperiments: [],
      improvements: [],
      approvalGates: [],
      agentRuns: [],
      createdAt: now,
      updatedAt: now,
    };

    const deviceMode = activePlatform === "WEB_APP" ? "WEB" : "MOBILE";
    project.storyboard = await generateStoryboardForProject(project, deviceMode);

    // Sync any custom pages from the user's Interactive Prototype / Big Map into Storyboard
    if (discovery.blueprint?.sitemap?.length && project.storyboard) {
      const existingTitles = new Set(
        project.storyboard.screens.map((s) => s.title.toLowerCase())
      );
      for (const route of discovery.blueprint.sitemap) {
        if (!existingTitles.has(route.screenName.toLowerCase())) {
          project.storyboard.screens.push({
            id: `scr-${crypto.randomUUID().slice(0, 6)}`,
            title: route.screenName,
            subtitle: `${route.route} — ${route.layoutNotes}`,
            template: "CUSTOM",
            blocks: [
              {
                id: `blk-${crypto.randomUUID().slice(0, 6)}`,
                type: "STATS_METRICS",
                label: route.screenName,
                detail: `Fail: ${route.filePath}`,
              },
              {
                id: `blk-${crypto.randomUUID().slice(0, 6)}`,
                type: "CTA_BUTTON",
                label: "Tindakan Utama",
              },
            ],
          });
        }
      }
    }

    const savedProject = await saveProject(project);
    discovery.status = "CONVERTED";
    discovery.convertedProjectId = savedProject.id;
    await saveDiscovery(discovery);

    return NextResponse.json({ project: savedProject, discovery }, { status: 201 });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Gagal menukar kepada projek";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
