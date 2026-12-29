"use client";

import { useState } from "react";
import lens from "../../data/scleral-lens.json";
import styles from "./scleral-lens.module.css";

export default function ScleralLens() {
  const [active, setActive] = useState<number | null>(null);

  return (
    <section className={`rich-content ${styles.intro}`} aria-labelledby="lens-title">
      <div className="migrated-columns migrated-columns-centered">
        <div
          className={styles.diagram}
          role="group"
          aria-label="Explore a scleral lens"
          onKeyDown={event => {
            if (event.key === "Escape") setActive(null);
          }}
          onBlur={event => {
            if (!event.currentTarget.contains(event.relatedTarget)) setActive(null);
          }}
          onClick={event => {
            if (event.target === event.currentTarget) setActive(null);
          }}
        >
          <img src="/images/scleral-lens.webp" width="1374" height="1145"
            alt="A transparent bowl-shaped scleral lens viewed at an angle" />
          {lens.facts.map(({ title, text }, index) => (
            <div className={styles.point} key={title}>
              <button
                type="button"
                aria-label={title}
                aria-expanded={active === index}
                aria-controls={`lens-fact-${index}`}
                onFocus={() => {
                  if (active !== index) setActive(null);
                }}
                onClick={event => {
                  event.currentTarget.focus({ preventScroll: true });
                  setActive(active === index ? null : index);
                }}
              />
              <div id={`lens-fact-${index}`} className={styles.fact} hidden={active !== index}>
                <strong>{title}</strong>
                {text}
              </div>
            </div>
          ))}
          <span className={styles.hint}>{lens.hint}</span>
        </div>
        <div className="migrated-group">
          <h2 id="lens-title">{lens.title}</h2>
          <p>{lens.description}</p>
          <a className="migrated-cta" href={lens.href} target="_blank" rel="noopener noreferrer">
            {lens.label}<i />
          </a>
        </div>
      </div>
    </section>
  );
}
