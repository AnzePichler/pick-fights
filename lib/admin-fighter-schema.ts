import { z } from "zod";
const text = (max = 160) => z.string().trim().min(1).max(max).nullable();
const image = z.string().url().max(2000).refine((value) => new URL(value).protocol === "https:", "Use an HTTPS image URL.").nullable();
export const fighterFields = z.object({
  name: z.string().trim().min(2).max(160), nickname: text(), record: z.string().regex(/^\d{1,3}-\d{1,3}-\d{1,3}$/).nullable(),
  age: z.number().int().min(18).max(80).nullable(), height: text(40), reach: text(40), country: text(100),
  ranking: z.number().int().min(1).max(100).nullable(), imageUrl: image, countryFlagUrl: image,
  profileUrl: z.string().max(2000).nullable(),
  winsByKo: z.number().int().min(0).max(300).nullable(), winsBySub: z.number().int().min(0).max(300).nullable(), winsByDec: z.number().int().min(0).max(300).nullable(),
}).superRefine((data, context) => {
  if (data.record && data.winsByKo !== null && data.winsBySub !== null && data.winsByDec !== null &&
      Number(data.record.split("-")[0]) !== data.winsByKo + data.winsBySub + data.winsByDec) {
    context.addIssue({ code: "custom", message: "Win-method totals must match the record's wins." });
  }
});
export const fighterSaveSchema = z.object({
  eventId: z.string().min(1), fightId: z.string().min(1), corner: z.enum(["A", "B"]),
  expectedFighterId: z.string().min(1), expectedUpdatedAt: z.string().datetime(),
  mode: z.enum(["edit", "replace"]), reason: z.string().trim().min(5).max(500),
  fighterAOdds: z.number().int().refine((value) => Math.abs(value) >= 100 && Math.abs(value) <= 2147483647).nullable().default(null),
  fighterBOdds: z.number().int().refine((value) => Math.abs(value) >= 100 && Math.abs(value) <= 2147483647).nullable().default(null),
  fields: fighterFields,
});
export type AdminFighterFields = z.infer<typeof fighterFields>;
