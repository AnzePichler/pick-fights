import { notFound } from "next/navigation";
import Playground from "./Playground";

export const dynamic = "force-dynamic";
export const metadata = {
  title: "View others · Design lab | PickFights",
  robots: { index: false, follow: false },
};

export default function ViewOthersDesignLab() {
  if (process.env.NODE_ENV === "production" || process.env.PICKFIGHTS_LOCAL_SANDBOX !== "1") notFound();
  return <Playground />;
}
