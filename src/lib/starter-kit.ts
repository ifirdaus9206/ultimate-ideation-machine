import JSZip from "jszip";
import {
  buildDesignMdContent,
  type AntiSlopPresetId,
} from "@/lib/anti-slop-design";
import { getStarterPrompt } from "@/lib/discovery-scoring";
import type { IdeaDiscovery, ProjectBlueprint } from "@/types/discovery";

export { getStarterPrompt };

function asArr<T = string>(val: unknown): T[] {
  if (Array.isArray(val)) return val as T[];
  if (typeof val === "string" && val.trim()) return [val as T];
  return [];
}

function asStr(val: unknown, fallback = ""): string {
  if (typeof val === "string") return val;
  if (val === null || val === undefined) return fallback;
  return typeof val === "object" ? JSON.stringify(val) : String(val);
}

function buildFilesMap(
  discovery: IdeaDiscovery,
  designPresetId?: AntiSlopPresetId
): Record<string, string> {
  const bp: ProjectBlueprint | undefined = discovery.blueprint;
  const an = discovery.analysis;
  const isEn = discovery.market.exportLanguage === "EN";
  const selectedProblems = discovery.problems.filter((p) => p.selected);
  const platform = discovery.customization.platformOverride || discovery.platformFit.recommended;

  const files: Record<string, string> = {};

  // 0. DESIGN.md (Anti-AI-Slop Human-Crafted Design Contract)
  files["DESIGN.md"] = buildDesignMdContent(discovery.ideaTitle, designPresetId);

  // 1. AGENTS.md (100% neutral — zero mention of UIM)
  files["AGENTS.md"] = `# Agent Build Instructions — ${discovery.ideaTitle}

## Project Mission
${an?.executiveSummary || `Build ${discovery.ideaTitle} for ${discovery.targetUsersHint || "target users"} on ${platform}.`}

## Source of Truth
1. Read \`DESIGN.md\` FIRST before writing any UI code (strict Anti-AI-Slop visual contract).
2. Read \`PLAN.md\` for product goals, scope, cost guardrails, and tech stack.
3. Read \`docs/02-sitemap.md\` for the exact screen routes, file paths, and dashboard layout.
4. Follow \`TASKS.md\` strictly in numerical order (\`T-01\` → final task).

## Non-Negotiable Rules
- Follow \`DESIGN.md\` strictly: use the specified fonts, 60-30-10 color tokens, and avoid generic purple gradients or cookie-cutter 3-card layouts.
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
  const selectedEnhancements = asArr<NonNullable<IdeaDiscovery["aiEnhancements"]>[number]>(
    discovery.aiEnhancements
  ).filter((e) => e.selected);
  const chatNotes = asArr<NonNullable<IdeaDiscovery["chatPlanNotes"]>[number]>(
    discovery.chatPlanNotes
  );

  files["PLAN.md"] = `# Master Project Plan — ${discovery.ideaTitle}

## 1. Executive Summary & United Concept (Owner Idea + AI Expansion)
- **Owner's Core Idea:** ${discovery.userIdeaNotes || discovery.ideaTitle}
${an?.executiveSummary || "N/A"}

${
  selectedEnhancements.length > 0
    ? `### AI Enhancements United Into This Plan\n${selectedEnhancements
        .map((e) => `- **[${e.category}] ${e.title}:** ${e.detail} *(How it unites: ${e.howItUnitesWithUserIdea})*`)
        .join("\n")}\n`
    : ""
}
${
  chatNotes.length > 0
    ? `### Additional Clarifications & Directions Added to Plan\n${chatNotes
        .map((n) => `- **[${n.topic}]:** ${n.explanation}`)
        .join("\n")}\n`
    : ""
}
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

${asArr<ProjectBlueprint["tasks"][number]>(bp?.tasks)
  .map(
    (t) => `## [ ] ${asStr(t.id, "T-XX")}: ${asStr(t.title)} (${asStr(t.phase)})
- **Files:** ${asArr<string>(t.files).map((f) => `\`${f}\``).join(", ")}
- **Steps:**
${asArr<string>(t.steps).map((s) => `  1. ${asStr(s)}`).join("\n")}
- **Acceptance Criteria:** ${asStr(t.acceptanceCriteria)}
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
  files[".env.example"] =
    (asArr<string>(bp?.deployPlan?.envVars).length
      ? asArr<string>(bp?.deployPlan?.envVars)
      : ["DATABASE_URL", "NEXT_PUBLIC_APP_URL"]
    )
      .map((v) => `${asStr(v)}=`)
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
${asArr<ProjectBlueprint["sitemap"][number]>(bp?.sitemap)
  .map(
    (s) =>
      `| ${asStr(s.screenName)} | \`${asStr(s.route)}\` | \`${asStr(s.filePath)}\` | ${asArr<string>(s.dataUsed).join(", ")} | ${asArr<string>(s.accessRoles).join(", ")} | ${asStr(s.layoutNotes)} |`
  )
  .join("\n")}

## Dashboard Layout Specification
- **Navigation Style:** ${asStr(bp?.dashboardLayout?.navigationStyle, "Responsive Sidebar + Mobile Bottom Nav")}

| Widget | Location | Component File | Purpose |
| --- | --- | --- | --- |
${asArr<ProjectBlueprint["dashboardLayout"]["widgets"][number]>(bp?.dashboardLayout?.widgets)
  .map((w) => `| ${asStr(w.name)} | ${asStr(w.location)} | \`${asStr(w.componentFile)}\` | ${asStr(w.purpose)} |`)
  .join("\n")}
`;

  // 9. docs/03-screens.md
  files["docs/03-screens.md"] = `# Screen Storyboard & Components

${asArr<ProjectBlueprint["screens"][number]>(bp?.screens)
  .map(
    (sc, idx) => `## ${idx + 1}. ${asStr(sc.name)} (\`${asStr(sc.route)}\`)
${asArr<string>(sc.blocks).map((b) => `- ${asStr(b)}`).join("\n")}
`
  )
  .join("\n")}
`;

  // 10. docs/04-data-model.md
  files["docs/04-data-model.md"] = `# Data Model & Sample Records

${asArr<ProjectBlueprint["dataModel"][number]>(bp?.dataModel)
  .map(
    (m) => `## Table: \`${asStr(m.table)}\`
- **Relations:** ${asStr(m.relations)}
- **Fields:**
${asArr<string>(m.fields).map((f) => `  - ${asStr(f)}`).join("\n")}
- **Sample Seed Record:**
\`\`\`json
${asStr(m.sampleRecord, "{}")}
\`\`\`
`
  )
  .join("\n")}
`;

  // 11. docs/05-api.md
  files["docs/05-api.md"] = `# API Contracts

| Method | Path | Roles | Input | Output |
| --- | --- | --- | --- | --- |
${asArr<ProjectBlueprint["apiContracts"][number]>(bp?.apiContracts)
  .map((a) => `| \`${asStr(a.method, "GET")}\` | \`${asStr(a.path)}\` | ${asArr<string>(a.roles).join(", ")} | ${asStr(a.input)} | ${asStr(a.output)} |`)
  .join("\n")}

## Roles & Permissions
${asArr<ProjectBlueprint["rolesAndPermissions"][number]>(bp?.rolesAndPermissions)
  .map((r) => `### ${asStr(r.role)}\n${asArr<string>(r.permissions).map((p) => `- ${asStr(p)}`).join("\n")}`)
  .join("\n\n")}
`;

  // 12. docs/06-design.md
  files["docs/06-design.md"] = `# Design Tokens & UI Guidelines

- **Primary Color:** ${asStr(bp?.designTokens?.primaryColor, "#4f46e5")}
- **Surface Color:** ${asStr(bp?.designTokens?.surfaceColor, "#090d16")}
- **Font Family:** ${asStr(bp?.designTokens?.fontFamily, "Inter / System UI")}
- **Spacing Scale:** ${asStr(bp?.designTokens?.spacingScale, "4px base")}
- **Responsiveness:** Must support mobile portrait (375px) and desktop (>= 1024px) cleanly with zero horizontal overflow.
`;

  // 13. docs/07-testing.md
  files["docs/07-testing.md"] = `# Testing & Verification Plan

## Unit Tests
${asArr<string>(bp?.testPlan?.unitTests).map((t) => `- ${asStr(t)}`).join("\n")}

## End-to-End Flows
${asArr<string>(bp?.testPlan?.e2eFlows).map((t) => `- ${asStr(t)}`).join("\n")}

## Edge Cases
${asArr<string>(bp?.testPlan?.edgeCases).map((t) => `- ${asStr(t)}`).join("\n")}
`;

  // 14. docs/08-deploy.md
  files["docs/08-deploy.md"] = `# Deployment & Launch Plan

- **Hosting Target:** ${asStr(bp?.deployPlan?.hosting, "Vercel + PostgreSQL")}
- **Required Environment Variables:** ${asArr<string>(bp?.deployPlan?.envVars).map((v) => `\`${asStr(v)}\``).join(", ")}

## Pre-Launch Checklist
${asArr<string>(bp?.deployPlan?.launchChecklist).map((c) => `- [ ] ${asStr(c)}`).join("\n")}
`;

  // 14.5 docs/09-master-big-map.md (Master Architecture & Prototype Handoff Big Map)
  const sitemapList = asArr<ProjectBlueprint["sitemap"][number]>(bp?.sitemap);
  const apiList = asArr<ProjectBlueprint["apiContracts"][number]>(bp?.apiContracts);
  const tableList = asArr<ProjectBlueprint["dataModel"][number]>(bp?.dataModel);

  files["docs/09-master-big-map.md"] = `# Master Big Map — Prototype to Development Handoff (${discovery.ideaTitle})

> **Source of Truth:** Built strictly from the project owner's idea and validated clickable prototype.
${discovery.userIdeaNotes ? `\n## Owner's Original Idea Specification\n${discovery.userIdeaNotes}\n` : ""}
## System Architecture & User Flow Map (Mermaid)
\`\`\`mermaid
flowchart LR
${sitemapList.map((s, i) => `  S${i}["${asStr(s.screenName)}\\n(${asStr(s.route)})"]`).join("\n")}
${sitemapList.slice(0, -1).map((_, i) => `  S${i} --> S${i + 1}`).join("\n")}
${apiList.map((a, i) => `  A${i}["${asStr(a.method)} ${asStr(a.path)}"]`).join("\n")}
${tableList.map((t, i) => `  D${i}[("${asStr(t.table)}")]`).join("\n")}
${sitemapList.length > 0 ? apiList.map((_, i) => `  S${Math.min(2, sitemapList.length - 1)} --> A${i}`).join("\n") : ""}
${apiList.length > 0 ? tableList.map((_, i) => `  A${i % apiList.length} --> D${i}`).join("\n") : ""}
\`\`\`

## Prototype Handoff Summary
- **Total Screens Validated:** ${sitemapList.length}
- **Dashboard Widgets:** ${asArr(bp?.dashboardLayout?.widgets).length}
- **API Endpoints:** ${apiList.length}
- **Database Tables:** ${tableList.length}
- **Development Tasks:** ${asArr(bp?.tasks).length}
`;

  // 15. Optional scaffold stub files matching sitemap routes
  for (const route of asArr<ProjectBlueprint["sitemap"][number]>(bp?.sitemap)) {
    const cleanFile = asStr(route.filePath).replace(/^\/+/, "");
    if (!cleanFile) continue;
    const stubPath = `scaffold/${cleanFile}`;
    files[stubPath] = `// Route: ${asStr(route.route)} (${asStr(route.screenName)})
// Access: ${asArr<string>(route.accessRoles).join(", ")}
// Data: ${asArr<string>(route.dataUsed).join(", ")}
// Layout: ${asStr(route.layoutNotes)}
export default function Page() {
  return null; // Implement according to PLAN.md & TASKS.md
}
`;
  }

  return files;
}

export async function generateStarterKitZip(
  discovery: IdeaDiscovery,
  designPresetId?: AntiSlopPresetId
): Promise<Buffer> {
  const slug = discovery.blueprint?.projectSlug || "project-starter-kit";
  const zip = new JSZip();
  const root = zip.folder(slug);
  const files = buildFilesMap(discovery, designPresetId);

  for (const [relPath, content] of Object.entries(files)) {
    root?.file(relPath, content);
  }

  return zip.generateAsync({ type: "nodebuffer", compression: "DEFLATE" });
}

export function generateSingleMarkdownExport(
  discovery: IdeaDiscovery,
  designPresetId?: AntiSlopPresetId
): string {
  const files = buildFilesMap(discovery, designPresetId);
  return [
    files["DESIGN.md"],
    "---",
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
    files["docs/09-master-big-map.md"],
    "---",
    files["TASKS.md"],
  ].join("\n\n");
}
