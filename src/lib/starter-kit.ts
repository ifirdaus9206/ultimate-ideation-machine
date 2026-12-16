import JSZip from "jszip";
import type { IdeaDiscovery, ProjectBlueprint } from "@/types/discovery";

export function getStarterPrompt(discovery: IdeaDiscovery): string {
  const isEn = discovery.market.exportLanguage === "EN";
  if (isEn) {
    return `Read AGENTS.md, PLAN.md, and docs/02-sitemap.md first. Then build the "${discovery.ideaTitle}" project step by step following TASKS.md starting from T-01. Verify each task against its acceptance criteria and mark it [x] before moving to the next task.`;
  }
  return `Baca AGENTS.md, PLAN.md, dan docs/02-sitemap.md terlebih dahulu. Kemudian bina projek "${discovery.ideaTitle}" langkah demi langkah mengikut TASKS.md bermula dari T-01. Sahkan setiap tugasan lulus kriteria penerimaan dan tandakan [x] sebelum beralih ke tugasan seterusnya.`;
}

function buildFilesMap(discovery: IdeaDiscovery): Record<string, string> {
  const bp: ProjectBlueprint | undefined = discovery.blueprint;
  const an = discovery.analysis;
  const isEn = discovery.market.exportLanguage === "EN";
  const selectedProblems = discovery.problems.filter((p) => p.selected);
  const platform = discovery.customization.platformOverride || discovery.platformFit.recommended;

  const files: Record<string, string> = {};

  // 1. AGENTS.md (100% neutral — zero mention of UIM)
  files["AGENTS.md"] = `# Agent Build Instructions — ${discovery.ideaTitle}

## Project Mission
${an?.executiveSummary || `Build ${discovery.ideaTitle} for ${discovery.targetUsersHint || "target users"} on ${platform}.`}

## Source of Truth
1. Read \`PLAN.md\` for product goals, scope, cost guardrails, and tech stack.
2. Read \`docs/02-sitemap.md\` for the exact screen routes, file paths, and dashboard layout.
3. Follow \`TASKS.md\` strictly in numerical order (\`T-01\` → final task).

## Non-Negotiable Rules
- Build ONLY Must-Have features first; defer Phase 2 items until core tasks pass.
- Validate all API inputs with strict schemas (e.g. Zod).
- Never hardcode API keys or secrets; use \`.env.local\` and keep \`.env.example\` updated.
- Ensure mobile portrait responsiveness (375px) and desktop layout on every page.
- After completing each task, run typecheck and build, verify its acceptance criteria, and mark \`[x]\` in \`TASKS.md\`.
`;

  // 2. README.md
  files["README.md"] = `# ${discovery.ideaTitle}

${an?.executiveSummary || ""}

## Target Platform & Stack
- **Platform:** ${platform}
- **Market:** ${discovery.market.region} (${discovery.market.currency})
- **Stack Template:** ${discovery.customization.stackTemplate}

## Project Documentation
- \`AGENTS.md\` — Build instructions for AI coding agents
- \`PLAN.md\` — Full product & architecture plan
- \`TASKS.md\` — Ordered build checklist with acceptance criteria
- \`docs/01-problems.md\` — Prioritized user problems
- \`docs/02-sitemap.md\` — Screen-to-route-to-file map & dashboard layout
- \`docs/03-screens.md\` — Screen storyboard & UI blocks
- \`docs/04-data-model.md\` — Database tables & sample records
- \`docs/05-api.md\` — API endpoint contracts
- \`docs/06-design.md\` — Design tokens & theme
- \`docs/07-testing.md\` — Test & QA plan
- \`docs/08-deploy.md\` — Deployment & launch checklist

## Quick Start for AI Agent
> ${getStarterPrompt(discovery)}
`;

  // 3. PLAN.md
  files["PLAN.md"] = `# Master Project Plan — ${discovery.ideaTitle}

## 1. Executive Summary
${an?.executiveSummary || "N/A"}

## 2. Target Platform & Tech Stack
- **Selected Platform:** ${platform}
- **Upgrade Path:** ${discovery.platformFit.upgradePath}
${(an?.techStack || []).map((t) => `- **${t.layer}:** ${t.choice} — ${t.reason}`).join("\n")}

## 3. MVP Feature Scope
### Must-Have (Phase 1)
${(an?.features.must || []).map((f) => `- ${f}`).join("\n")}

### Should-Have
${(an?.features.should || []).map((f) => `- ${f}`).join("\n")}

### Later (Phase 2)
${(an?.features.later || []).map((f) => `- ${f}`).join("\n")}

## 4. Cost & Budget Summary (${discovery.costs.currency})
- **Estimated Build Cost:** ${discovery.costs.currency} ${discovery.costs.totalBuildExpected.toLocaleString()} (Range: ${discovery.costs.totalBuildLow.toLocaleString()} – ${discovery.costs.totalBuildHigh.toLocaleString()})
- **Estimated Monthly Ops:** ${discovery.costs.currency} ${discovery.costs.totalMonthlyExpected.toLocaleString()}/month
- **Budget Status:** ${an?.finalCostSummary.budgetAdvice || "N/A"}
- **Pricing Model:** ${an?.pricingModel || "N/A"}

## 5. Weekly Execution Roadmap
${(an?.weeklyPlan || []).map((w) => `- **${w.week}:** ${w.focus} → *Deliverable:* ${w.deliverable}`).join("\n")}

## 6. Key Risks & Mitigations
${(an?.risks || []).map((r) => `- **[${r.level}] ${r.title}:** ${r.mitigation}`).join("\n")}
`;

  // 4. TASKS.md
  files["TASKS.md"] = `# Build Tasks — ${discovery.ideaTitle}

> ${isEn ? "Execute in order. Mark [x] only after acceptance criteria pass." : "Laksanakan mengikut urutan. Tandakan [x] hanya selepas kriteria lulus dipenuhi."}

${(bp?.tasks || [])
  .map(
    (t) => `## [ ] ${t.id}: ${t.title} (${t.phase})
- **Files:** ${t.files.map((f) => `\`${f}\``).join(", ")}
- **Steps:**
${t.steps.map((s) => `  1. ${s}`).join("\n")}
- **Acceptance Criteria:** ${t.acceptanceCriteria}
`
  )
  .join("\n")}
`;

  // 5. .agents/skills/build-from-plan/SKILL.md
  files[".agents/skills/build-from-plan/SKILL.md"] = `---
name: build-from-plan
description: Build this project systematically from AGENTS.md, PLAN.md, docs/02-sitemap.md, and TASKS.md, verifying each task before checking it off.
---

# Build From Plan Skill

1. Read \`AGENTS.md\`, \`PLAN.md\`, and \`docs/02-sitemap.md\`.
2. Pick the first unchecked task \`[ ]\` in \`TASKS.md\`.
3. Implement only the files and scope specified for that task.
4. Run typecheck, build, and any relevant checks to verify the task's Acceptance Criteria.
5. Update \`TASKS.md\` from \`[ ]\` to \`[x]\` and proceed to the next task.
`;

  // 6. .env.example
  files[".env.example"] = (bp?.deployPlan.envVars || ["DATABASE_URL", "NEXT_PUBLIC_APP_URL"])
    .map((v) => `${v}=`)
    .join("\n") + "\n";

  // 7. docs/01-problems.md
  files["docs/01-problems.md"] = `# Prioritized User Problems — ${discovery.ideaTitle}

${selectedProblems
  .map(
    (p, i) => `## ${i + 1}. [${p.severity} · ${p.severityScore}/100] ${p.title}
- **Affected Users:** ${p.affectedUsers}
- **Frequency:** ${p.frequency}
- **Impact:** ${p.impact}
- **Evidence Hint:** ${p.evidenceHint} (Confidence: ${p.confidence})
`
  )
  .join("\n")}
`;

  // 8. docs/02-sitemap.md
  files["docs/02-sitemap.md"] = `# Sitemap, Route Map & Dashboard Layout — ${discovery.ideaTitle}

## Screen → Route → File Mapping
| Screen | Route | File Path | Data Used | Access Roles | Layout Notes |
| --- | --- | --- | --- | --- | --- |
${(bp?.sitemap || [])
  .map(
    (s) =>
      `| ${s.screenName} | \`${s.route}\` | \`${s.filePath}\` | ${s.dataUsed.join(", ")} | ${s.accessRoles.join(", ")} | ${s.layoutNotes} |`
  )
  .join("\n")}

## Dashboard Layout Specification
- **Navigation Style:** ${bp?.dashboardLayout.navigationStyle || "Responsive Sidebar + Mobile Bottom Nav"}

| Widget | Location | Component File | Purpose |
| --- | --- | --- | --- |
${(bp?.dashboardLayout.widgets || [])
  .map((w) => `| ${w.name} | ${w.location} | \`${w.componentFile}\` | ${w.purpose} |`)
  .join("\n")}
`;

  // 9. docs/03-screens.md
  files["docs/03-screens.md"] = `# Screen Storyboard & Components

${(bp?.screens || [])
  .map(
    (sc, idx) => `## ${idx + 1}. ${sc.name} (\`${sc.route}\`)
${sc.blocks.map((b) => `- ${b}`).join("\n")}
`
  )
  .join("\n")}
`;

  // 10. docs/04-data-model.md
  files["docs/04-data-model.md"] = `# Data Model & Sample Records

${(bp?.dataModel || [])
  .map(
    (m) => `## Table: \`${m.table}\`
- **Relations:** ${m.relations}
- **Fields:**
${m.fields.map((f) => `  - ${f}`).join("\n")}
- **Sample Seed Record:**
\`\`\`json
${m.sampleRecord}
\`\`\`
`
  )
  .join("\n")}
`;

  // 11. docs/05-api.md
  files["docs/05-api.md"] = `# API Contracts

| Method | Path | Roles | Input | Output |
| --- | --- | --- | --- | --- |
${(bp?.apiContracts || [])
  .map((a) => `| \`${a.method}\` | \`${a.path}\` | ${a.roles.join(", ")} | ${a.input} | ${a.output} |`)
  .join("\n")}

## Roles & Permissions
${(bp?.rolesAndPermissions || [])
  .map((r) => `### ${r.role}\n${r.permissions.map((p) => `- ${p}`).join("\n")}`)
  .join("\n\n")}
`;

  // 12. docs/06-design.md
  files["docs/06-design.md"] = `# Design Tokens & UI Guidelines

- **Primary Color:** ${bp?.designTokens.primaryColor || "#4f46e5"}
- **Surface Color:** ${bp?.designTokens.surfaceColor || "#090d16"}
- **Font Family:** ${bp?.designTokens.fontFamily || "Inter / System UI"}
- **Spacing Scale:** ${bp?.designTokens.spacingScale || "4px base"}
- **Responsiveness:** Must support mobile portrait (375px) and desktop (>= 1024px) cleanly with zero horizontal overflow.
`;

  // 13. docs/07-testing.md
  files["docs/07-testing.md"] = `# Testing & Verification Plan

## Unit Tests
${(bp?.testPlan.unitTests || []).map((t) => `- ${t}`).join("\n")}

## End-to-End Flows
${(bp?.testPlan.e2eFlows || []).map((t) => `- ${t}`).join("\n")}

## Edge Cases
${(bp?.testPlan.edgeCases || []).map((t) => `- ${t}`).join("\n")}
`;

  // 14. docs/08-deploy.md
  files["docs/08-deploy.md"] = `# Deployment & Launch Plan

- **Hosting Target:** ${bp?.deployPlan.hosting || "Vercel + PostgreSQL"}
- **Required Environment Variables:** ${(bp?.deployPlan.envVars || []).map((v) => `\`${v}\``).join(", ")}

## Pre-Launch Checklist
${(bp?.deployPlan.launchChecklist || []).map((c) => `- [ ] ${c}`).join("\n")}
`;

  // 15. Optional scaffold stub files matching sitemap routes
  for (const route of bp?.sitemap || []) {
    const stubPath = `scaffold/${route.filePath.replace(/^\/+/, "")}`;
    files[stubPath] = `// Route: ${route.route} (${route.screenName})
// Access: ${route.accessRoles.join(", ")}
// Data: ${route.dataUsed.join(", ")}
// Layout: ${route.layoutNotes}
export default function Page() {
  return null; // Implement according to PLAN.md & TASKS.md
}
`;
  }

  return files;
}

export async function generateStarterKitZip(discovery: IdeaDiscovery): Promise<Buffer> {
  const slug = discovery.blueprint?.projectSlug || "project-starter-kit";
  const zip = new JSZip();
  const root = zip.folder(slug);
  const files = buildFilesMap(discovery);

  for (const [relPath, content] of Object.entries(files)) {
    root?.file(relPath, content);
  }

  return zip.generateAsync({ type: "nodebuffer", compression: "DEFLATE" });
}

export function generateSingleMarkdownExport(discovery: IdeaDiscovery): string {
  const files = buildFilesMap(discovery);
  return [
    files["PLAN.md"],
    "---",
    files["docs/01-problems.md"],
    "---",
    files["docs/02-sitemap.md"],
    "---",
    files["docs/04-data-model.md"],
    "---",
    files["docs/05-api.md"],
    "---",
    files["TASKS.md"],
  ].join("\n\n");
}
