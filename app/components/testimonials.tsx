"use client";

import { useState } from "react";
import type homepage from "../../data/homepage.json";

export default function Testimonials({
  testimonials,
}: {
  testimonials: typeof homepage.testimonials;
}) {
  const { title, items, image } = testimonials;
  const [current, setCurrent] = useState(0);

  function move(offset: number) {
    setCurrent((index) => (index + offset + items.length) % items.length);
  }

  return (
    <section className="testimonials" aria-labelledby="testimonials-title">
      <div className="shell testimonials-layout">
        <div className="testimonial-photo">
          <img
            src={image.src}
            srcSet="/images/testimonials-medium.webp 440w, /images/testimonials.webp 800w"
            sizes="(max-width: 680px) 384px, (max-width: 1395px) 34vw, 490px"
            alt={image.alt}
            width={800}
            height={800}
            loading="lazy"
            decoding="async"
          />
        </div>
        <div className="testimonial-content">
          <h2 id="testimonials-title">{title}</h2>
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
      </div>
    </section>
  );
}
