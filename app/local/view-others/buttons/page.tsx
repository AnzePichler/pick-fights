import { notFound } from "next/navigation";
import ButtonLab from "./ButtonLab";

export const dynamic = "force-dynamic";
export const metadata = {
  title: "Everyone’s picks · Three buttons | PickFights",
  robots: { index: false, follow: false },
};

export default function EveryonePicksButtonLab() {
  if (process.env.NODE_ENV === "production" || process.env.PICKFIGHTS_LOCAL_SANDBOX !== "1") notFound();
  return <ButtonLab />;
}
