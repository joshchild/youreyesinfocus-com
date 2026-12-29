"use client";

import { useEffect, useRef, useState } from "react";

type Story = { name: string; quote: string };

function shuffle(stories: Story[]) {
  const result = [...stories];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

export default function Testimonials({
  title,
  initialItems,
}: {
  title: string;
  initialItems: Story[];
}) {
  const section = useRef<HTMLElement>(null);
  const interacted = useRef(false);
  const [items, setItems] = useState(initialItems);
  const [current, setCurrent] = useState(0);

  useEffect(() => {
    if (!section.current || !("IntersectionObserver" in window)) return;
    let cancelled = false;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      // Keep the balanced static selection if loading fails or browsing already began.
      import("../../data/homepage-testimonials.json").then(({ default: pool }) => {
        if (cancelled || interacted.current) return;
        const selected = Object.values(pool).flatMap(group => shuffle(group).slice(0, 2));
        setItems(shuffle(selected));
      }).catch(() => {});
    }, { rootMargin: "400px 0px" });
    observer.observe(section.current);
    return () => {
      cancelled = true;
      observer.disconnect();
    };
  }, []);

  function move(offset: number) {
    interacted.current = true;
    setCurrent((index) => (index + offset + items.length) % items.length);
  }

  return (
    <section ref={section} className="home-stories" aria-labelledby="testimonials-title">
      <div className="shell">
        <div className="stories-top">
          <h2 id="testimonials-title" className="home-label">{title}</h2>
          <a className="home-link" href="/patient-stories/">Patient stories</a>
        </div>
        <div className="quote-window" aria-live="polite" aria-atomic="true">
          {items.map((item, index) => (
            <figure key={item.name} aria-hidden={index !== current}>
              <blockquote>
                <p>{item.quote}</p>
              </blockquote>
              <figcaption>
                <span>{item.name}</span> <span>Patient testimonial</span>
              </figcaption>
            </figure>
          ))}
        </div>
        <div
          className="testimonial-controls"
          role="group"
          aria-label="Testimonial controls"
        >
          <button
            type="button"
            onClick={() => move(-1)}
            aria-label="Previous testimonial"
          >
            Previous
          </button>
          <span aria-hidden="true">
            {current + 1} / {items.length}
          </span>
          <button
            type="button"
            onClick={() => move(1)}
            aria-label="Next testimonial"
          >
            Next
          </button>
        </div>
      </div>
    </section>
  );
}
