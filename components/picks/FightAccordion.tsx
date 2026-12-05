// components/picks/FightAccordion.tsx
"use client";
import { pickRoundLimit } from "@/lib/fight-rounds";

import { useRouter } from "next/navigation";
import { useState } from "react";

import FightCard from "./FightCard";
import FinishPicker from "./FinishPicker";
import SubmitPicksButton from "./SubmitPicksButton";
import BackToTop from "./BackToTop";
import type { PickDraft } from "../../types/types";
import type { PicksFight } from "./types";
import styles from "./interactions.module.css";
import CommunityPicks, { type FightCommunityPicks } from "./CommunityPicks";

type Props = {
  eventId: string;
  fights: PicksFight[];
  initialPicks?: Record<string, PickDraft>;
  editableFightIds?: string[];
  isLocked?: boolean;
  view?: "mine" | "others";
  canViewOthers?: boolean;
  communityPicks?: Record<string, FightCommunityPicks>;
};

export default function FightAccordion({
  eventId,
  fights,
  initialPicks = {},
  editableFightIds,
  isLocked = false,
  view = "mine",
  canViewOthers = false,
  communityPicks = {},
}: Props) {
  const router = useRouter();

  const [selectedPicks, setSelectedPicks] =
    useState<Record<string, PickDraft>>(initialPicks);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [hasSubmitted, setHasSubmitted] = useState(false);
  const [feedback, setFeedback] = useState<{ kind: "success" | "error"; message: string } | null>(null);

  const editableFightIdSet = new Set(
    editableFightIds ?? fights.map((fight) => fight.id),
  );

  const availableFights = fights.filter(fight => initialPicks[fight.id] || editableFightIdSet.has(fight.id));
  const totalFights = availableFights.length;
  const pickedCount = availableFights.filter((fight) => selectedPicks[fight.id]).length;
  const allPicksMade = pickedCount === totalFights;
  const locked = isLocked || hasSubmitted;

  function isFightLocked(fightId: string) {
    return locked || view === "others" || !editableFightIdSet.has(fightId);
  }

  function selectFighter(fightId: string, fighterId: string) {
    if (isSubmitting || isFightLocked(fightId)) {
      return;
    }

    setSelectedPicks((current) => {
      const alreadySelected = current[fightId]?.fighterId === fighterId;

      if (alreadySelected) {
        const updated = { ...current };
        delete updated[fightId];
        return updated;
      }

      return {
        ...current,
        [fightId]: {
          fighterId,
        },
      };
    });
  }

  async function submitPicks() {
    if (isSubmitting || locked || !allPicksMade || totalFights === 0 || view === "others") {
      return;
    }

    const choices = Object.entries(selectedPicks)
      .filter(([fightId]) => editableFightIdSet.has(fightId))
      .map(([fightId, pick]) => ({
        fightId,
        pickedFighterId: pick.fighterId,
        pickedMethod: pick.method ?? null,
        pickedRound: pick.round ?? null,
      }));

    setIsSubmitting(true);
    setFeedback(null);

    try {
      const response = await fetch("/api/picks/submit", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          eventId,
          choices,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        setFeedback({ kind: "error", message: data.error || "Failed to submit picks." });
        return;
      }

      setHasSubmitted(true);
      setFeedback({ kind: "success", message: "Picks submitted and locked!" });
      router.refresh();
    } catch (error) {
      console.error(error);
      setFeedback({ kind: "error", message: "Failed to submit picks. Please try again." });
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <>
      <BackToTop />
      <div className="space-y-8 pb-[calc(7rem+env(safe-area-inset-bottom))]">
        {fights.map((fight, index) => (
          <div key={fight.id} className={`${styles.fight} space-y-3`} style={{ animationDelay: `${Math.min(index, 5) * 30}ms` }}>
            <FightCard
              fight={fight}
              selectedFighterId={
                view === "others"
                  ? undefined
                  : selectedPicks[fight.id]?.fighterId
              }
              onSelectFighter={selectFighter}
              isLocked={isSubmitting || isFightLocked(fight.id)}
            >
              {view === "mine" && (
                <FinishPicker
                  selectedSide={selectedPicks[fight.id]?.fighterId === fight.fighterB.id ? "right" : "left"}
                  maxRounds={pickRoundLimit(fight, fights)}
                  pick={selectedPicks[fight.id]}
                  result={fight.result}
                  isLocked={isSubmitting || isFightLocked(fight.id)}
                  onChange={(updatedPick) => {
                    if (isSubmitting || isFightLocked(fight.id)) return;
                    setSelectedPicks((current) => ({
                      ...current,
                      [fight.id]: updatedPick,
                    }));
                  }}
                />
              )}
              {view === "others" && (
                <CommunityPicks
                  fighterAId={fight.fighterA.id}
                  fighterBId={fight.fighterB.id}
                  fighterAName={fight.fighterA.name}
                  fighterBName={fight.fighterB.name}
                  result={fight.result}
                  picks={communityPicks[fight.id]}
                />
              )}
            </FightCard>
          </div>
        ))}
      </div>

      {feedback && <div data-picks-feedback className="fixed bottom-28 left-1/2 z-50 w-[calc(100%-2rem)] max-w-sm -translate-x-1/2">
        <div className={`${styles.feedback} flex items-center gap-3 rounded-2xl border p-4 shadow-lg ${feedback.kind === "error" ? "border-red-200 bg-red-50 text-red-800" : "border-green-200 bg-green-50 text-green-800"}`}>
          <p role={feedback.kind === "error" ? "alert" : "status"} className="flex-1 text-sm font-semibold">{feedback.message}</p>
          <button type="button" aria-label="Dismiss notification" onClick={() => setFeedback(null)} className="pf-action rounded-lg px-2 py-1 text-lg">×</button>
        </div>
      </div>}

      {!(locked && canViewOthers) && (
        <SubmitPicksButton
          pickedCount={pickedCount}
          totalFights={totalFights}
          disabled={!allPicksMade || isSubmitting || locked}
          isSubmitting={isSubmitting}
          isLocked={locked}
          onSubmit={submitPicks}
        />
      )}
    </>
  );
}
