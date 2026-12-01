import { notFound } from "next/navigation";
import QuarterLab from "./QuarterLab";
export const dynamic = "force-dynamic";
export default function Page() {
  if (process.env.NODE_ENV === "production" || process.env.PICKFIGHTS_LOCAL_SANDBOX !== "1") notFound();
  return <QuarterLab />;
}
