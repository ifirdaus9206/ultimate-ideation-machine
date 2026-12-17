export type MarketRegion = "MALAYSIA" | "GLOBAL";
export type DeveloperRateType = "SELF" | "FREELANCER" | "AGENCY" | "CUSTOM";
export type SeverityLevel = "HIGH" | "MEDIUM" | "LOW";
export type PlatformChoice = "NATIVE_APP" | "WEB_APP" | "PWA" | "BOTH";
export type ExportLanguage = "BM" | "EN";
export type TechStackTemplate = "NEXTJS" | "REACT_NATIVE_EXPO";

export interface MarketConfig {
  region: MarketRegion;
  currency: "MYR" | "USD";
  exportLanguage: ExportLanguage;
}

export interface RateConfig {
  type: DeveloperRateType;
  hourlyRate: number; // 0 for SELF
}

export interface SeverityFactors {
  impact: number; // 0-100 (40%)
  frequency: number; // 0-100 (30%)
  reach: number; // 0-100 (20%)
  noAlternative: number; // 0-100 (10%)
}

export interface DiscoveredProblem {
  id: string;
  title: string;
  affectedUsers: string;
  frequency: "HARIAN" | "MINGGUAN" | "BULANAN";
  impact: string;
  severity: SeverityLevel;
  severityScore: number; // 0-100
  factors: SeverityFactors;
  evidenceHint: string;
  confidence: "TINGGI" | "SEDERHANA" | "ANDAIAN";
  source: "AI" | "USER";
  selected: boolean;
}

export interface CostLineItem {
  item: string;
  hours: number;
  low: number;
  expected: number;
  high: number;
}

export interface MonthlyOpsItem {
  item: string;
  low: number;
  expected: number;
  high: number;
}

export interface CostEstimate {
  currency: "MYR" | "USD";
  buildCost: CostLineItem[];
  totalBuildLow: number;
  totalBuildExpected: number;
  totalBuildHigh: number;
  monthlyOpsCost: MonthlyOpsItem[];
  totalMonthlyLow: number;
  totalMonthlyExpected: number;
  totalMonthlyHigh: number;
  userPainCostMonthly: number;
  userPainExplanation: string;
  assumptions: string[];
}

export interface PlatformOptionScore {
  platform: PlatformChoice;
  label: string;
  score: number; // 0-100
  reasons: string[];
}

export interface PlatformFit {
  recommended: PlatformChoice;
  options: PlatformOptionScore[];
  upgradePath: string;
}

export interface UserCustomization {
  selectedProblemIds: string[];
  severityOverrides: Record<string, SeverityLevel>;
  platformOverride: PlatformChoice | null;
  maxBudget: number | null;
  timelineWeeks: number;
  targetUsersOverride?: string;
  mustHaveFeatures: string[];
  excludedFeatures: string[];
  stackTemplate: TechStackTemplate;
}

export interface TailoredAnalysis {
  executiveSummary: string;
  focusProblems: { problemTitle: string; severity: SeverityLevel; proposedSolution: string }[];
  features: {
    must: string[];
    should: string[];
    later: string[];
  };
  finalCostSummary: {
    estimatedExpected: number;
    userMaxBudget: number | null;
    overBudget: boolean;
    budgetAdvice: string;
  };
  risks: { title: string; level: SeverityLevel; mitigation: string }[];
  finalPlatform: PlatformChoice;
  techStack: { layer: string; choice: string; reason: string }[];
  weeklyPlan: { week: string; focus: string; deliverable: string }[];
  pricingModel: string;
  fitScore: number; // 0-100
}

export interface SitemapRoute {
  screenName: string;
  route: string;
  filePath: string;
  dataUsed: string[];
  accessRoles: string[];
  layoutNotes: string;
}

export interface BlueprintTask {
  id: string;
  phase: string;
  title: string;
  files: string[];
  steps: string[];
  acceptanceCriteria: string;
}

export interface ProjectBlueprint {
  projectSlug: string;
  sitemap: SitemapRoute[];
  dashboardLayout: {
    navigationStyle: string;
    widgets: { name: string; location: string; componentFile: string; purpose: string }[];
  };
  screens: {
    name: string;
    route: string;
    blocks: string[];
  }[];
  dataModel: {
    table: string;
    fields: string[];
    relations: string;
    sampleRecord: string;
  }[];
  apiContracts: {
    method: "GET" | "POST" | "PATCH" | "DELETE";
    path: string;
    roles: string[];
    input: string;
    output: string;
  }[];
  rolesAndPermissions: { role: string; permissions: string[] }[];
  designTokens: {
    primaryColor: string;
    surfaceColor: string;
    fontFamily: string;
    spacingScale: string;
  };
  tasks: BlueprintTask[];
  testPlan: {
    unitTests: string[];
    e2eFlows: string[];
    edgeCases: string[];
  };
  deployPlan: {
    hosting: string;
    envVars: string[];
    launchChecklist: string[];
  };
}

export interface ReadinessCheckItem {
  key: string;
  label: string;
  passed: boolean;
  detail: string;
}

export interface ReadinessReport {
  percentage: number;
  ready: boolean;
  items: ReadinessCheckItem[];
}

export interface ChatProposedChange {
  id: string;
  summary: string;
  applied: boolean;
  ignored: boolean;
  patch: {
    platformOverride?: PlatformChoice;
    maxBudget?: number;
    timelineWeeks?: number;
    addMustHaveFeature?: string;
    addProblemTitle?: string;
    addProblemSeverity?: SeverityLevel;
    addRoute?: SitemapRoute;
  };
}

export interface DiscoveryChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  contextTag?: string;
  proposedChange?: ChatProposedChange;
  createdAt: string;
}

export interface PlanVersionSnapshot {
  version: number;
  label: string;
  createdAt: string;
  customization: UserCustomization;
  analysis?: TailoredAnalysis;
  blueprint?: ProjectBlueprint;
}

export interface AiEnhancementIdea {
  id: string;
  title: string;
  category: "PENYELESAIAN_MASALAH" | "UX" | "AUTOMASI" | "PENGEWANGAN" | "PERKEMBANGAN";
  detail: string;
  howItUnitesWithUserIdea: string;
  selected: boolean;
}

export interface ChatPlanNote {
  id: string;
  messageId: string;
  topic: string;
  explanation: string;
  addedAt: string;
}

export interface IdeaDiscovery {
  id: string;
  ideaTitle: string;
  userIdeaNotes?: string;
  userRequestedPages?: string[];
  strictUserIdeaMode?: boolean;
  aiEnhancements?: AiEnhancementIdea[];
  chatPlanNotes?: ChatPlanNote[];
  targetUsersHint?: string;
  market: MarketConfig;
  rate: RateConfig;
  status: "DISCOVERED" | "CUSTOMIZED" | "ANALYZED" | "BLUEPRINTED" | "CONVERTED";
  problems: DiscoveredProblem[];
  costs: CostEstimate;
  platformFit: PlatformFit;
  customization: UserCustomization;
  analysis?: TailoredAnalysis;
  blueprint?: ProjectBlueprint;
  chatHistory: DiscoveryChatMessage[];
  versions: PlanVersionSnapshot[];
  convertedProjectId?: string;
  createdAt: string;
  updatedAt: string;
}
