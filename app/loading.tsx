import styles from "./loading.module.css";

export default function Loading() {
  return (
    <div className={styles.shell} aria-busy="true" aria-label="Loading page">
      <p role="status" className="sr-only">Loading Pick Fights…</p>
      <aside className={styles.sidebar} aria-hidden="true">
        <div className={styles.brand}><span className={styles.line} /></div>
        <div className={styles.links}>
          {[0, 1, 2, 3, 4].map((item) => <div className={styles.link} key={item}><span className={styles.icon} /><span className={styles.line} /></div>)}
        </div>
        <div className={styles.account}><div /><div /></div>
      </aside>
      <main className={styles.content} aria-hidden="true">
        <div className={styles.heading}><div className={styles.line} /><div className={styles.line} /></div>
        {[0, 1, 2].map((card) => (
          <div key={card} className={styles.card}>
            <div className={styles.fighters}>
              {[0, 1].map((fighter) => <div className={styles.fighter} key={fighter}><div className={styles.portrait} /><div className={styles.details}><span className={styles.line} /><span className={styles.line} /></div></div>)}
            </div>
            <div className={styles.finish}><span /><span /></div>
          </div>
        ))}
      </main>
    </div>
  );
}
