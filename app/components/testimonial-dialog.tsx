"use client";

import { useId, useRef, type ReactNode } from "react";
import styles from "./testimonial-grid.module.css";

export default function TestimonialDialog({
  author,
  children,
}: {
  author: string;
  children: ReactNode;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const title = useId();

  return (
    <>
      <button
        className={styles.readMore}
        type="button"
        aria-label={`Read more from ${author}`}
        onClick={() => dialog.current?.showModal()}
      >
        Read more <span aria-hidden="true">↗</span>
      </button>
      <dialog ref={dialog} className={styles.dialog} aria-labelledby={title}>
        <header className={styles.dialogHeader}>
          <h2 id={title}>Testimonial from {author}</h2>
          <form method="dialog">
            <button type="submit" aria-label="Close testimonial">×</button>
          </form>
        </header>
        <div className={styles.dialogBody} role="region" tabIndex={0} aria-label="Full testimonial">
          {children}
        </div>
      </dialog>
    </>
  );
}
