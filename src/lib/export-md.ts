import { CRITERIA_LABELS } from "@/lib/scoring";
import type { UimProject } from "@/types/uim";

export function exportProjectToMarkdown(project: UimProject): string {
  const lines: string[] = [];
  lines.push(`# Laporan Projek UIM: ${project.title}`);
  lines.push(`- **ID Projek:** \`${project.id}\``);
  lines.push(`- **Tahap Semasa:** ${project.currentStage}`);
  lines.push(`- **Dikemas kini:** ${new Date(project.updatedAt).toLocaleString("ms-MY")}`);
  lines.push("");

  if (project.intake) {
    lines.push("## 1. Problem Intake");
    lines.push(`- **Masalah Teras:** ${project.intake.coreProblem}`);
    lines.push(`- **Sasaran Pengguna:** ${project.intake.targetUsers}`);
    lines.push(
      `- **Bajet & Masa:** ${project.intake.budgetCurrency} ${project.intake.budgetAmount.toLocaleString()} (${project.intake.timelineWeeks} minggu)`
    );
    lines.push(`- **Hasil Dikehendaki:** ${project.intake.desiredOutcome}`);
    lines.push(`- **Kata Kunci Carian:** ${project.intake.searchKeywords.join(", ")}`);
    lines.push("");
  }

  if (project.marketEvidence.length > 0) {
    lines.push("## 2. Market Research (4 Sumber)");
    for (const ev of project.marketEvidence) {
      lines.push(
        `- **[${ev.source}]** (${ev.evidenceStrength} · ${ev.painCategory}) — ${ev.summary}`
      );
    }
    lines.push("");
  }

  if (project.ideas.length > 0) {
    lines.push("## 3. Idea Generator & 4. Idea Evaluator (Skor 100 Mata)");
    for (const idea of project.ideas) {
      const ev = project.evaluations.find((e) => e.ideaId === idea.id);
      const selectedTag = project.selectedIdeaId === idea.id ? " ⭐ DIPILIH" : "";
      lines.push(`### ${idea.title}${selectedTag}`);
      lines.push(`- **Cadangan Nilai:** ${idea.valueProposition}`);
      lines.push(`- **Niche:** ${idea.targetNiche}`);
      lines.push(`- **Pembezaan:** ${idea.differentiator}`);
      lines.push(`- **Model Pengewangan:** ${idea.monetizationModel}`);
      if (ev) {
        lines.push(`- **Jumlah Skor:** **${ev.totalScore}/100** (${ev.recommendation})`);
        lines.push(`  - ${CRITERIA_LABELS.problemStrength}: ${ev.problemStrength.score}/${ev.problemStrength.max}`);
        lines.push(`  - ${CRITERIA_LABELS.demandEvidence}: ${ev.demandEvidence.score}/${ev.demandEvidence.max}`);
        lines.push(`  - ${CRITERIA_LABELS.willingnessToPay}: ${ev.willingnessToPay.score}/${ev.willingnessToPay.max}`);
        lines.push(`  - ${CRITERIA_LABELS.competitionGap}: ${ev.competitionGap.score}/${ev.competitionGap.max}`);
        lines.push(`  - ${CRITERIA_LABELS.buildFeasibility}: ${ev.buildFeasibility.score}/${ev.buildFeasibility.max}`);
        lines.push(`  - ${CRITERIA_LABELS.retentionPotential}: ${ev.retentionPotential.score}/${ev.retentionPotential.max}`);
        lines.push(`  - **Risiko Utama:** ${ev.keyRisks.join("; ")}`);
      }
      lines.push("");
    }
  }

  if (project.architecture) {
    lines.push("## 5. Solution Architect");
    lines.push("### Fungsi Must-Have");
    project.architecture.mustHaveFeatures.forEach((f) => lines.push(`- ${f}`));
    lines.push("### Timbunan Teknologi");
    project.architecture.techStack.forEach((t) =>
      lines.push(`- **${t.layer}:** ${t.choice} — ${t.reason}`)
    );
    lines.push("");
  }

  if (project.mvpArtifact) {
    lines.push("## 6. MVP Generator");
    lines.push("```text");
    lines.push(project.mvpArtifact.fileTree.join("\n"));
    lines.push("```");
    lines.push(project.mvpArtifact.setupGuideMd);
    lines.push("");
  }

  if (project.testReport) {
    lines.push("## 7. Testing Agent");
    lines.push(
      `- Fungsi: ${project.testReport.functionalPass ? "LULUS" : "GAGAL"} | Pengiraan: ${project.testReport.calculationPass ? "LULUS" : "GAGAL"} | Keselamatan: ${project.testReport.securityPass ? "LULUS" : "GAGAL"} | Kes Penggunaan: ${project.testReport.useCasePass ? "LULUS" : "GAGAL"}`
    );
    for (const f of project.testReport.findings) {
      lines.push(`- **[${f.severity} · ${f.category}]** ${f.description} — *Cadangan:* ${f.fixSuggestion}`);
    }
    lines.push("");
  }

  if (project.validationExperiments.length > 0) {
    lines.push("## 8. Business Validation");
    for (const exp of project.validationExperiments) {
      lines.push(
        `- **[${exp.experimentType}]** Hipotesis: ${exp.hypothesis} | Metrik: ${exp.successMetric} (Sasaran: ${exp.targetThreshold})`
      );
    }
    lines.push("");
  }

  if (project.deploymentPlan) {
    lines.push("## 9. Deployment Planner");
    lines.push(`- **Sasaran Hos:** ${project.deploymentPlan.hostingTarget}`);
    lines.push(`- **Env Wajib:** ${project.deploymentPlan.envVarsRequired.join(", ")}`);
    lines.push("");
  }

  if (project.performanceReview) {
    lines.push("## 10. Performance Review");
    for (const m of project.performanceReview.metricsSummary) {
      lines.push(`- **${m.metric}:** Sasaran ${m.target} vs Sebenar ${m.actual} (${m.status})`);
    }
    lines.push("");
  }

  if (project.storyboard && project.storyboard.screens.length > 0) {
    lines.push("## Studio Skrin Visual (Website / App Storyboard)");
    lines.push(
      `- **Jenama:** ${project.storyboard.brandName} | **Mod:** ${project.storyboard.deviceMode} | **Tema:** ${project.storyboard.brandColor}`
    );
    project.storyboard.screens.forEach((sc, idx) => {
      lines.push(`### Skrin ${idx + 1}: ${sc.title} (${sc.template})`);
      lines.push(`- ${sc.subtitle}`);
      sc.blocks.forEach((b) => lines.push(`  - [${b.type}] ${b.label}${b.detail ? ` — ${b.detail}` : ""}`));
    });
    lines.push("");
  }

  if (project.improvements.length > 0) {
    lines.push("## Gelung Pembelajaran Terkawal (Improvement Loop)");
    for (const imp of project.improvements) {
      lines.push(
        `- **[${imp.status} · Risiko ${imp.riskLevel}]** ${imp.proposedChange} (Punca: ${imp.rootCause} | Ujian Sandbox: ${imp.sandboxTestPassed ? "Lulus" : "Belum"})`
      );
    }
    lines.push("");
  }

  return lines.join("\n");
}
