import assert from "node:assert/strict";
import { prisma } from "../lib/prisma";
import { syncEvent } from "../lib/result-sync";
import { createBoutExclusions } from "../lib/provider-bout-exclusions";
import { providerEventSchema } from "../lib/ufcalendar";
import { assertLocalContainer, sandboxUrl } from "./local-sandbox-config.mjs";

async function main() {
  assert.equal(process.env.DATABASE_URL, sandboxUrl); assertLocalContainer();
  const prefix = `sync-cancellation-fixture-${Date.now()}`;
  const fighters = await Promise.all(["A", "B"].map((name) => prisma.fighter.create({ data: { name: `${prefix} ${name}` } })));
  const event = await prisma.event.create({ data: { name: prefix, slug: prefix, status: "LOCKED", startsAt: new Date(Date.now()-3600000), lockAt: new Date(Date.now()-3600000), providerEventId: String(Date.now()), syncEnabled: true, nextSyncAt: new Date() } });
  const originalFetch = globalThis.fetch; const originalKey = process.env.UFCALENDAR_API_KEY;
  try {
    const fight = await prisma.fight.create({ data: { eventId: event.id, order: 1, fighterAId: fighters[0].id, fighterBId: fighters[1].id, providerFightId: String(Date.now()+1), providerFighterAId: "10", providerFighterBId: "20" } });
    const provider = providerEventSchema.parse({ id: event.providerEventId, title: prefix, org: "ufc", starts_at: event.startsAt.toISOString(), status: "completed", card: [
      { id: fight.providerFightId, status: "completed", ordering: 1, is_main: true, fighter_a: { id: 10, name: "A" }, fighter_b: { id: 20, name: "B" }, result: { winner_fighter_id: 10, method: "KO", round: 1 } },
      { id: "999", status: "announced", ordering: 1, is_main: true, fighter_a: { id: 10, name: "A" }, fighter_b: { id: 30, name: "Withdrawn" }, result: null },
    ] });
    let calls = 0; process.env.UFCALENDAR_API_KEY = "fixture-only";
    globalThis.fetch = async (url) => { assert.ok(String(url).startsWith("https://api.ufcalendar.com/v1/events/")); calls++; return Response.json({ data: provider }); };
    assert.equal((await syncEvent(event.id, true)).state, "needs-review");
    const exclusions = createBoutExclusions(provider, new Set([fight.providerFightId!]), [{ providerFightId: "999", reason: "Verified withdrawn bout, fixture official card" }], "fixture-admin");
    await prisma.event.update({ where: { id: event.id }, data: { providerBoutExclusions: exclusions } });
    assert.equal((await syncEvent(event.id, true)).state, "synced");
    const settled = await prisma.event.findUniqueOrThrow({ where: { id: event.id } });
    assert.equal(settled.status, "COMPLETED"); assert.equal(settled.lastSyncError, null); assert.ok(settled.syncFinishedAt);
    const changes = await prisma.fightResultChange.count({ where: { fightId: fight.id } });
    assert.equal((await syncEvent(event.id, true)).state, "synced");
    assert.equal((await syncEvent(event.id, true)).state, "skipped"); assert.equal(calls, 3);
    assert.equal(await prisma.fightResultChange.count({ where: { fightId: fight.id } }), changes);
    provider.card[1].fighter_b!.id = "40";
    await prisma.event.update({ where: { id: event.id }, data: { syncEnabled: true } });
    assert.equal((await syncEvent(event.id, true)).state, "needs-review");
    provider.card[1].fighter_b!.id = "30";
    await prisma.fightResult.update({ where: { fightId: fight.id }, data: { status: "PENDING", source: "MANUAL", winnerFighterId: null, method: null, round: null } });
    await prisma.event.update({ where: { id: event.id }, data: { status: "LOCKED", syncFinishedAt: null, syncEnabled: true } });
    assert.equal((await syncEvent(event.id, true)).state, "synced");
    assert.equal((await prisma.fightResult.findUniqueOrThrow({ where: { fightId: fight.id } })).status, "PENDING");
    assert.equal((await prisma.event.findUniqueOrThrow({ where: { id: event.id } })).status, "LOCKED");
    console.log("Cancellation sync fixtures passed: unmatched active bout blocked, reviewed cancellation completes, duplicate/reconciliation idempotent, idle skips provider calls, changed identities re-reviewed, manual pending protected.");
  } finally {
    globalThis.fetch = originalFetch; if (originalKey === undefined) delete process.env.UFCALENDAR_API_KEY; else process.env.UFCALENDAR_API_KEY = originalKey;
    await prisma.event.delete({ where: { id: event.id } }); await prisma.fighter.deleteMany({ where: { id: { in: fighters.map((fighter) => fighter.id) } } });
  }
}
main().finally(() => prisma.$disconnect());
