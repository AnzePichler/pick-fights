import "dotenv/config";
import { prisma } from "../lib/prisma";
import { fetchOfficialHtml, officialEventUrl, parseEventCard } from "../lib/event-card";
import { enrichCardProfiles, fighterImportData } from "../lib/fighter-profile";
import { normalizedName } from "../lib/ufcalendar";

async function main() {
  const args = process.argv.slice(2);
  if (args.some((value) => value !== "--apply" && !value.startsWith("--event=") && !value.startsWith("--database-host="))) {
    throw new Error("Use --event=slug [--apply --database-host=expected-host].");
  }
  const slug = args.find((value) => value.startsWith("--event="))?.slice(8);
  if (!slug || slug === "ufc-test") throw new Error("Specify a real event slug; test events are excluded.");
  const apply = args.includes("--apply");
  const host = new URL(process.env.DATABASE_URL!).hostname;
  if (apply && args.find((value) => value.startsWith("--database-host="))?.slice(16) !== host) {
    throw new Error("Apply requires --database-host matching the configured database. Back up production first.");
  }
  const event = await prisma.event.findUniqueOrThrow({ where: { slug }, include: {
    fights: { include: { fighterA: true, fighterB: true } },
  } });
  const card = parseEventCard(await fetchOfficialHtml(officialEventUrl(`https://www.ufc.com/event/${slug}`)),
    `https://www.ufc.com/event/${slug}`);
  const { profiles, warnings } = await enrichCardProfiles(card);
  const stored = [...new Map(event.fights.flatMap((fight) => [fight.fighterA, fight.fighterB]).map((fighter) => [fighter.id, fighter])).values()];
  const changes: { fighter: typeof stored[number]; data: ReturnType<typeof fighterImportData>; changed: string[] }[] = [];
  for (const corner of card.fights.flatMap((fight) => [fight.fighterA, fight.fighterB])) {
    const matches = stored.filter((fighter) => normalizedName(fighter.name) === normalizedName(corner.name));
    if (matches.length !== 1) throw new Error(`Cannot safely match ${corner.name} to one stored event fighter.`);
    const fighter = matches[0];
    const data = fighterImportData(corner, profiles.get(normalizedName(corner.name)));
    const changed = Object.keys(data).filter((key) => fighter[key as keyof typeof data] !== data[key as keyof typeof data]);
    if (changed.length) changes.push({ fighter, data, changed });
  }
  console.log(`${apply ? "Apply" : "Dry run"}: ${changes.length} fighter profiles on ${host}; no fights, odds, entries or scores change.`);
  for (const change of changes) console.log(`${change.fighter.name}: ${change.changed.join(", ")}`);
  for (const warning of warnings) console.warn(warning);
  if (!apply) return;
  await prisma.$transaction(async (transaction) => {
    for (const { fighter, data } of changes) {
      const updated = await transaction.fighter.updateMany({
        where: { id: fighter.id, updatedAt: fighter.updatedAt }, data,
      });
      if (updated.count !== 1) throw new Error("A fighter changed during enrichment; all changes rolled back. Retry after review.");
    }
  });
}

main().catch((error) => { console.error(error.message); process.exitCode = 1; }).finally(() => prisma.$disconnect());
