"use client";

import { useState, type ReactNode } from "react";
import styles from "./travel-guide.module.css";

const filters = {
  "All places": "M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z",
  Stay: "M2 19V6m0 10h20v3m0-3v-4a3 3 0 0 0-3-3h-8v7M2 9h5a2 2 0 0 1 2 2v2H2",
  "Eat & drink": "M4 3v6a3 3 0 0 0 6 0V3M7 3v18M19 21V3c-4 2-5 7-5 11h5",
  Outdoors: "m1 20 8-15 8 15H1Zm12-8 3-5 7 13h-6m-11-9 3 2 3-2",
  "Arts & events": "M3 5h18v5a2 2 0 0 0 0 4v5H3v-5a2 2 0 0 0 0-4V5Zm12 0v2m0 4v2m0 4v2",
};

type Place = { category: string; card: ReactNode };

export default function GuidePlaces({ places }: { places: Place[] }) {
  const [active, setActive] = useState("All places");
  const visible = places.filter(({ category }) => active === "All places" || active === category);

  return (
    <>
      <div className={styles.toolbar}>
        <h2 id="places-heading">Where to go</h2>
        <div role="group" aria-label="Filter places" className={styles.filters}>
          {Object.entries(filters).map(([label, path]) => (
            <button
              key={label}
              type="button"
              aria-pressed={label === active}
              onClick={() => setActive(label)}
            >
              <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
                <path d={path} />
              </svg>
              {label}
            </button>
          ))}
        </div>
      </div>
      <p role="status" className={styles.status}>{visible.length} places shown</p>
      <div className={styles.grid}>{visible.map(({ card }) => card)}</div>
    </>
  );
}
