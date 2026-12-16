import { z } from "zod";

export const PIPELINE_STAGES = [
  "PROBLEM_INTAKE",
  "MARKET_RESEARCH",
  "IDEA_GENERATOR",
  "IDEA_EVALUATOR",
  "SOLUTION_ARCHITECT",
  "MVP_GENERATOR",
  "TESTING_AGENT",
  "BUSINESS_VALIDATION",
  "DEPLOYMENT_PLANNER",
  "PERFORMANCE_REVIEW",
  "IMPROVEMENT_LOOP",
] as const;

export type PipelineStage = (typeof PIPELINE_STAGES)[number];

export const STAGE_META: Record<
  PipelineStage,
  { number: number; label: string; shortLabel: string; description: string; requiresGate?: boolean }
> = {
  PROBLEM_INTAKE: {
    number: 1,
    label: "1. Problem Intake",
    shortLabel: "Intake",
    description: "Mengumpulkan masalah, sasaran pengguna, bajet dan hasil dikehendaki.",
  },
  MARKET_RESEARCH: {
    number: 2,
    label: "2. Market Research",
    shortLabel: "Pasaran",
    description: "Mengkaji pesaing & bukti permintaan daripada Google Trends, Google Play, G2 & Reddit.",
  },
  IDEA_GENERATOR: {
    number: 3,
    label: "3. Idea Generator",
    shortLabel: "Idea",
    description: "Menghasilkan pelbagai penyelesaian berasaskan jurang masalah yang disahkan.",
  },
  IDEA_EVALUATOR: {
    number: 4,
    label: "4. Idea Evaluator",
    shortLabel: "Skor 100",
    description: "Menilai idea secara berangka (100 mata) dengan 6 kriteria berwajaran.",
    requiresGate: true,
  },
  SOLUTION_ARCHITECT: {
    number: 5,
    label: "5. Solution Architect",
    shortLabel: "Seni Bina",
    description: "Menentukan fungsi MoSCoW, teknologi, model data dan aliran sistem.",
    requiresGate: true,
  },
  MVP_GENERATOR: {
    number: 6,
    label: "6. MVP Generator",
    shortLabel: "MVP",
    description: "Menyediakan spesifikasi, struktur fail, dan kod permulaan MVP.",
  },
  TESTING_AGENT: {
    number: 7,
    label: "7. Testing Agent",
    shortLabel: "Ujian",
    description: "Menguji fungsi, pengiraan, keselamatan dan kes penggunaan.",
    requiresGate: true,
  },
  BUSINESS_VALIDATION: {
    number: 8,
    label: "8. Business Validation",
    shortLabel: "Validasi",
    description: "Merangka eksperimen minat & kesanggupan membayar pelanggan.",
  },
  DEPLOYMENT_PLANNER: {
    number: 9,
    label: "9. Deployment Planner",
    shortLabel: "Terbit",
    description: "Menyediakan pelan penerbitan, konfigurasi, pemantauan dan rollback.",
  },
  PERFORMANCE_REVIEW: {
    number: 10,
    label: "10. Performance Review",
    shortLabel: "Prestasi",
    description: "Menganalisis prestasi produk, maklum balas dan hasil ujian.",
  },
  IMPROVEMENT_LOOP: {
    number: 11,
    label: "Improvement Loop",
    shortLabel: "Gelung",
    description: "Gelung pembelajaran terkawal (8 langkah) dengan kelulusan manusia.",
    requiresGate: true,
  },
};

export type EvidenceSource =
  | "GOOGLE_TRENDS"
  | "GOOGLE_PLAY"
  | "G2"
  | "REDDIT"
  | "CUSTOMER_INTERVIEW"
  | "OTHER";

export type EvidenceStrength = "HYPOTHESIS_SIGNAL" | "MODERATE" | "STRONG";
export type RiskLevel = "LOW" | "MEDIUM" | "HIGH";
export type Recommendation = "STRONG_GO" | "CONDITIONAL_GO" | "ITERATE" | "KILL";
export type ApprovalDecision = "PENDING" | "APPROVED" | "REJECTED";

export const ProblemIntakeInputSchema = z.object({
  title: z.string().min(3, "Tajuk projek sekurang-kurangnya 3 aksara"),
  problemStatement: z.string().min(10, "Terangkan masalah sekurang-kurangnya 10 aksara"),
  targetUsers: z.string().min(3, "Nyatakan sasaran pengguna"),
  budgetAmount: z.coerce.number().min(0).default(5000),
  budgetCurrency: z.string().default("MYR"),
  timelineWeeks: z.coerce.number().min(1).max(104).default(6),
  desiredOutcome: z.string().min(5, "Nyatakan hasil yang dikehendaki"),
  constraints: z.array(z.string()).default([]),
});

export interface ProblemIntake {
  problemStatement: string;
  coreProblem: string;
  targetUsers: string;
  budgetAmount: number;
  budgetCurrency: string;
  timelineWeeks: number;
  desiredOutcome: string;
  constraints: string[];
  searchKeywords: string[];
  clarifyingQuestions: string[];
}

export interface MarketEvidenceItem {
  id: string;
  source: EvidenceSource;
  sourceUrl?: string;
  queryOrKeyword: string;
  summary: string;
  painCategory:
    | "MISSING_FEATURE"
    | "UX_ISSUE"
    | "PRICING"
    | "LOCALIZATION"
    | "PERFORMANCE"
    | "DEMAND_TREND"
    | "MARKET_SIGNAL";
  evidenceStrength: EvidenceStrength;
  collectedAt: string;
}

export interface IdeaItem {
  id: string;
  title: string;
  valueProposition: string;
  targetNiche: string;
  monetizationModel: string;
  differentiator: string;
  linkedEvidenceIds: string[];
  status: "DRAFT" | "SHORTLISTED" | "SELECTED" | "ARCHIVED";
}

export interface CriterionScore {
  score: number;
  max: number;
  reason: string;
  evidenceIds: string[];
}

export interface IdeaEvaluation {
  ideaId: string;
  problemStrength: CriterionScore; // max 20
  demandEvidence: CriterionScore; // max 20
  willingnessToPay: CriterionScore; // max 20
  competitionGap: CriterionScore; // max 15
  buildFeasibility: CriterionScore; // max 15
  retentionPotential: CriterionScore; // max 10
  totalScore: number;
  recommendation: Recommendation;
  keyRisks: string[];
  evaluatedAt: string;
}

export interface SolutionArchitecture {
  ideaId: string;
  mustHaveFeatures: string[];
  shouldHaveFeatures: string[];
  nonGoals: string[];
  techStack: { layer: string; choice: string; reason: string }[];
  systemFlowMermaid: string;
  dataEntities: { name: string; fields: string[] }[];
  apiEndpoints: { method: string; path: string; purpose: string }[];
}

export interface MvpArtifact {
  ideaId: string;
  fileTree: string[];
  files: { path: string; purpose: string; snippet: string }[];
  envExample: string;
  setupGuideMd: string;
}

export interface TestFinding {
  id: string;
  severity: "CRITICAL" | "HIGH" | "MEDIUM" | "LOW";
  category: "FUNCTIONAL" | "CALCULATION" | "SECURITY" | "USE_CASE";
  description: string;
  fixSuggestion: string;
}

export interface TestReport {
  functionalPass: boolean;
  calculationPass: boolean;
  securityPass: boolean;
  useCasePass: boolean;
  findings: TestFinding[];
  executedAt: string;
}

export interface ValidationExperiment {
  id: string;
  experimentType: "LANDING_PAGE" | "PRE_ORDER" | "CUSTOMER_INTERVIEW" | "CONCIERGE_MVP";
  hypothesis: string;
  successMetric: string;
  targetThreshold: string;
  budgetNeeded: string;
  interviewScript: string[];
  actualResult?: string;
  status: "PLANNED" | "RUNNING" | "VALIDATED" | "INVALIDATED";
}

export interface DeploymentPlan {
  hostingTarget: string;
  envVarsRequired: string[];
  ciCdSteps: string[];
  monitoringMetrics: string[];
  rollbackSteps: string[];
  launchChecklist: string[];
}

export interface PerformanceReview {
  reviewPeriod: string;
  metricsSummary: { metric: string; target: string; actual: string; status: "MET" | "MISSED" }[];
  userFeedbackThemes: string[];
  bottlenecks: string[];
  createdAt: string;
}

export interface ImprovementHypothesis {
  id: string;
  baselineHypothesis: string;
  measurableTest: string;
  targetValue: string;
  actualValue: string;
  rootCause: string;
  proposedChange: string;
  riskLevel: RiskLevel;
  sandboxTestPassed: boolean;
  requiresHumanApproval: boolean;
  approvalGateId?: string;
  status: "PROPOSED" | "SANDBOX_TESTED" | "AWAITING_APPROVAL" | "APPROVED" | "REJECTED" | "APPLIED";
  createdAt: string;
}

export interface ApprovalGate {
  id: string;
  stage: PipelineStage;
  riskLevel: RiskLevel;
  summaryForHuman: string;
  decision: ApprovalDecision;
  decisionNotes?: string;
  decidedAt?: string;
  createdAt: string;
}

export interface AgentRunLog {
  id: string;
  stage: PipelineStage;
  mode: "GEMINI_API" | "SIMULATION_ENGINE";
  modelId: string;
  status: "COMPLETED" | "FAILED";
  durationMs: number;
  summary: string;
  createdAt: string;
}

export interface WorkflowStepConfig {
  stage: PipelineStage;
  enabled: boolean;
  requireApproval: boolean;
  assignedRole: string;
  customNotes?: string;
}

export interface WorkflowPlan {
  status: "DRAFT" | "DISPATCHED";
  executionMode: "STEP_BY_STEP" | "AUTO_WITH_GATES";
  steps: WorkflowStepConfig[];
  dispatchedAt?: string;
}

export type ScreenBlockType =
  | "HERO_SPLASH"
  | "AUTH_FORM"
  | "SEARCH_BAR"
  | "PROMO_BANNER"
  | "CATEGORY_CHIPS"
  | "CARD_GRID"
  | "DETAIL_VIEW"
  | "ORDER_CART"
  | "MAP_TRACKER"
  | "STATS_METRICS"
  | "PROFILE_MENU"
  | "CTA_BUTTON";

export interface ScreenBlock {
  id: string;
  type: ScreenBlockType;
  label: string;
  detail?: string;
}

export type ScreenTemplateType =
  | "SPLASH"
  | "AUTH"
  | "HOME"
  | "CATALOG"
  | "DETAIL"
  | "CHECKOUT"
  | "TRACKING"
  | "PROFILE"
  | "CUSTOM";

export interface StoryboardScreen {
  id: string;
  title: string;
  subtitle: string;
  template: ScreenTemplateType;
  blocks: ScreenBlock[];
}

export type BrandThemeColor = "orange" | "indigo" | "emerald" | "sky" | "rose";

export interface ProjectStoryboard {
  brandName: string;
  brandColor: BrandThemeColor;
  deviceMode: "MOBILE" | "WEB";
  screens: StoryboardScreen[];
  updatedAt: string;
}

export interface UimProject {
  id: string;
  title: string;
  currentStage: PipelineStage;
  completedStages: PipelineStage[];
  selectedIdeaId?: string;
  workflowPlan?: WorkflowPlan;
  storyboard?: ProjectStoryboard;
  intake?: ProblemIntake;
  marketEvidence: MarketEvidenceItem[];
  ideas: IdeaItem[];
  evaluations: IdeaEvaluation[];
  architecture?: SolutionArchitecture;
  mvpArtifact?: MvpArtifact;
  testReport?: TestReport;
  validationExperiments: ValidationExperiment[];
  deploymentPlan?: DeploymentPlan;
  performanceReview?: PerformanceReview;
  improvements: ImprovementHypothesis[];
  approvalGates: ApprovalGate[];
  agentRuns: AgentRunLog[];
  createdAt: string;
  updatedAt: string;
}

export const DEFAULT_ROLE_BY_STAGE: Record<PipelineStage, string> = {
  PROBLEM_INTAKE: "Product Strategist",
  MARKET_RESEARCH: "Market Researcher",
  IDEA_GENERATOR: "Creative Ideator",
  IDEA_EVALUATOR: "Skeptical Evaluator",
  SOLUTION_ARCHITECT: "Solution Architect",
  MVP_GENERATOR: "Full-Stack Builder",
  TESTING_AGENT: "QA & Security Agent",
  BUSINESS_VALIDATION: "Growth Validator",
  DEPLOYMENT_PLANNER: "DevOps Planner",
  PERFORMANCE_REVIEW: "Analytics Reviewer",
  IMPROVEMENT_LOOP: "Governance Controller",
};

export function createDefaultWorkflowPlan(): WorkflowPlan {
  return {
    status: "DRAFT",
    executionMode: "AUTO_WITH_GATES",
    steps: PIPELINE_STAGES.map((stage) => ({
      stage,
      enabled: true,
      requireApproval: Boolean(STAGE_META[stage].requiresGate),
      assignedRole: DEFAULT_ROLE_BY_STAGE[stage],
    })),
  };
}
