import { load } from "cheerio";
import { normalizedName } from "./ufcalendar";
import type { EventCard } from "./event-card";

export type FighterProfile = Partial<{
  record: string; nickname: string; country: string; lastFight: string;
  age: number; height: string; reach: string;
  winsByKo: number; winsBySub: number; winsByDec: number;
}>;

const clean = (value: string) => value.replace(/\s+/g, " ").trim();
const integer = (value: string) => /^\d+$/.test(value) ? Number(value) : undefined;

export function officialAthleteUrl(value: string) {
  const url = new URL(value, "https://www.ufc.com");
  if (url.protocol !== "https:" || !["www.ufc.com", "ufc.com"].includes(url.hostname) ||
      url.port || url.username || url.password || url.search || url.hash ||
      !/^\/athlete\/[a-z0-9-]+$/.test(url.pathname)) throw new Error("Invalid UFC athlete URL.");
  return url.toString();
}

export function reliableFlagUrl(value: string | null) {
  if (!value) return null;
  try {
    const url = new URL(value);
    const code = ["ufc.com", "www.ufc.com"].includes(url.hostname)
      ? url.pathname.match(/^\/images\/flags\/([a-z]{2})\.png$/i)?.[1] : null;
    return code ? `https://flagcdn.com/w40/${code.toLowerCase()}.png` : value;
  } catch { return null; }
}

export function parseFighterProfile(html: string, expectedName: string): FighterProfile {
  const page = load(html);
  const name = clean(page(".hero-profile__name").first().text());
  if (!name || normalizedName(name) !== normalizedName(expectedName)) {
    throw new Error("UFC athlete identity does not match the event corner.");
  }
  const profile: FighterProfile = {};
  const record = page(".hero-profile__division-body").first().text().match(/\b(\d+)\s*-\s*(\d+)\s*-\s*(\d+)\b/);
  if (record) profile.record = record.slice(1).join("-");
  const nickname = clean(page(".hero-profile__nickname, .c-hero--full__headline-suffix, .c-bio__nickname").first().text()).replace(/^"|"$/g, "");
  if (nickname) profile.nickname = nickname;
  page(".c-bio__field").each((_, element) => {
    const field = page(element);
    const label = clean(field.find(".c-bio__label").text()).toLowerCase();
    const value = clean(field.find(".c-bio__text").text());
    if (label === "age") {
      const age = integer(value);
      if (age !== undefined && age >= 18 && age <= 80) profile.age = age;
    }
    if ((label === "height" || label === "reach") && /^\d+(\.\d+)?$/.test(value) && Number(value) > 0) profile[label] = value;
    if (label === "country" && value) profile.country = value;
  });
  page(".hero-profile__stat").each((_, element) => {
    const stat = page(element);
    const label = clean(stat.find(".hero-profile__stat-text").text()).toLowerCase();
    const value = integer(clean(stat.find(".hero-profile__stat-numb").text()));
    if (value === undefined) return;
    if (label === "wins by knockout") profile.winsByKo = value;
    if (label === "wins by submission") profile.winsBySub = value;
    if (label === "wins by decision") profile.winsByDec = value;
  });
  page(".c-stat-3bar").each((_, element) => {
    const chart = page(element);
    if (clean(chart.find(".c-stat-3bar__title").text()).toLowerCase() !== "win by method") return;
    chart.find(".c-stat-3bar__group").each((_, group) => {
      const label = clean(page(group).find(".c-stat-3bar__label").text()).toUpperCase();
      const value = page(group).find(".c-stat-3bar__value").text().trim().match(/^(\d+)(?:\s*\(|$)/)?.[1];
      const key = ({ "KO/TKO": "winsByKo", SUB: "winsBySub", DEC: "winsByDec" } as const)[label as "KO/TKO" | "SUB" | "DEC"];
      if (key && value !== undefined) profile[key] = Number(value);
    });
  });
  if (record && profile.winsByDec === undefined && profile.winsByKo !== undefined && profile.winsBySub !== undefined) {
    const decisions = Number(record[1]) - profile.winsByKo - profile.winsBySub;
    if (decisions >= 0) profile.winsByDec = decisions;
  }
  if (record && [profile.winsByKo, profile.winsBySub, profile.winsByDec].every((value) => value !== undefined) &&
      profile.winsByKo! + profile.winsBySub! + profile.winsByDec! !== Number(record[1])) {
    delete profile.winsByKo;
    delete profile.winsBySub;
    delete profile.winsByDec;
  }
  return profile;
}

export async function enrichCardProfiles(card: EventCard, budgetMs = 20_000) {
  const corners = card.fights.flatMap((fight) => [fight.fighterA, fight.fighterB]);
  const profiles = new Map<string, FighterProfile>();
  const warnings: string[] = [];
  let next = 0;
  const deadline = Date.now() + Math.min(20_000, Math.max(0, budgetMs));
  await Promise.all(Array.from({ length: Math.min(6, corners.length) }, async () => {
    while (next < corners.length) {
      const corner = corners[next++];
      try {
        if (!corner.profileUrl) throw new Error("No official athlete link.");
        const remaining = deadline - Date.now();
        if (remaining <= 0) throw new Error("Profile import time budget reached.");
        const response = await fetch(officialAthleteUrl(corner.profileUrl), {
          headers: { "User-Agent": "PickFights fighter profile import" }, redirect: "error", cache: "no-store",
          signal: AbortSignal.timeout(Math.min(4000, remaining)),
        });
        if (!response.ok) throw new Error(`UFC returned HTTP ${response.status}.`);
        const html = await response.text();
        if (html.length > 3_000_000) throw new Error("Athlete page too large.");
        const profile = parseFighterProfile(html, corner.name);
        profiles.set(normalizedName(corner.name), profile);
        if (!profile.record || profile.winsByKo === undefined || profile.winsBySub === undefined || profile.winsByDec === undefined) {
          warnings.push(`Incomplete UFC profile: ${corner.name}. Existing data was preserved; review before publishing.`);
        }
      } catch {
        warnings.push(`Profile import failed: ${corner.name}. Existing data was preserved; retry profile enrichment before publishing.`);
      }
    }
  }));
  return { profiles, warnings };
}

export function fighterImportData(corner: EventCard["fights"][number]["fighterA"], profile?: FighterProfile) {
  return {
    ...profile,
    ...(corner.imageUrl ? { imageUrl: corner.imageUrl } : {}),
    ...(corner.country ? { country: corner.country } : {}),
    ...(corner.countryFlagUrl ? { countryFlagUrl: reliableFlagUrl(corner.countryFlagUrl) } : {}),
    ...(corner.ranking !== null ? { ranking: corner.ranking } : {}),
  };
}
