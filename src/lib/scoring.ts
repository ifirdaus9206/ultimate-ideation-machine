import type { IdeaEvaluation, Recommendation } from "@/types/uim";

export const SCORE_WEIGHTS = {
  problemStrength: 20,
  demandEvidence: 20,
  willingnessToPay: 20,
  competitionGap: 15,
  buildFeasibility: 15,
  retentionPotential: 10,
} as const;

export const CRITERIA_LABELS: Record<keyof typeof SCORE_WEIGHTS, string> = {
  problemStrength: "Kekuatan masalah pelanggan",
  demandEvidence: "Bukti permintaan",
  willingnessToPay: "Kesanggupan membayar",
  competitionGap: "Tahap persaingan & ruang pembezaan",
  buildFeasibility: "Kebolehlaksanaan pembangunan",
  retentionPotential: "Potensi pengekalan pelanggan",
};

export function clampScore(value: number, max: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(max, Math.round(value)));
}

export function getRecommendation(totalScore: number): Recommendation {
  if (totalScore >= 80) return "STRONG_GO";
  if (totalScore >= 65) return "CONDITIONAL_GO";
  if (totalScore >= 50) return "ITERATE";
  return "KILL";
}

export function recalculateEvaluation(
  ev: Omit<IdeaEvaluation, "totalScore" | "recommendation">
): IdeaEvaluation {
  const problemStrength = {
    ...ev.problemStrength,
    max: SCORE_WEIGHTS.problemStrength,
    score: clampScore(ev.problemStrength.score, SCORE_WEIGHTS.problemStrength),
  };
  const demandEvidence = {
    ...ev.demandEvidence,
    max: SCORE_WEIGHTS.demandEvidence,
    score: clampScore(ev.demandEvidence.score, SCORE_WEIGHTS.demandEvidence),
  };
  const willingnessToPay = {
    ...ev.willingnessToPay,
    max: SCORE_WEIGHTS.willingnessToPay,
    score: clampScore(ev.willingnessToPay.score, SCORE_WEIGHTS.willingnessToPay),
  };
  const competitionGap = {
    ...ev.competitionGap,
    max: SCORE_WEIGHTS.competitionGap,
    score: clampScore(ev.competitionGap.score, SCORE_WEIGHTS.competitionGap),
  };
  const buildFeasibility = {
    ...ev.buildFeasibility,
    max: SCORE_WEIGHTS.buildFeasibility,
    score: clampScore(ev.buildFeasibility.score, SCORE_WEIGHTS.buildFeasibility),
  };
  const retentionPotential = {
    ...ev.retentionPotential,
    max: SCORE_WEIGHTS.retentionPotential,
    score: clampScore(ev.retentionPotential.score, SCORE_WEIGHTS.retentionPotential),
  };

  const totalScore =
    problemStrength.score +
    demandEvidence.score +
    willingnessToPay.score +
    competitionGap.score +
    buildFeasibility.score +
    retentionPotential.score;

  return {
    ...ev,
    problemStrength,
    demandEvidence,
    willingnessToPay,
    competitionGap,
    buildFeasibility,
    retentionPotential,
    totalScore,
    recommendation: getRecommendation(totalScore),
  };
}
