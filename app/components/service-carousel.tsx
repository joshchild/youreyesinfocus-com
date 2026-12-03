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
  const first = Math.max(0, Math.min(Math.round(track.scrollLeft / step), total - visible));
  const last = Math.min(first + visible, total);

  return { visible, step, total, first, last };
}

type PageScroll = { distance: number; inset: number };
const clampProgress = (progress: number) => Math.max(0, Math.min(1, progress));

function scrollStart(carousel: HTMLDivElement, inset: number) {
  return window.scrollY + carousel.getBoundingClientRect().top - inset;
}

function movePageToCard(
  carousel: HTMLDivElement,
  track: HTMLDivElement,
  { distance, inset }: PageScroll,
  left: number,
) {
  if (!distance) return false;

  const start = scrollStart(carousel, inset);
  const progress = (window.scrollY - start) / distance;
  if (progress < -0.005 || progress > 1.005) return false;

  const cardProgress = clampProgress(left / (track.scrollWidth - track.clientWidth));
  window.scrollTo({ top: start + cardProgress * distance, behavior: "instant" });
  return true;
}

export default function ServiceCarousel({
  introduction,
  children,
  followingSection,
}: {
  introduction: ReactNode;
  children: ReactNode;
  followingSection: ReactNode;
}) {
  const carouselRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const introRef = useRef<HTMLDivElement>(null);
  const controlsRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const pageScroll = useRef<PageScroll>({ distance: 0, inset: 0 });
  const [range, setRange] = useState({ first: 0, last: 0, total: 0 });
  const [sliderEnabled, setSliderEnabled] = useState(false);

  useEffect(() => {
    const carousel = carouselRef.current;
    const stage = stageRef.current;
    const intro = introRef.current;
    const controls = controlsRef.current;
    const track = trackRef.current;
    if (!carousel || !stage || !intro || !controls || !track) return;

    const stacked = window.matchMedia("(max-width: 760px)");
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const link = pageScroll.current;
    let timer: ReturnType<typeof setTimeout>;
    let frame = 0;
    let lastProgress = -1;
    let linkedLeft = track.scrollLeft;

    const updateRange = () => {
      if (!track.clientWidth) return;
      const { first, last, total } = readTrack(track);
      setRange((previous) =>
        previous.first === first && previous.last === last && previous.total === total
          ? previous
          : { first, last, total },
      );
    };

    const updateFromPage = () => {
      frame = 0;
      if (!link.distance) return;

      const start = scrollStart(carousel, link.inset);
      const progress = clampProgress((window.scrollY - start) / link.distance);
      if (progress === lastProgress) return;

      lastProgress = progress;
      track.scrollLeft = progress * (track.scrollWidth - track.clientWidth);
      linkedLeft = track.scrollLeft;
    };

    const onPageScroll = () => {
      if (!frame && link.distance) frame = requestAnimationFrame(updateFromPage);
    };

    const onTrackScroll = () => {
      clearTimeout(timer);
      if (stacked.matches) return;
      timer = setTimeout(() => {
        if (Math.abs(track.scrollLeft - linkedLeft) > 1 && link.distance) {
          const { first, step } = readTrack(track);
          movePageToCard(carousel, track, link, first * step);
        }
        updateRange();
      }, 120);
    };

    const measure = () => {
      const enabled = !stacked.matches;
      setSliderEnabled(enabled);
      if (!enabled) {
        link.distance = 0;
        clearTimeout(timer);
        carousel.removeAttribute("data-scroll-linked");
        carousel.style.removeProperty("--scroll-run");
        carousel.style.removeProperty("--stage-top");
        return;
      }

      if (!track.clientWidth) return;
      const { total, visible } = readTrack(track);
      const viewportInset = parseFloat(getComputedStyle(document.documentElement).fontSize);
      const controlsTop = controls.getBoundingClientRect().top;
      const contentHeight = track.getBoundingClientRect().bottom - controlsTop;
      const canPin = !reducedMotion.matches && contentHeight + 2 * viewportInset <= window.innerHeight;
      // Pin the controls at the top while keeping the introduction and next section in the same stage.
      link.inset = viewportInset - (controlsTop - stage.getBoundingClientRect().top);
      link.distance = canPin
        ? Math.max(0, total - visible) * Math.min(165, window.innerHeight / 4)
        : 0;
      carousel.toggleAttribute("data-scroll-linked", link.distance > 0);
      carousel.style.setProperty("--scroll-run", `${link.distance}px`);
      carousel.style.setProperty("--stage-top", `${link.inset}px`);
      if (frame) cancelAnimationFrame(frame);
      lastProgress = -1;
      updateFromPage();
      updateRange();
    };

    const resize = new ResizeObserver(measure);
    resize.observe(track);
    resize.observe(intro);
    window.addEventListener("resize", measure);
    window.addEventListener("scroll", onPageScroll, { passive: true });
    track.addEventListener("scroll", onTrackScroll, { passive: true });
    stacked.addEventListener("change", measure);
    reducedMotion.addEventListener("change", measure);
    measure();

    return () => {
      clearTimeout(timer);
      cancelAnimationFrame(frame);
      resize.disconnect();
      window.removeEventListener("resize", measure);
      window.removeEventListener("scroll", onPageScroll);
      track.removeEventListener("scroll", onTrackScroll);
      stacked.removeEventListener("change", measure);
      reducedMotion.removeEventListener("change", measure);
      carousel.removeAttribute("data-scroll-linked");
      carousel.style.removeProperty("--scroll-run");
      carousel.style.removeProperty("--stage-top");
    };
  }, []);

  function move(direction: -1 | 1) {
    const carousel = carouselRef.current;
    const track = trackRef.current;
    if (!carousel || !track) return;
    const { first, last, total, step, visible } = readTrack(track);
    if (direction === -1 ? first === 0 : last === total) return;

    const page = direction === 1
      ? Math.floor(first / visible) + 1
      : Math.ceil(first / visible) - 1;
    const left = page * visible * step;
    if (!movePageToCard(carousel, track, pageScroll.current, left)) {
      track.scrollTo({ left });
    }
  }

  return (
    <div className={styles.carousel} ref={carouselRef}>
      <div className={styles.carouselStage} ref={stageRef}>
        <section
          className={styles.directory}
          id="page-content"
          aria-labelledby="services-directory-title"
        >
          <div className={`shell ${styles.directoryIntro}`} ref={introRef}>
            {introduction}
          </div>
          <div className={`shell ${styles.carouselControls}`} ref={controlsRef}>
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
            tabIndex={sliderEnabled ? 0 : undefined}
            ref={trackRef}
          >
            {children}
          </div>
        </section>
        {followingSection}
      </div>
    </div>
  );
}
