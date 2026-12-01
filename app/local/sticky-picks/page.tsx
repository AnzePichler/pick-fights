import { notFound } from "next/navigation";
import Navbar from "@/components/Navbar";
import PicksViewSwitch from "@/components/picks/PicksViewSwitch";

export const dynamic = "force-dynamic";
export const metadata = { title: "Sticky Picks · Local demo", robots: { index: false, follow: false } };

const fights = [
  ["Cortes Acosta", "Walker", "KO / TKO · R2"],
  ["Demo fighter A", "Demo fighter B", "Decision"],
  ["Demo fighter C", "Demo fighter D", "Submission · R3"],
  ["Demo fighter E", "Demo fighter F", "KO / TKO · R1"],
  ["Demo fighter G", "Demo fighter H", "Decision"],
  ["Demo fighter I", "Demo fighter J", "Submission · R2"],
];

export default async function Page({ searchParams }: { searchParams: Promise<{ view?: string }> }) {
  if (process.env.NODE_ENV === "production" || process.env.PICKFIGHTS_LOCAL_SANDBOX !== "1") notFound();
  const view = (await searchParams).view === "others" ? "others" : "mine";
  return <>
    <Navbar />
    <main className="min-h-screen bg-zinc-100 px-6 pb-28 text-neutral-900">
      <PicksViewSwitch view={view} basePath="/local/sticky-picks" />
      <div className="mx-auto max-w-4xl">
        <p className="mb-3 text-xs font-bold uppercase tracking-widest text-blue-500">Local demo · synthetic picks</p>
        <h1 className="text-3xl font-black">{view === "mine" ? "My picks" : "Everyone’s picks"}</h1>
        <p className="mb-8 mt-2 text-sm text-neutral-500">Demo Fight Night · Scroll to check the pinned view switch.</p>
        <div className="grid gap-6">{fights.map(([a, b, finish], index) => <section key={a} className="rounded-2xl border border-neutral-200 bg-white p-6">
          <p className="mb-5 text-xs font-semibold uppercase tracking-widest text-neutral-400">Bout {index + 1} · Demo</p>
          <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-4">
            <h2 className="text-xl font-bold">{a}</h2><span className="text-xs text-neutral-400">VS</span><h2 className="text-right text-xl font-bold">{b}</h2>
          </div>
          {view === "mine" ? <div className="mt-6 rounded-xl border border-blue-200 bg-blue-50 p-4 text-sm text-blue-600"><strong>Your demo pick: {a}</strong><p className="mt-2">{finish}</p></div> : <div className="mt-6 grid grid-cols-2 gap-3 text-sm">
            <div className="rounded-xl bg-blue-50 p-4 text-blue-600"><strong>67% · {a}</strong><p className="mt-3">Alex · {finish}</p><p className="mt-2">Sam · Decision</p></div>
            <div className="rounded-xl bg-rose-50 p-4 text-rose-600"><strong>33% · {b}</strong><p className="mt-3">Jordan · KO / TKO · R1</p></div>
          </div>}
        </section>)}</div>
      </div>
    </main>
  </>;
}
