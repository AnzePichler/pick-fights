"use client";
import { useState } from "react";
import FightCard from "@/components/picks/FightCard";
import FinishPicker from "@/components/picks/FinishPicker";
import CommunityPicks from "@/components/picks/CommunityPicks";
import type { PicksFight, PicksFighter } from "@/components/picks/types";
import type { PickDraft } from "@/types/types";
import { FIGHTERS } from "../view-others/demo";
const fighter = (i: number): PicksFighter => ({ id: FIGHTERS[i].id, name: FIGHTERS[i].name, imageUrl: FIGHTERS[i].image, record: i ? "22-9-0" : "15-2-0", country: null, countryFlagUrl: null, ranking: null, age: null, height: null, reach: null, winsByKo: null, winsBySub: null, winsByDec: null });
const fight: PicksFight = { id: "corner-demo", order: 1, weightClass: "Heavyweight", fighterA: fighter(0), fighterB: fighter(1), result: null };
export default function Preview() {
  const [pick, setPick] = useState<PickDraft>({ fighterId: fight.fighterA.id, method: "KO_TKO", round: 2 });
  return <main style={{ maxWidth: 900, margin: "40px auto", padding: 24 }}>
    <h1 className="mb-2 text-3xl font-bold">Corner colours</h1>
    <p className="mb-8 text-neutral-500">Mock picks · A is red, B is blue. Tap either fighter and choose a method and round. Nothing is saved.</p>
    <h2 className="mb-4 text-xl font-bold">Make pick / My picks</h2>
    <FightCard fight={fight} selectedFighterId={pick.fighterId} onSelectFighter={(_, fighterId) => setPick({ ...pick, fighterId })}><FinishPicker pick={pick} isLocked={false} onChange={setPick} /></FightCard>
    <h2 className="mb-4 mt-10 text-xl font-bold">View others</h2>
    <FightCard fight={fight} selectedFighterId={undefined} isLocked onSelectFighter={() => {}}><CommunityPicks fighterAId={fight.fighterA.id} fighterBId={fight.fighterB.id} fighterAName={fight.fighterA.name} fighterBName={fight.fighterB.name} picks={{ fighterA: [{ id: "you", name: "You", imageUrl: null, isYou: true, method: "KO_TKO", round: 2 }, { id: "ana", name: "Ana", imageUrl: null, isYou: false, method: "SUBMISSION", round: 1 }], fighterB: [{ id: "luka", name: "Luka", imageUrl: null, isYou: false, method: "DECISION", round: null }] }} /></FightCard>
  </main>;
}
