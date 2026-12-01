import { preparationSnapshotSchema } from "../lib/event-card";
import { parseAdminFighterProfile } from "../lib/admin-fighter-profile";
import assert from "node:assert/strict";
import { prisma } from "../lib/prisma";
import { saveAdminFighter } from "../lib/admin-fighters";
import { sandboxUrl, assertLocalContainer } from "./local-sandbox-config.mjs";
import { fighterSaveSchema, type AdminFighterFields } from "../lib/admin-fighter-schema";
import { officialAthleteUrl, parseFighterProfile } from "../lib/fighter-profile";

async function main() {
  assert.equal(process.env.DATABASE_URL, sandboxUrl); assertLocalContainer();
  const prefix = `replacement-fixture-${Date.now()}`;
  const fields: AdminFighterFields = { name: `${prefix} A`, profileUrl: null, nickname: null, record: "3-1-0", age: 27, height: "70", reach: "72", country: "Slovenia", ranking: null, winsByKo: 1, winsBySub: 1, winsByDec: 1, imageUrl: null, countryFlagUrl: null };
  const fighters = await Promise.all(["A", "B"].map((name) => prisma.fighter.create({ data: { ...fields, name: `${prefix} ${name}` } })));
  const user = await prisma.user.create({ data: { email: `${prefix}@fixture.local`, username: prefix, passwordHash: "fixture-only" } });
  const event = await prisma.event.create({ data: { name: prefix, slug: prefix, status: "OPEN", lockAt: new Date(Date.now()+3600000), startsAt: new Date(Date.now()+7200000) } });
  try {
    const fight = await prisma.fight.create({ data: { eventId: event.id, fighterAId: fighters[0].id, fighterBId: fighters[1].id, order: 1, providerFightId: `${Date.now()}`, providerFighterAId: "10", providerFighterBId: "20" } });
    const submission = await prisma.pickSubmission.create({ data: { eventId: event.id, userId: user.id, choices: { create: { fightId: fight.id, pickedFighterId: fighters[0].id } } }, include: { choices: true } });
    const lineup = await prisma.fantasyLineup.create({ data: { eventId: event.id, userId: user.id, choices: { create: { fightId: fight.id, fighterId: fighters[0].id, slot: "CAPTAIN" } } }, include: { choices: true } });
    const input = { eventId: event.id, fightId: fight.id, corner: "A", expectedFighterId: fighters[0].id, expectedUpdatedAt: fighters[0].updatedAt.toISOString(), mode: "replace", reason: "Withdrawal verified in fixture official card", fields: { ...fields, name: `${prefix} Replacement` }, fighterAOdds: 150, fighterBOdds: -180 };
    assert.equal(fighterSaveSchema.safeParse({ ...input, fighterAOdds: 99 }).success, false);
    await assert.rejects(saveAdminFighter({ ...input, fields: { ...fields, name: fighters[1].name } }, "fixture-admin"), /different replacement/);
    await assert.rejects(saveAdminFighter({ ...input, expectedUpdatedAt: "2000-01-01T00:00:00.000Z" }, "fixture-admin"), /changed/);
    const result = await saveAdminFighter(input, "fixture-admin");
    assert.ok(result.newFightId);
    const old = await prisma.fight.findUniqueOrThrow({ where: { id: fight.id }, include: { result: true } });
    assert.equal(old.status, "CANCELLED"); assert.equal(old.result?.source, "MANUAL"); assert.equal(old.result?.status, "CANCELLED");
    assert.deepEqual((await prisma.pickSubmission.findUniqueOrThrow({ where: { id: submission.id }, include: { choices: true } })).choices.map(({fightId,pickedFighterId})=>({fightId,pickedFighterId})), submission.choices.map(({fightId,pickedFighterId})=>({fightId,pickedFighterId})));
    assert.deepEqual((await prisma.fantasyLineup.findUniqueOrThrow({ where: { id: lineup.id }, include: { choices: true } })).choices, lineup.choices);
    const replacement = await prisma.fight.findUniqueOrThrow({ where: { id: result.newFightId! } });
    assert.equal(replacement.fighterBId, fighters[1].id); assert.equal(replacement.fighterAIsUnderdog, true); assert.equal(replacement.providerFightId, null);
    assert.equal((await prisma.event.findUniqueOrThrow({ where: { id: event.id } })).syncEnabled, false);
    await assert.rejects(saveAdminFighter(input, "fixture-admin"), /upcoming active/);
    const fighter = await prisma.fighter.findUniqueOrThrow({ where: { id: result.fighterId } });
    const edit = { ...input, fightId: replacement.id, mode: "edit", expectedFighterId: fighter.id, expectedUpdatedAt: fighter.updatedAt.toISOString(), fields: { ...input.fields, nickname: "Reviewed" } };
    await saveAdminFighter(edit, "fixture-admin");
    assert.equal((await prisma.fighter.findUniqueOrThrow({ where: { id: fighter.id } })).nickname, "Reviewed");
    assert.equal(await prisma.fighterAdminChange.count({ where: { fighterId: fighter.id } }), 2);
    await prisma.event.update({ where: { id: event.id }, data: { startsAt: new Date(Date.now()-1000) } });
    const updated = await prisma.fighter.findUniqueOrThrow({ where: { id: fighter.id } });
    await assert.rejects(saveAdminFighter({ ...edit, mode: "replace", expectedUpdatedAt: updated.updatedAt.toISOString(), fields: { ...fields, name: `${prefix} Too late` } }, "fixture-admin"), /upcoming/);
    await prisma.fightResult.create({ data: { fightId: replacement.id, status: "CANCELLED", source: "UFCALENDAR" } });
    await prisma.event.update({ where: { id: event.id }, data: { status: "COMPLETED", lockAt: new Date(Date.now()-3600000) } });
    const late = await saveAdminFighter({ ...edit, mode: "replace", expectedUpdatedAt: updated.updatedAt.toISOString(), fields: { ...fields, name: `${prefix} Verified late replacement` } }, "fixture-admin");
    assert.ok(late.newFightId);
    const repaired = await prisma.event.findUniqueOrThrow({ where: { id: event.id } });
    assert.equal(repaired.status, "LOCKED"); assert.ok(repaired.lockAt < new Date());
    assert.equal((await prisma.fightResult.findUniqueOrThrow({ where: { fightId: replacement.id } })).source, "MANUAL");
    assert.throws(() => officialAthleteUrl("https://example.com/athlete/a"));
    assert.throws(() => officialAthleteUrl("https://www.ufc.com/athlete/a?redirect=private"));
    assert.throws(() => parseFighterProfile('<h1 class="hero-profile__name">Wrong fighter</h1>', "Expected"));
    console.log("Admin fighter fixtures passed: stale edits, opponent/duplicate replacement, saved Picks/Fantasy retention, cancellation, odds, profile edit, audit and post-start protection.");
  } finally {
    await prisma.event.delete({ where: { id: event.id } }); await prisma.user.delete({ where: { id: user.id } });
    const created = await prisma.fighter.findMany({ where: { name: { startsWith: prefix } }, select: { id: true } });
    await prisma.fighterAdminChange.deleteMany({ where: { fighterId: { in: created.map((entry)=>entry.id) } } });
    await prisma.fighter.deleteMany({ where: { name: { startsWith: prefix } } });
  }
}
async function verifyDraft() {
  const prefix = `draft-replacement-fixture-${Date.now()}`;
  const roster = await Promise.all(Array.from({ length: 10 }, (_, i) => prisma.fighter.create({ data: { name: `${prefix} ${i}` } })));
  const source = await prisma.event.create({ data: { name: prefix + " source", slug: prefix + "-source", status: "COMPLETED", startsAt: new Date(), lockAt: new Date() } });
  const event = await prisma.event.create({ data: { name: prefix, slug: prefix, status: "DRAFT", providerEventId: String(Date.now()), startsAt: new Date(Date.now()+7200000), lockAt: new Date(Date.now()+3600000) } });
  const originalFetch = globalThis.fetch; const originalKey = process.env.UFCALENDAR_API_KEY;
  try {
    const fights = await Promise.all(Array.from({ length: 5 }, (_, i) => prisma.fight.create({ data: { eventId: event.id, order: i+1, fighterAId: roster[i*2].id, fighterBId: roster[i*2+1].id, providerFightId: String(Date.now()+i+10), fighterAOdds: -150, fighterBOdds: 130, fighterBIsUnderdog: true } })));
    const corner = (name: string) => ({ name, imageUrl: null, country: null, countryFlagUrl: null, ranking: null, odds: null });
    const snapshot = preparationSnapshotSchema.parse({ card: { name: prefix, sourceUrl: "https://www.ufc.com/event/fixture", startsAt: event.startsAt.toISOString(), fights: fights.map((fight, i) => ({ order: fight.order, weightClass: null, fighterA: corner(roster[i*2].name), fighterB: corner(roster[i*2+1].name) })) },
      provider: { id: event.providerEventId, title: prefix, org: "ufc", status: "announced", starts_at: event.startsAt.toISOString(), card: fights.map((fight, i) => ({ id: fight.providerFightId, status: "announced", ordering: i+1, is_main: i===0, fighter_a: { id: i*2+1, name: roster[i*2].name }, fighter_b: { id: i*2+2, name: roster[i*2+1].name }, result: null })) }, scrapedAt: new Date().toISOString(), warnings: [] });
    const preparation = await prisma.eventPreparation.create({ data: { sourceEventId: source.id, draftEventId: event.id, state: "REVIEW", snapshot } });
    process.env.UFCALENDAR_API_KEY = "fixture-only";
    globalThis.fetch = async (url) => { assert.ok(String(url).startsWith("https://api.ufcalendar.com/v1/events/")); return Response.json({ data: snapshot.provider }); };
    const fields = { name: prefix + " Replacement", profileUrl: null, nickname: null, record: null, age: null, height: null, reach: null, country: null, ranking: null, winsByKo: null, winsBySub: null, winsByDec: null, imageUrl: null, countryFlagUrl: null };
    const result = await saveAdminFighter({ eventId: event.id, fightId: fights[0].id, corner: "A", expectedFighterId: roster[0].id, expectedUpdatedAt: roster[0].updatedAt.toISOString(), mode: "replace", reason: "Verified draft withdrawal fixture", fields }, "fixture-admin");
    assert.equal(result.newFightId, null);
    assert.equal(await prisma.fight.count({ where: { eventId: event.id } }), 5);
    const updated = await prisma.fight.findUniqueOrThrow({ where: { id: fights[0].id } });
    assert.equal(updated.fighterAId, result.fighterId); assert.equal(updated.providerFightId, null); assert.equal(updated.fighterAOdds, null);
    const saved = preparationSnapshotSchema.parse((await prisma.eventPreparation.findUniqueOrThrow({ where: { id: preparation.id } })).snapshot);
    assert.equal(saved.review?.version, 1); assert.equal(saved.card.fights[0].fighterA.name, fields.name);
    assert.equal(saved.review?.fights.find((fight) => fight.fightId === fights[0].id)?.providerFightId, "");
    assert.equal((await prisma.event.findUniqueOrThrow({ where: { id: event.id } })).status, "DRAFT");
    const profile = parseAdminFighterProfile('<h1 class="hero-profile__name">Fixture Fighter</h1><img class="hero-profile__image" src="/images/portrait.png"><div class="hero-profile__division-body">3-1-0</div>', "Fixture Fighter");
    assert.equal(profile.record, "3-1-0"); assert.equal(profile.imageUrl, "https://www.ufc.com/images/portrait.png");
    console.log("Draft replacement and identity-checked UFC profile/portrait fixtures passed.");
  } finally {
    globalThis.fetch = originalFetch;
    if (originalKey === undefined) delete process.env.UFCALENDAR_API_KEY; else process.env.UFCALENDAR_API_KEY = originalKey;
    await prisma.eventPreparation.deleteMany({ where: { draftEventId: event.id } });
    await prisma.event.delete({ where: { id: event.id } }); await prisma.event.delete({ where: { id: source.id } });
    const ids = (await prisma.fighter.findMany({ where: { name: { startsWith: prefix } } })).map((fighter) => fighter.id);
    await prisma.fighterAdminChange.deleteMany({ where: { fighterId: { in: ids } } });
    await prisma.fighter.deleteMany({ where: { id: { in: ids } } });
  }
}
main().then(verifyDraft).finally(() => prisma.$disconnect());
