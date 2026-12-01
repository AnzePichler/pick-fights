import assert from "node:assert/strict";
import { parseEventCard, eventCardSchema } from "../lib/event-card";
import { enrichCardProfiles, fighterImportData, officialAthleteUrl, parseFighterProfile, reliableFlagUrl } from "../lib/fighter-profile";

const html = `<h1 class="hero-profile__name">Johnny Walker</h1>
  <p class="hero-profile__division-body">23-10-0 (W-L-D)</p>
  <div class="c-bio__field"><div class="c-bio__label">Age</div><div class="c-bio__text">34</div></div>
  <div class="c-bio__field"><div class="c-bio__label">Height</div><div class="c-bio__text">78.00</div></div>
  <div class="c-bio__field"><div class="c-bio__label">Reach</div><div class="c-bio__text">82.00</div></div>
  <div class="hero-profile__stat"><p class="hero-profile__stat-numb">18</p><p class="hero-profile__stat-text">Wins by Knockout</p></div>
  <div class="hero-profile__stat"><p class="hero-profile__stat-numb">3</p><p class="hero-profile__stat-text">Wins by Submission</p></div>`;

async function main() {
  const profile = parseFighterProfile(html, "Johnny Walker");
  assert.deepEqual(profile, { record: "23-10-0", age: 34, height: "78.00", reach: "82.00", winsByKo: 18, winsBySub: 3, winsByDec: 2 });
  assert.throws(() => parseFighterProfile(html, "Someone Else"), /identity/);
  assert.throws(() => parseFighterProfile("<h1>Access denied</h1>", "Johnny Walker"), /identity/);
  const missing = parseFighterProfile('<h1 class="hero-profile__name">Johnny Walker</h1><p class="hero-profile__division-body">23-10-0</p>', "Johnny Walker");
  assert.equal(missing.winsByDec, undefined);
  const zero = parseFighterProfile(html.replace(">18<", ">0<"), "Johnny Walker");
  assert.equal(zero.winsByKo, 0);
  assert.equal(zero.winsByDec, 20);
  assert.equal(reliableFlagUrl("https://ufc.com/images/flags/DO.PNG"), "https://flagcdn.com/w40/do.png");
  assert.equal(reliableFlagUrl("https://ufc.com/images/flags/BR.PNG"), "https://flagcdn.com/w40/br.png");
  assert.throws(() => officialAthleteUrl("https://evil.example/athlete/test"));
  assert.throws(() => officialAthleteUrl("https://www.ufc.com/athlete/test?redirect=bad"));

  const fights = Array.from({ length: 5 }, (_, index) => `<div class="c-listing-fight">
    <div class="c-listing-fight__class--desktop"><span class="js-listing-fight__corner-rank">#6</span><span class="js-listing-fight__corner-rank"></span></div>
    ${["red", "blue"].map((side) => `<div class="c-listing-fight__corner-name--${side}"><a href="/athlete/fighter-${side}-${index}">Fighter ${side} ${index}</a></div>
    <div class="c-listing-fight__country--${side}"><img src="/images/flags/DO.PNG"><span class="c-listing-fight__country-text">Dominican Republic</span></div>`).join("")}</div>`).join("");
  const card = parseEventCard(`<title>UFC fixture</title><div class="c-event-fight-card-broadcaster__time" data-timestamp="1800000000"></div>${fights}`, "https://www.ufc.com/event/fixture");
  assert.equal(card.fights[0].fighterA.profileUrl, "https://www.ufc.com/athlete/fighter-red-0");
  assert.equal(card.fights[0].fighterA.ranking, 6);
  assert.equal(card.fights[0].fighterB.ranking, null);
  assert.equal(card.fights[0].fighterA.countryFlagUrl, "https://flagcdn.com/w40/do.png");
  const data = fighterImportData({ ...card.fights[0].fighterA, imageUrl: null, country: null, countryFlagUrl: null, ranking: null }, missing);
  assert.deepEqual(data, { record: "23-10-0" });
  assert.equal(eventCardSchema.safeParse({ ...card, fights: card.fights.map((fight) => ({ ...fight,
    fighterA: { ...fight.fighterA, profileUrl: undefined }, fighterB: { ...fight.fighterB, profileUrl: undefined },
  })) }).success, true);
  const originalFetch = globalThis.fetch;
  let calls = 0;
  let active = 0;
  let peak = 0;
  globalThis.fetch = async (url, options) => {
    calls++;
    assert.equal(new URL(String(url)).hostname, "www.ufc.com");
    assert.equal(options?.redirect, "error");
    active++;
    peak = Math.max(peak, active);
    await new Promise((resolve) => setTimeout(resolve, 1));
    active--;
    const corner = card.fights.flatMap((fight) => [fight.fighterA, fight.fighterB]).find((corner) => corner.profileUrl === String(url))!;
    return new Response(html.replace("Johnny Walker", corner.name));
  };
  try {
    const enriched = await enrichCardProfiles(card);
    assert.equal(calls, 10);
    assert.equal(enriched.profiles.size, 10);
    assert.equal(enriched.warnings.length, 0);
    assert.ok(peak <= 6);
    globalThis.fetch = async () => { throw new Error("offline"); };
    const failed = await enrichCardProfiles(card);
    assert.equal(failed.profiles.size, 0);
    assert.equal(failed.warnings.length, 10);
    calls = 0;
    globalThis.fetch = async () => { calls++; throw new Error("unexpected call"); };
    const expired = await enrichCardProfiles(card, 0);
    assert.equal(calls, 0);
    assert.equal(expired.warnings.length, 10);
  } finally { globalThis.fetch = originalFetch; }
  console.log("Fighter profiles: parsing, identity, flags, safe merges, old snapshots, concurrency and failures passed.");
}

main().catch((error) => { console.error(error); process.exitCode = 1; });
