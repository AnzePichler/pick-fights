import { z } from "zod";

const odds = z.number().int().refine((value) => Math.abs(value) >= 100 && Math.abs(value) <= 2147483647);

export const reviewFightSchema = z.object({
  fightId: z.string().min(1),
  providerFightId: z.string().regex(/^\d*$/),
  swap: z.boolean(),
  fighterAOdds: odds.nullable(),
  fighterBOdds: odds.nullable(),
  status: z.enum(["ACTIVE", "CANCELLED"]).default("ACTIVE"),
  cancellationReason: z.string().trim().max(500).default(""),
}).superRefine((fight, context) => {
  if (fight.status === "CANCELLED" && fight.cancellationReason.length < 3) {
    context.addIssue({ code: "custom", path: ["cancellationReason"], message: "Give a cancellation reason or source before excluding a bout." });
  }
});

export const draftReviewSchema = z.object({
  preparationId: z.string().min(1),
  version: z.number().int().nonnegative().default(0),
  lockAt: z.string().datetime({ offset: true }),
  fights: z.array(reviewFightSchema).min(5).max(30),
});

export const savedReviewSchema = z.object({
  version: z.number().int().positive(),
  lockAt: z.string().datetime({ offset: true }),
  fights: z.array(reviewFightSchema).min(5).max(30),
  savedAt: z.string().datetime(),
  savedBy: z.string().min(1),
});

export const approvalSchema = draftReviewSchema.extend({ reviewed: z.literal(true) }).superRefine((input, context) => {
  const active = input.fights.filter((fight) => fight.status === "ACTIVE");
  if (active.length < 5) context.addIssue({ code: "custom", path: ["fights"], message: "At least five active bouts are required for Fantasy." });
  input.fights.forEach((fight, index) => {
    if (fight.status === "ACTIVE" && (fight.fighterAOdds === null || fight.fighterBOdds === null)) {
      context.addIssue({ code: "custom", path: ["fights", index], message: "Every active bout needs both odds." });
    }
  });
});
