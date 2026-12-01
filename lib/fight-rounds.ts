type RoundFight = { order: number; isTitleFight?: boolean };

// UFC cards are stored in headliner-first order.
export function pickRoundLimit(fight: RoundFight, fights: readonly RoundFight[]): 3 | 5 {
  return fight.isTitleFight || fight.order === Math.min(...fights.map(item => item.order)) ? 5 : 3;
}
