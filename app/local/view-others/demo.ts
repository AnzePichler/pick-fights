export const FIGHTERS = [
  { id: "acosta", name: "Waldo Cortes Acosta", short: "Cortes Acosta", initials: "WCA", image: "https://ufc.com/images/styles/event_fight_card_upper_body_of_standing_athlete/s3/2026-09/CORTES_ACOSTA_WALDO_L_09-12.png?itok=xe7OyefZ" },
  { id: "walker", name: "Johnny Walker", short: "Walker", initials: "JW", image: "https://ufc.com/images/styles/event_fight_card_upper_body_of_standing_athlete/s3/2026-04/WALKER_JOHNNY_R_04-11.png?itok=AvyI1teS" },
] as const;
export type FighterId = typeof FIGHTERS[number]["id"];
export type Method = "KO" | "SUB" | "DEC";
export type DemoPick = { id: string; name: string; fighter: FighterId; method: Method; round: number | null; you: boolean };
export type Scenario = "pending" | "acosta" | "walker" | "draw";

export const CONCEPTS = [
  { id: "corners", name: "The two corners", label: "Dve ekipi", icon: "◧", description: "Ljudje stojijo za svojim borcem. Na prvi pogled vidiš ekipe in njihove napovedi.", interaction: "Klikni osebo za njeno napoved. Vsak žeton že pokaže metodo in rundo." },
  { id: "matrix", name: "Prediction radar", label: "Matrika napovedi", icon: "▦", description: "Kje se srečata metoda in runda? Napovedi prijateljev postanejo interaktivna karta.", interaction: "Preklopi borca in izberi celico. Decision je prikazan ločeno od rund." },
  { id: "timeline", name: "The fight script", label: "Časovnica borbe", icon: "↦", description: "Celotna zgodba borbe na časovnici. Kdo pričakuje konec in kdaj?", interaction: "Klikni rundo ali decision. Zgoraj so napovedi za Acosto, spodaj za Walkerja." },
  { id: "tickets", name: "Everyone’s fight slip", label: "Osebni listki", icon: "▤", description: "Oseba je v ospredju, ne statistika. Vsak prijatelj ima svoj jasno berljiv pick.", interaction: "Filtriraj po metodi ali klikni listek. Primerno tudi za ožji mobilni prikaz." },
  { id: "consensus", name: "The consensus ladder", label: "Skupne napovedi", icon: "≋", description: "Enake napovedi postanejo ena skupina. Najbolj priljubljen scenarij je na vrhu.", interaction: "Odpri skupino za vsa imena. Odstotek vedno pomeni delež prikazanih pickov." },
] as const;
export type ConceptId = typeof CONCEPTS[number]["id"];

export const ORIGINAL_CORNER_VARIANTS = [
  { id: "club", name: "The corner club", label: "Kartice ekip", description: "Dva kluba, veliki deleži in osebne kartice. Najbližje prvotnemu Two corners, z bolj izrazito identiteto ekip." },
  { id: "roster", name: "The team sheet", label: "Kompakten seznam", description: "Pregledna ekipna seznama. Ime, metoda in runda v eni vrstici za hiter pregled večjega števila ljudi." },
  { id: "lanes", name: "Ways to win", label: "Ekipi po metodah", description: "Vsaka ekipa ima svoje KO, SUB in DEC skupine. Takoj vidiš, kako prijatelji pričakujejo zmago svojega borca." },
  { id: "stands", name: "The fan stands", label: "Tribuni navijačev", description: "Dve tribuni z osebnimi značkami. Obrazi in imena so v ospredju, napoved pa ostane vidna pod vsakim imenom." },
  { id: "duel", name: "Across the aisle", label: "Iz oči v oči", description: "Ekipi si stojita nasproti ob osrednji črti. Skupni trak pokaže razmerje, zrcalne vrstice pa posamezne napovedi." },
] as const;
export const HYBRID_VARIANTS = [
  { id: "hybrid-split", name: "Split corners", label: "Dve ekipi pod črto", description: "Odstotki in skupna črta zgoraj. Pod njima dve samostojni ekipi z osebnimi picki, razvrščenimi po metodah." },
  { id: "hybrid-rows", name: "Method face-off", label: "Metodi nasproti", description: "KO proti KO, SUB proti SUB. Skupni naslov metode poveže obe strani, imena in picki ostanejo v barvah svoje ekipe." },
  { id: "hybrid-cards", name: "Finish boards", label: "Tri skupne kartice", description: "Tri kartice za tri načine zmage. V vsaki kartici primerjaš obe ekipi, nad vsemi pa ostane skupno razmerje pickov." },
] as const;
export const FACE_OFF_VARIANTS = [
  { id: "faceoff-classic", name: "Method face-off · Classic", label: "Zračne vrstice", description: "Velik skupni naslov metode, dve pregledni strani in osebni picki v mehko obarvanih karticah." },
  { id: "faceoff-compact", name: "Method face-off · Compact", label: "Metoda na sredini", description: "Metoda stoji na sredinski osi, obe ekipi pa tesno ob njej. Strnjen prikaz z manj praznega prostora." },
  { id: "faceoff-rounds", name: "Method face-off · Rounds", label: "Picki po rundah", description: "Metodi si stojita nasproti, znotraj vsake ekipe pa so imena združena še po napovedani rundi." },
] as const;
export const CORNER_VARIANTS = [...ORIGINAL_CORNER_VARIANTS, ...HYBRID_VARIANTS, ...FACE_OFF_VARIANTS] as const;
export type CornerVariantId = typeof CORNER_VARIANTS[number]["id"];

const NAMES = ["Anže", "Luka", "Maja", "Nika", "Jan", "Tina", "Mark", "Sara", "Žiga", "Eva", "David", "Neža", "Tim", "Lara", "Miha", "Klara", "Filip", "Ana", "Rok", "Teja", "Jure", "Nina", "Blaž", "Tjaša"];
const RECIPES: [FighterId, Method, number | null][] = [
  ["acosta", "KO", 2], ["walker", "KO", 1], ["acosta", "KO", 2], ["walker", "SUB", 3],
  ["acosta", "DEC", null], ["acosta", "KO", 2], ["walker", "DEC", null], ["acosta", "SUB", 3],
  ["acosta", "KO", 1], ["walker", "KO", 2], ["acosta", "KO", 2], ["acosta", "SUB", 2],
  ["walker", "KO", 1], ["acosta", "KO", 4], ["walker", "SUB", 1], ["acosta", "DEC", null],
  ["acosta", "KO", 1], ["walker", "KO", 3], ["acosta", "SUB", 5], ["acosta", "KO", 2],
  ["walker", "KO", 2], ["acosta", "DEC", null], ["walker", "DEC", null], ["acosta", "SUB", 2],
];
export const DEMO_PICKS: DemoPick[] = NAMES.map((name, index) => ({
  id: `demo-${index}`, name, fighter: RECIPES[index][0], method: RECIPES[index][1], round: RECIPES[index][2], you: index === 0,
}));

export function prediction(pick: Pick<DemoPick, "method" | "round">) {
  const method = { KO: "KO/TKO", SUB: "Submission", DEC: "Decision" }[pick.method];
  return `${method}${pick.round ? ` · R${pick.round}` : ""}`;
}

export function pickOutcome(pick: DemoPick, scenario: Scenario) {
  if (scenario === "pending") return "pending";
  if (scenario === "draw") return "void";
  const method = scenario === "acosta" ? "KO" : "DEC";
  const round = scenario === "acosta" ? 2 : null;
  if (pick.fighter !== scenario) return "miss";
  return pick.method === method && (pick.round === null || pick.round === round) ? "exact" : "winner";
}

export function groupPicks(picks: DemoPick[]) {
  const groups = new Map<string, { key: string; fighter: FighterId; method: Method; round: number | null; people: DemoPick[] }>();
  for (const pick of picks) {
    const key = `${pick.fighter}-${pick.method}-${pick.round ?? "none"}`;
    const group = groups.get(key) ?? { key, fighter: pick.fighter, method: pick.method, round: pick.round, people: [] };
    group.people.push(pick);
    groups.set(key, group);
  }
  return [...groups.values()].sort((first, second) => second.people.length - first.people.length || first.key.localeCompare(second.key));
}
