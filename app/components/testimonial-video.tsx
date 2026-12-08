"use client";

import { useId, useRef } from "react";
import styles from "./testimonial-grid.module.css";

export default function TestimonialVideo({
  title,
  slug,
  hdr,
}: {
  title: string;
  slug: string;
  hdr?: boolean;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const titleId = useId();
  const media = `/media/testimonials/${slug}`;

  function play() {
    dialog.current?.showModal();
    void video.current?.play().catch(() => {
      // The native play button remains available if autoplay is blocked.
    });
  }

  return (
    <div>
      <button className={styles.videoCard} type="button" onClick={play} aria-label={`Play video testimonial: ${title}`}>
        <span className={styles.videoThumbnail}>
          <img src={`${media}.webp`} alt="" loading="lazy" decoding="async" />
          <span className={styles.videoPlay} aria-hidden="true" />
        </span>
        <span className={styles.videoTitle}>{title}</span>
      </button>
      <dialog
        className={`${styles.dialog} ${styles.videoDialog}`}
        ref={dialog}
        aria-labelledby={titleId}
        onClose={() => video.current?.pause()}
      >
        <header className={styles.dialogHeader}>
          <h2 id={titleId}>{title}</h2>
          <form method="dialog">
            <button type="submit" aria-label="Close video">×</button>
          </form>
        </header>
        <div className={styles.videoStage}>
          <video ref={video} controls playsInline preload="none" poster={`${media}.webp`} aria-label={title}>
            {hdr && (
              <source
                src={`${media}-hdr.mp4`}
                media="(dynamic-range: high)"
                type='video/mp4; codecs="hvc1.2.4.H120.90, mp4a.40.2"'
              />
            )}
            <source src={`${media}.mp4`} type="video/mp4" />
          </video>
        </div>
      </dialog>
    </div>
  );
}
