"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import styles from "./services-view.module.css";

function readTrack(track: HTMLDivElement) {
  const style = getComputedStyle(track);
  const visible = Number(style.getPropertyValue("--visible-cards"));
  const gap = parseFloat(style.columnGap);
  const insets = parseFloat(style.paddingLeft) + parseFloat(style.paddingRight);
  const step = (track.clientWidth - insets + gap) / visible;
  const total = Math.round((track.scrollWidth - insets + gap) / step);
  const first = Math.round(track.scrollLeft / step);
  const last = Math.min(first + visible, total);

  return { visible, step, total, first, last };
}

export default function ServiceCarousel({ children }: { children: ReactNode }) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [range, setRange] = useState({ first: 0, last: 0, total: 0 });

  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;

    let timer: ReturnType<typeof setTimeout>;
    function update() {
      if (!track || track.clientWidth === 0) return;
      const { first, last, total } = readTrack(track);
      setRange({ first, last, total });
    }
    function scheduleUpdate() {
      clearTimeout(timer);
      timer = setTimeout(update, 120);
    }

    const resize = new ResizeObserver(update);
    resize.observe(track);
    track.addEventListener("scroll", scheduleUpdate, { passive: true });
    update();

    return () => {
      clearTimeout(timer);
      track.removeEventListener("scroll", scheduleUpdate);
      resize.disconnect();
    };
  }, []);

  function move(direction: -1 | 1) {
    const track = trackRef.current;
    if (!track) return;
    const { first, last, total, step, visible } = readTrack(track);
    if (direction === -1 ? first === 0 : last === total) return;

    const page = direction === 1
      ? Math.floor(first / visible) + 1
      : Math.ceil(first / visible) - 1;
    track.scrollTo({ left: page * visible * step });
  }

  return (
    <div className={styles.carousel}>
      <div className={`shell ${styles.carouselControls}`}>
        <p role="status">
          {range.total > 0 &&
            `${range.first + 1}${range.first + 1 === range.last ? "" : `–${range.last}`} of ${range.total} services`}
        </p>
        <div role="group" aria-label="Service slider controls">
          <button
            type="button"
            aria-label="Previous services"
            aria-controls="service-card-slides"
            aria-disabled={range.first === 0}
            onClick={() => move(-1)}
          >
            <span aria-hidden="true">←</span>
          </button>
          <button
            type="button"
            aria-label="Next services"
            aria-controls="service-card-slides"
            aria-disabled={range.last === range.total}
            onClick={() => move(1)}
          >
            <span aria-hidden="true">→</span>
          </button>
        </div>
      </div>
      <div
        className={styles.carouselTrack}
        id="service-card-slides"
        role="group"
        aria-label="Service cards"
        tabIndex={0}
        ref={trackRef}
      >
        {children}
      </div>
    </div>
  );
}
