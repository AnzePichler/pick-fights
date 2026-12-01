import { prisma } from "@/lib/prisma";
import { preparationSnapshotSchema } from "@/lib/event-card";
import PreparationReview from "./PreparationReview";
import PreparationRetry from "./PreparationRetry";
import ImportNextEvent from "./ImportNextEvent";

export default async function PreparedEvents() {
  const preparations = await prisma.eventPreparation.findMany({
    where: { state: { not: "APPROVED" } }, orderBy: { createdAt: "desc" }, take: 10,
    include: { sourceEvent: { select: { name: true } } },
  });
  const drafts = await prisma.event.findMany({
    where: { id: { in: preparations.flatMap((entry) => entry.draftEventId ? [entry.draftEventId] : []) } },
    include: { fights: { orderBy: { order: "asc" }, include: { fighterA: true, fighterB: true } } },
  });
  return <section className="mb-6 rounded-3xl bg-white p-6 shadow-sm">
    <h2 className="text-xl font-black">Next event · Import queue</h2>
    <p className="mt-2 text-sm text-neutral-600">Automatic preparation: {process.env.EVENT_PREPARATION_ENABLED === "true" ? "enabled" : "disabled"}. Drafts never open until an admin approves them.</p>
    <ImportNextEvent />
    {!preparations.length && <p className="mt-3 text-sm text-neutral-500">The next draft will be prepared after the active event completes.</p>}
    <div className="mt-4 space-y-5">{preparations.map((entry) => {
      const snapshot = preparationSnapshotSchema.safeParse(entry.snapshot);
      const draft = drafts.find((event) => event.id === entry.draftEventId);
      return <article key={entry.id} className="rounded-2xl border border-neutral-200 p-4">
        <p className="font-bold">After {entry.sourceEvent.name} · {entry.state}</p>
        <p className="mt-1 text-xs text-neutral-500">Attempts: {entry.attempts}/3{entry.state === "FAILED" && entry.attempts < 3 ? ` · Retry after ${entry.nextAttemptAt.toISOString()}` : ""}</p>
        {entry.lastError && <p role="alert" className="mt-2 text-sm text-amber-800">{entry.lastError}</p>}
        {snapshot.success && draft && entry.state === "REVIEW" && <PreparationReview
          key={`${entry.id}:${snapshot.data.review?.version ?? 0}`} eventId={draft.id}
          preparationId={entry.id} version={snapshot.data.review?.version ?? 0} savedAt={snapshot.data.review?.savedAt ?? null}
          name={draft.name} startsAt={draft.startsAt.toISOString()} lockAt={draft.lockAt.toISOString()}
          sourceUrl={snapshot.data.card.sourceUrl} warnings={snapshot.data.warnings}
          scrapedAt={snapshot.data.scrapedAt}
          fights={draft.fights.map((fight) => ({ id: fight.id, fighterA: fight.fighterA.name, fighterB: fight.fighterB.name,
            additionReason: snapshot.data.providerAdditions?.find((addition) => addition.fightId === fight.id)?.reason,
            status: fight.status === "CANCELLED" ? "CANCELLED" : "ACTIVE",
            cancellationReason: snapshot.data.review?.fights.find((saved) => saved.fightId === fight.id)?.cancellationReason ?? "",
            fighterAOdds: fight.fighterAOdds, fighterBOdds: fight.fighterBOdds, providerFightId: fight.providerFightId ?? "",
            swap: snapshot.data.provider.card.find((remote) => remote.id === fight.providerFightId)?.fighter_b?.id === fight.providerFighterAId }))}
          providerFights={snapshot.data.provider.card.map((fight) => ({
            id: fight.id, status: fight.status, fighterA: fight.fighter_a?.name ?? "TBA", fighterB: fight.fighter_b?.name ?? "TBA",
          }))} />}
        {["REVIEW", "FAILED"].includes(entry.state) && <PreparationRetry preparationId={entry.id} />}
      </article>;
    })}</div>
  </section>;
}
