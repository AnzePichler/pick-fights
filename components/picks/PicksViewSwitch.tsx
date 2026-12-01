import Link from "next/link";
import styles from "./picks-view-switch.module.css";

export default function PicksViewSwitch({ view, basePath = "/picks" }: { view: "mine" | "others"; basePath?: string }) {
  return <div data-picks-view-switch className={styles.dock}>
    <nav className={styles.switch} aria-label="Picks view">
      <Link href={basePath} scroll={false} prefetch={false} aria-current={view === "mine" ? "page" : undefined} className={styles.option}>
        Mine
      </Link>
      <Link href={`${basePath}?view=others`} scroll={false} prefetch={false} aria-current={view === "others" ? "page" : undefined} className={styles.option}>

        Others
      </Link>
    </nav>
  </div>;
}
