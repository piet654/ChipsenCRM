// Dimension weights for the weighted average.
// When a dimension is missing (null), its weight is redistributed
// across the remaining dimensions — missing info is never penalised.
const DIMENSIONS = [
  { key: "motivation_score", label: "Motivation", weight: 0.30 },
  { key: "timeline_score",   label: "Timeline",   weight: 0.25 },
  { key: "financing_score",  label: "Financing",  weight: 0.20 },
  { key: "budget_score",     label: "Budget",     weight: 0.15 },
  { key: "engagement_score", label: "Engagement", weight: 0.10 },
] as const;

type RawScores = Partial<Record<typeof DIMENSIONS[number]["key"], unknown>>;

export function computeWeightedScore(raw: RawScores): { leadScore: number | null; breakdown: string } {
  // Only include dimensions with a real numeric value
  const available = DIMENSIONS.filter(d => {
    const v = raw[d.key];
    return v !== null && v !== undefined && typeof v === "number" && Number.isFinite(v);
  });

  if (available.length === 0) {
    return { leadScore: null, breakdown: "No dimensions available to score." };
  }

  // Normalise weights across available dimensions so they sum to 1.0
  const totalWeight = available.reduce((s, d) => s + d.weight, 0);
  const weightedSum = available.reduce((s, d) => {
    const v = Math.max(0, Math.min(10, Number(raw[d.key])));
    return s + v * (d.weight / totalWeight);
  }, 0);

  const leadScore = Math.round(Math.max(0, Math.min(10, weightedSum)) * 10) / 10;

  const breakdown =
    `Scored on: ${available.map(d => `${d.label} ${raw[d.key]}/10`).join(", ")} ` +
    `(${available.length}/${DIMENSIONS.length} dimensions) → ${leadScore}/10.`;

  return { leadScore, breakdown };
}
