import assert from "node:assert/strict";
import { canExcludeBout, createBoutExclusions, reviewedExclusionIds } from "../lib/provider-bout-exclusions";
import { providerEventSchema } from "../lib/ufcalendar";

const provider = providerEventSchema.parse({ id: 2549, title: "Fixture", org: "ufc", starts_at: "2026-11-07T22:00:00Z", status: "completed", card: [
  { id: 1, status: "announced", ordering: 1, is_main: true, fighter_a: { id: 10, name: "A" }, fighter_b: { id: 20, name: "Withdrawn opponent" }, result: null },
  { id: 2, status: "completed", ordering: 1, is_main: true, fighter_a: { id: 10, name: "A" }, fighter_b: { id: 30, name: "Replacement" }, result: { winner_fighter_id: 10, method: "KO", round: 1 } },
] });
const input = [{ providerFightId: "1", reason: "Opponent withdrew; verified against official event card." }];
const reviewed = createBoutExclusions(provider, new Set(["2"]), input, "admin-fixture");
assert.deepEqual([...reviewedExclusionIds(provider, reviewed)], ["1"]);
assert.equal(reviewed[0].adminId, "admin-fixture");
assert.equal(reviewedExclusionIds({ ...provider, id: "999" }, reviewed).size, 0);
assert.equal(reviewedExclusionIds(provider, null).size, 0);
assert.equal(reviewedExclusionIds(provider, [{ providerFightId: "1" }]).size, 0);
const changed = structuredClone(provider);
changed.card[0].fighter_b!.id = "99";
assert.equal(reviewedExclusionIds(changed, reviewed).size, 0);
changed.card[0] = { ...provider.card[0], status: "completed", result: provider.card[1].result };
assert.equal(reviewedExclusionIds(changed, reviewed).size, 0);
assert.equal(canExcludeBout(provider.card[1]), false);
assert.throws(() => createBoutExclusions(provider, new Set(["1"]), input, "admin"));
assert.throws(() => createBoutExclusions(provider, new Set(), [...input, ...input], "admin"));
assert.throws(() => createBoutExclusions(provider, new Set(), [{ ...input[0], providerFightId: "2" }], "admin"));
assert.throws(() => createBoutExclusions(provider, new Set(), [{ ...input[0], providerFightId: "999" }], "admin"));
console.log("Provider cancellation review safeguards passed (fixtures only).");
