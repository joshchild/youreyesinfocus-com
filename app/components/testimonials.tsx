"use client";

import { useState } from "react";
import type homepage from "../../data/homepage.json";

export default function Testimonials({
  testimonials,
}: {
  testimonials: typeof homepage.testimonials;
}) {
  const { title, items } = testimonials;
  const [current, setCurrent] = useState(0);

  function move(offset: number) {
    setCurrent((index) => (index + offset + items.length) % items.length);
  }

  return (
    <section className="home-stories" aria-labelledby="testimonials-title">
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
                <span>{item.name}</span> <span>{item.attribution}</span>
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
