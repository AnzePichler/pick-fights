import { readFile } from "node:fs/promises";
import path from "node:path";
import { notFound } from "next/navigation";

export const dynamic = "force-dynamic";

export default async function MobilePicksPage() {
  if (process.env.NODE_ENV === "production" || process.env.PICKFIGHTS_LOCAL_SANDBOX !== "1") notFound();
  const html = await readFile(path.join(process.cwd(), "app/local/mobile-picks/design.html"), "utf8");
  return <iframe title="PickFights mobile design — interactive sample" srcDoc={html} sandbox="allow-scripts" style={{ width: "100%", height: "100dvh", border: 0, background: "#f5f6f8" }} />;
}
