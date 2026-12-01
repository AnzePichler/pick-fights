import { notFound } from "next/navigation";
import OddsLab from "./OddsLab";
export const dynamic = "force-dynamic";
export default function Page() {
  if (process.env.NODE_ENV === "production" || process.env.PICKFIGHTS_LOCAL_SANDBOX !== "1") notFound();
  return <OddsLab />;
}
