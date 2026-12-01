import { notFound } from "next/navigation";
import Preview from "./Preview";
export const dynamic = "force-dynamic";
export default function Page() {
  if (process.env.NODE_ENV === "production" || process.env.PICKFIGHTS_LOCAL_SANDBOX !== "1") notFound();
  return <Preview />;
}
