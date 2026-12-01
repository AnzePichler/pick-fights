import { notFound } from "next/navigation";
import CommunityPicks, { type CommunityPickUser } from "@/components/picks/CommunityPicks";

export const dynamic = "force-dynamic";

export default function CompactPreview() {
  if (process.env.NODE_ENV === "production" || process.env.PICKFIGHTS_LOCAL_SANDBOX !== "1") notFound();
  const users: CommunityPickUser[] = Array.from({ length: 9 }, (_, i) => ({
    id: `demo-${i}`, name: ["Luka", "Ana", "Marko", "Nina", "Tina", "Jan", "Eva", "Miha", "Sara"][i],
    imageUrl: null, isYou: i === 0,
    method: i < 4 ? "KO_TKO" : i < 7 ? "SUBMISSION" : "DECISION",
    round: i < 4 ? 2 : i < 7 ? 1 : null,
  }));
  return <main style={{ maxWidth: 900, margin: "40px auto", padding: 16 }}>
    <p style={{ marginBottom: 12, color: "#737373" }}>Demo · Everyone’s picks</p>
    <div style={{ background: "white", border: "1px solid #e5e7eb", borderRadius: 16, overflow: "hidden" }}>
      <div style={{ display: "flex", justifyContent: "space-between", padding: 22, fontWeight: 800 }}><span>Ciryl Gane</span><span>Josh Hokit</span></div>
      <CommunityPicks fighterAId="demo-a" fighterBId="demo-b" fighterAName="Ciryl Gane" fighterBName="Josh Hokit" picks={{ fighterA: users.filter((_, i) => [0,1,4,5,7,8].includes(i)), fighterB: users.filter((_, i) => [2,3,6].includes(i)) }} />
    </div>
  </main>;
}
