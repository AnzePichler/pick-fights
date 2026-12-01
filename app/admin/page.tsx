// app/admin/page.tsx
import { redirect } from "next/navigation";

import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import Navbar from "@/components/Navbar";
import AdminResultsForm from "./AdminResultsForm";
import SyncSettings from "./SyncSettings";
import FighterManagement from "./FighterManagement";
import ManualBoutAddition from "./ManualBoutAddition";
import PreparedEvents from "./PreparedEvents";
import styles from "./admin.module.css";
import { getSyncHealth } from "@/lib/sync-health";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const session = await auth();

  if (!session?.user?.id) {
    redirect("/login");
  }

  if (session.user.role !== "ADMIN") {
    redirect("/picks");
  }

  const managedEvents = await prisma.event.findMany({ where: { slug: { not: "ufc-test" }, OR: [{ isActive: true }, { status: "DRAFT" }, { startsAt: { gte: new Date() } }] }, orderBy: { startsAt: "asc" }, take: 20, select: { id: true, name: true } });

  const event = await prisma.event.findFirst({
    where: {
      isActive: true,
    },
    include: {
      fights: {
        include: {
          fighterA: {
            select: {
              id: true,
              name: true,
              imageUrl: true,
              record: true,
            },
          },
          fighterB: {
            select: {
              id: true,
              name: true,
              imageUrl: true,
              record: true,
            },
          },
          result: {
            select: {
              status: true,
              winnerFighterId: true,
              method: true,
              round: true,
              source: true,
            },
          },
        },
        orderBy: {
          order: "asc",
        },
      },
    },
  });

  if (!event) {
    return (
      <>
        <Navbar />

        <main className={styles.page}>
          <section className={styles.workspace}>
            <header className={styles.header}><div><p className={styles.eyebrow}>PickFights / Administration</p><h1>Event control room</h1></div></header>
            <p className="mt-2 text-neutral-500">
              No active event found. Mark an event as active first.
            </p>
            <section className={styles.section}><PreparedEvents /></section>
            <section className={styles.section}><FighterManagement events={managedEvents} /></section>
          </section>
        </main>
      </>
    );
  }

  const adminEvent = {
    id: event.id,
    name: event.name,
    status: event.status,
    fights: event.fights.map((fight) => ({
      id: fight.id,
      order: fight.order,
      fighterA: fight.fighterA,
      fighterB: fight.fighterB,
      result: fight.result,
    })),
  };

  return (
    <>
      <Navbar />

      <main className={styles.page}>
        <section className={styles.workspace}>
          <header className={styles.header}>
            <div><p className={styles.eyebrow}>PickFights / Administration</p>
              <h1>Event control room</h1>
              <p className={styles.subtitle}>Manage the card, keep results current and prepare what’s next.</p>
            </div>
            <span className={styles.badge}>{event.status.replaceAll("_", " ")}</span>
          </header>
          <div className={styles.overview}>
            <div><span>ACTIVE EVENT</span><strong>{event.name}</strong></div>
            <div><span>FIGHT CARD</span><strong>{event.fights.length} fights</strong></div>
            <div><span>RESULTS RECORDED</span><strong>{event.fights.filter((fight) => fight.result && fight.result.status !== "PENDING").length} / {event.fights.length}</strong></div>
          </div>
          <nav className={styles.navigation} aria-label="Admin sections">
            <a href="#results">Fight results <span>01</span></a>
            {event.slug !== "ufc-test" && <a href="#sync">Result sync <span>02</span></a>}
            <a href="#preparation">Next event <span>03</span></a>
            <a href="#fighters">Fighter management <span>04</span></a>
          </nav>
          <section id="sync" className={styles.section}>
          {event.slug !== "ufc-test" && <SyncSettings initialHealth={getSyncHealth(event)} event={{
            id: event.id, startsAt: event.startsAt.toISOString(), providerEventId: event.providerEventId,
            syncEnabled: event.syncEnabled, lastSyncAt: event.lastSyncAt?.toISOString() ?? null,
            nextSyncAt: event.nextSyncAt?.toISOString() ?? null, lastSyncError: event.lastSyncError,
            fights: event.fights.filter((fight) => fight.status === "ACTIVE").map((fight) => ({
              id: fight.id, fighterA: fight.fighterA.name, fighterB: fight.fighterB.name, manual: fight.result?.source === "MANUAL",
            })),
          }} />}
          </section>
          <section id="results" className={styles.section}>
            <AdminResultsForm key={event.resultVersion} event={adminEvent} />
          </section>
          <section id="preparation" className={styles.section}><div className={styles.sectionLabel}>UP NEXT / EVENT PREPARATION</div><PreparedEvents /></section>
          {event.slug !== "ufc-test" && event.status === "OPEN" && event.lockAt > new Date() && event.startsAt > new Date() && <section className={styles.section}><ManualBoutAddition eventId={event.id} /></section>}
          <section id="fighters" className={styles.section}><div className={styles.sectionLabel}>ROSTER / FIGHTER MANAGEMENT</div><FighterManagement events={managedEvents} /></section>
        </section>
      </main>
    </>
  );
}
