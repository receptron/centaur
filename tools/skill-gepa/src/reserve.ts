/** Candidates the held-out check must be able to afford: the original, and at least one rewrite to compare with it. */
export const HELD_OUT_CANDIDATES_RESERVED = 2;
/** Held-out cases cost what training cases cost on average, times this margin for the variance between cases. */
export const RESERVE_SAFETY_FACTOR = 2;

/** Spend to keep back for the held-out check, estimated from what scoring the original on training actually cost. */
export function heldOutReserveUsd(spentOnOriginalUsd: number, trainCases: number, heldOutCases: number): number {
  if (trainCases <= 0 || heldOutCases <= 0) return 0;
  const meanCaseUsd = spentOnOriginalUsd / trainCases;
  return meanCaseUsd * heldOutCases * HELD_OUT_CANDIDATES_RESERVED * RESERVE_SAFETY_FACTOR;
}

/** The search stops before a call whose worst case would eat into the held-out reserve. */
export const searchMustStop = (spentUsd: number, perCallUsd: number, reserveUsd: number, capUsd: number): boolean =>
  spentUsd + perCallUsd + reserveUsd > capUsd;
