import { load } from "cheerio";
import { z } from "zod";
import { normalizedName, providerEventSchema, type ProviderEvent } from "./ufcalendar";
import { savedReviewSchema } from "./preparation-review-schema";
import { providerAdditionSchema } from "./provider-additions";
import { officialAthleteUrl, reliableFlagUrl } from "./fighter-profile";

const odds = z.number().int().refine((value) => Math.abs(value) >= 100 && Math.abs(value) <= 2147483647).nullable();
const fighterSchema = z.object({
  name: z.string().min(2).max(160), imageUrl: z.string().url().nullable(),
  country: z.string().max(100).nullable(), countryFlagUrl: z.string().url().nullable(),
  ranking: z.number().int().positive().nullable(), odds,
  profileUrl: z.string().url().nullable().optional(),
});
export const eventCardSchema = z.object({
  name: z.string().min(1).max(200), sourceUrl: z.string().url(),
  startsAt: z.string().datetime(), fights: z.array(z.object({
    order: z.number().int().positive(), isTitleFight: z.boolean().default(false), weightClass: z.string().nullable(),
    fighterA: fighterSchema, fighterB: fighterSchema,
  })).min(5).max(30),
});
export const preparationSnapshotSchema = z.object({
  card: eventCardSchema, provider: providerEventSchema,
  scrapedAt: z.string().datetime(), warnings: z.array(z.string()),
  review: savedReviewSchema.optional(),
  providerAdditions: z.array(providerAdditionSchema).max(30).optional(),
});
export type EventCard = z.infer<typeof eventCardSchema>;

export function officialEventUrl(value: string) {
  const url = new URL(value, "https://www.ufc.com");
  if (url.protocol !== "https:" || !["www.ufc.com", "ufc.com"].includes(url.hostname) ||
      url.port || url.username || url.password || !/^\/event\/[a-z0-9-]+$/.test(url.pathname) || url.search || url.hash) {
    throw new Error("Use a canonical https://www.ufc.com/event/... URL.");
  }
  return url.toString();
}

function officialImage(value: string | undefined) {
  if (!value) return null;
  const url = new URL(value, "https://www.ufc.com");
  return url.protocol === "https:" && ["www.ufc.com", "ufc.com"].includes(url.hostname) ? url.toString() : null;
}

export function parseEventCard(html: string, sourceUrl: string): EventCard {
  const page = load(html);
  const timestamps = page(".c-event-fight-card-broadcaster__time[data-timestamp]").toArray()
    .map((element) => Number(page(element).attr("data-timestamp")))
    .filter((value) => Number.isSafeInteger(value) && value > 0);
  if (!timestamps.length) throw new Error("UFC did not publish a verified first-prelim time.");
  const fights = page(".c-listing-fight").toArray().filter((element) =>
    !["cancelled", "canceled"].includes(page(element).attr("data-status")?.toLowerCase() ?? ""),
  ).map((element, index) => {
    const bout = page(element);
    const amounts = bout.find(".c-listing-fight__odds-amount").toArray();
    const ranks = bout.find(".c-listing-fight__class--desktop .js-listing-fight__corner-rank").toArray();
    const corners = (["red", "blue"] as const).map((side, cornerIndex) => {
      const name = bout.find(`.c-listing-fight__corner-name--${side}`).text().replace(/\s+/g, " ").trim();
      if (!name || /^(tba|tbd|unknown)$/i.test(name)) throw new Error("The UFC card includes an unannounced fighter.");
      const amount = page(amounts[cornerIndex]).text().trim();
      const rank = page(ranks[cornerIndex]).text().trim();
      const athleteLink = bout.find(`.c-listing-fight__corner-name--${side} a[href*='/athlete/']`).attr("href");
      return {
        name,
        profileUrl: athleteLink ? officialAthleteUrl(athleteLink) : null,
        imageUrl: officialImage(bout.find(`.c-listing-fight__corner-image--${side} img`).attr("src")),
        country: bout.find(`.c-listing-fight__country--${side} .c-listing-fight__country-text`).text().trim() || null,
        countryFlagUrl: reliableFlagUrl(officialImage(bout.find(`.c-listing-fight__country--${side} img`).attr("src"))),
        ranking: /^#\d+$/.test(rank) ? Number(rank.slice(1)) : null,
        odds: /^[+-]?\d+$/.test(amount) ? Number(amount) : null,
      };
    });
    return { order: index + 1, isTitleFight: /title\s+bout|championship/i.test(bout.find(".c-listing-fight__class-text, .c-listing-fight__fight-details").text()), weightClass: bout.find(".c-listing-fight__class-text").first().text().trim() || null,
      fighterA: corners[0], fighterB: corners[1] };
  });
  const names = fights.flatMap((fight) => [fight.fighterA.name, fight.fighterB.name]).map(normalizedName);
  if (new Set(names).size !== names.length) throw new Error("The UFC card contains duplicate fighters.");
  return eventCardSchema.parse({
    name: page("title").text().split(" | ")[0].trim(), sourceUrl: officialEventUrl(sourceUrl),
    startsAt: new Date(Math.min(...timestamps) * 1000).toISOString(), fights,
  });
}

export function findOfficialEventUrl(html: string, provider: { title: string; starts_at: string }) {
  const numbered = provider.title.match(/\bUFC\s+(\d+)\b/i)?.[1];
  const parts = new Intl.DateTimeFormat("en-US", { timeZone: "America/New_York", month: "long", day: "2-digit", year: "numeric" })
    .formatToParts(new Date(provider.starts_at));
  const part = (type: string) => parts.find((entry) => entry.type === type)!.value.toLowerCase();
  const slug = numbered ? `ufc-${numbered}` : `ufc-fight-night-${part("month")}-${part("day")}-${part("year")}`;
  const page = load(html);
  const urls = page('a[href*="/event/"]').toArray().map((element) => {
    try { return officialEventUrl(page(element).attr("href") ?? ""); } catch { return null; }
  });
  const matches = [...new Set(urls)].filter((url) => url && new URL(url).pathname === `/event/${slug}`);
  if (matches.length !== 1) throw new Error("Could not uniquely locate the next UFC event page. Review the official URL.");
  return matches[0]!;
}

export function suggestFightMapping(fighterA: string, fighterB: string, provider: ProviderEvent) {
  const matches = provider.card.filter((fight) => fight.status !== "cancelled" && fight.fighter_a && fight.fighter_b &&
    [normalizedName(fight.fighter_a.name), normalizedName(fight.fighter_b.name)].sort().join(":") ===
    [normalizedName(fighterA), normalizedName(fighterB)].sort().join(":"));
  return matches.length === 1 ? { providerFightId: matches[0].id,
    swap: normalizedName(matches[0].fighter_a!.name) !== normalizedName(fighterA) } : null;
}

export function cardWarnings(card: EventCard, provider: ProviderEvent) {
  const warnings: string[] = [];
  if (Math.abs(new Date(card.startsAt).getTime() - new Date(provider.starts_at).getTime()) > 24 * 3600_000) {
    throw new Error("UFC and UFCalendar event dates differ by more than a day.");
  }
  for (const fight of card.fights) {
    if (fight.fighterA.odds === null || fight.fighterB.odds === null) warnings.push(`Missing odds: ${fight.fighterA.name} / ${fight.fighterB.name}.`);
    if (!suggestFightMapping(fight.fighterA.name, fight.fighterB.name, provider)) warnings.push(`Confirm mapping: ${fight.fighterA.name} / ${fight.fighterB.name}.`);
  }
  const mapped = new Set(card.fights.map((fight) => suggestFightMapping(fight.fighterA.name, fight.fighterB.name, provider)?.providerFightId));
  if (provider.card.some((fight) => fight.status !== "cancelled" && !mapped.has(fight.id))) warnings.push("Provider has additional or unmatched fights. Resolve card differences before approval.");
  return warnings;
}

export async function fetchOfficialHtml(url: string) {
  const allowed = url === "https://www.ufc.com/events" ? url : officialEventUrl(url);
  const response = await fetch(allowed, { headers: { "User-Agent": "PickFights event preparation" },
    redirect: "error", cache: "no-store", signal: AbortSignal.timeout(7000) });
  if (!response.ok) throw new Error(`UFC returned HTTP ${response.status}.`);
  const text = await response.text();
  if (text.length > 3_000_000) throw new Error("UFC page exceeds the import size limit.");
  return text;
}
