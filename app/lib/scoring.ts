// lib/scoring.ts
export type PickMethod = "KO_TKO" | "SUBMISSION" | "DECISION";
export type FightMethod = "KO_TKO" | "SUBMISSION" | "DECISION";

export type FightResultStatus =
  | "PENDING"
  | "WINNER"
  | "DRAW"
  | "NO_CONTEST"
  | "CANCELLED";

export const BASE_WINNER_POINTS = 50;

export function getRarityMultiplier({
  winnerPickCount,
  totalPickCount,
}: {
  winnerPickCount: number;
  totalPickCount: number;
}) {
  if (totalPickCount <= 0) return 1;
  return winnerPickCount / totalPickCount < 0.35 ? 1.2 : 1;
}

export function getMethodBonus({
  pickedMethod,
  pickedRound,
  resultMethod,
  resultRound,
}: {
  pickedMethod?: PickMethod | null;
  pickedRound?: number | null;
  resultMethod?: FightMethod | null;
  resultRound?: number | null;
}) {
  if (!pickedMethod || !resultMethod) {
    return 0;
  }

  if (pickedMethod !== resultMethod) {
    return 0;
  }

  if (resultMethod === "DECISION") {
    return 15;
  }

  if (resultMethod === "KO_TKO" || resultMethod === "SUBMISSION") {
    if (
      pickedRound != null &&
      resultRound != null &&
      pickedRound === resultRound
    ) {
      return 25;
    }

    return 15;
  }

  return 0;
}

export function calculatePickPoints({
  pickedFighterId,
  pickedMethod,
  pickedRound,
  result,
  rarityMultiplier,
}: {
  pickedFighterId: string;
  pickedMethod?: PickMethod | null;
  pickedRound?: number | null;
  result?: {
    status: FightResultStatus;
    winnerFighterId: string | null;
    method: FightMethod | null;
    round: number | null;
  } | null;
  rarityMultiplier: number;
}) {
  if (!result || result.status !== "WINNER") {
    return 0;
  }

  if (!result.winnerFighterId) {
    return 0;
  }

  if (pickedFighterId !== result.winnerFighterId) {
    return 0;
  }

  const methodBonus = getMethodBonus({
    pickedMethod,
    pickedRound,
    resultMethod: result.method,
    resultRound: result.round,
  });

  // The legacy multiplier field now only marks eligibility for the flat bonus.
  return BASE_WINNER_POINTS + methodBonus + (rarityMultiplier > 1 ? 10 : 0);
}

export function isCorrectWinnerPick({
  pickedFighterId,
  result,
}: {
  pickedFighterId: string;
  result?: {
    status: FightResultStatus;
    winnerFighterId: string | null;
  } | null;
}) {
  return (
    result?.status === "WINNER" && result.winnerFighterId === pickedFighterId
  );
}
