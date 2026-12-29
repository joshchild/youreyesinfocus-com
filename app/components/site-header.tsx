"use client";

import Image from "next/image";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import type homepage from "../../data/homepage.json";
import { localHref } from "../routing";
import styles from "./site-header.module.css";

type Navigation = typeof homepage.navigation;

const menuFeatures: Record<
  string,
  {
    path: string;
    src: string;
    width: number;
    height: number;
  }
> = {
  services: {
    path: "/complete-list-of-services/",
    src: "/images/migrated/pages/yeifartboard-126-3c986082b9.webp",
    width: 1440,
    height: 891,
  },
  about: {
    path: "/our-office/",
    src: "/images/migrated/pages/yeifartboard-99-0acb83beec.webp",
    width: 800,
    height: 800,
  },
  resources: {
    path: "/order-supplies/",
    src: "/images/migrated/pages/yeifartboard-104-1-c2898a3b9c.webp",
    width: 800,
    height: 800,
  },
};

export default function SiteHeader({ navigation }: { navigation: Navigation }) {
  const [activeGroup, setActiveGroup] = useState<string | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const headerRef = useRef<HTMLElement>(null);
  const mobilePointerTarget = useRef<Element | null>(null);
  const groupButtons = useRef<Record<string, HTMLButtonElement | null>>({});
  const menuButton = useRef<HTMLButtonElement>(null);
  const currentPath = usePathname()?.replace(/\/$/, "");

  function linkAttributes(href: string) {
    const destination = localHref(href);
    const isCurrentPage = destination.replace(/\/$/, "") === currentPath;
    return {
      href: destination,
      "aria-current": isCurrentPage ? ("page" as const) : undefined,
    };
  }

  const closePanels = useCallback(() => {
    mobilePointerTarget.current = null;
    setActiveGroup(null);
    setMobileOpen(false);
  }, []);

  useEffect(() => {
    function handleOutsidePress(event: PointerEvent) {
      if (
        event.target instanceof Node &&
        !headerRef.current?.contains(event.target)
      ) {
        closePanels();
      }
    }

    const toggle = menuButton.current;
    let mobile = Boolean(toggle?.offsetWidth);
    const layout = new ResizeObserver(([entry]) => {
      const nextMobile = entry.contentRect.width > 0;
      if (nextMobile !== mobile) {
        mobile = nextMobile;
        closePanels();
      }
    });
    if (toggle) layout.observe(toggle);
    document.addEventListener("pointerdown", handleOutsidePress);
    return () => {
      layout.disconnect();
      document.removeEventListener("pointerdown", handleOutsidePress);
    };
  }, [closePanels]);

  return (
    <header
      className={styles.header}
      ref={headerRef}
      onPointerDownCapture={(event) => {
        mobilePointerTarget.current =
          mobileOpen && event.target instanceof Element
            ? event.target.closest("button, a")
            : null;
      }}
      onPointerCancelCapture={() => {
        mobilePointerTarget.current = null;
      }}
      onClickCapture={() => {
        mobilePointerTarget.current = null;
      }}
      onBlur={(event) => {
        if (
          event.relatedTarget &&
          !event.currentTarget.contains(event.relatedTarget)
        ) {
          closePanels();
        }
      }}
      onKeyDown={(event) => {
        mobilePointerTarget.current = null;
        if (event.key !== "Escape") return;

        if (activeGroup) {
          setActiveGroup(null);
          groupButtons.current[activeGroup]?.focus();
        } else if (mobileOpen) {
          setMobileOpen(false);
          menuButton.current?.focus();
        } else {
          return;
        }

        event.preventDefault();
      }}
    >
      <a className={styles.skipLink} href="#main">
        Skip to main content
      </a>
      <div className={styles.inner}>
        <a className={styles.brand} {...linkAttributes(navigation.home.href)}>
          <Image
            src="/images/logo-color.webp"
            width={640}
            height={120}
            alt={navigation.home.label}
            loading="eager"
            unoptimized
          />
        </a>

        <button
          className={styles.mobileToggle}
          type="button"
          aria-label="Navigation Menu"
          aria-controls="site-navigation"
          aria-expanded={mobileOpen}
          ref={menuButton}
          onClick={() => {
            setMobileOpen(!mobileOpen);
            setActiveGroup(null);
          }}
        >
          <svg
            viewBox="0 0 24 24"
            width="23"
            height="23"
            aria-hidden="true"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
          >
            {mobileOpen ? (
              <path d="m6 6 12 12M18 6 6 18" />
            ) : (
              <path d="M3 6h18M3 12h18M3 18h18" />
            )}
          </svg>
        </button>

        <nav
          aria-label="Main"
          className={styles.nav}
          id="site-navigation"
          data-open={mobileOpen}
          onClick={(event) => {
            if (
              mobileOpen &&
              event.target instanceof Element &&
              event.target.closest("a")
            ) {
              closePanels();
            }
          }}
        >
          <ul className={styles.navItems}>
            {navigation.groups.map((group) => {
              const groupKey = group.label.toLowerCase();
              const panelId = `site-navigation-${groupKey}`;
              const expanded = activeGroup === group.label;
              const isGrouped = group.sections.length > 0;
              const feature = menuFeatures[groupKey];
              const featuredLink =
                feature &&
                group.links.find(
                  (link) => localHref(link.href) === feature.path,
                );
              const links = group.links.filter((link) => link !== featuredLink);

              return (
                <li
                  key={group.label}
                  onBlur={(event) => {
                    // Keep the mobile target in place until the tap activates it.
                    if (
                      event.relatedTarget &&
                      event.relatedTarget !== mobilePointerTarget.current &&
                      !event.currentTarget.contains(event.relatedTarget)
                    ) {
                      setActiveGroup((openGroup) =>
                        openGroup === group.label ? null : openGroup,
                      );
                    }
                  }}
                >
                  <button
                    className={styles.navTrigger}
                    type="button"
                    aria-controls={panelId}
                    aria-expanded={expanded}
                    ref={(button) => {
                      groupButtons.current[group.label] = button;
                    }}
                    onClick={() =>
                      setActiveGroup(expanded ? null : group.label)
                    }
                  >
                    {group.label}
                    <svg
                      viewBox="0 0 12 12"
                      width="12"
                      height="12"
                      aria-hidden="true"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.3"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <path d="m2.5 4.5 3.5 3 3.5-3" />
                    </svg>
                  </button>
                  <div
                    className={styles.panel}
                    id={panelId}
                    data-group={groupKey}
                    hidden={!expanded}
                  >
                    <div className={styles.panelInner}>
                      <div className={styles.panelLinks}>
                        {isGrouped && (
                          <div className={styles.columns}>
                            {group.sections.map((section, index) => (
                              <div
                                className={styles.column}
                                key={section.label}
                              >
                                <p id={`${panelId}-group-${index}`}>
                                  {section.label}
                                </p>
                                <ul
                                  aria-labelledby={`${panelId}-group-${index}`}
                                >
                                  {section.links.map((link) => (
                                    <li key={link.href}>
                                      <a {...linkAttributes(link.href)}>
                                        {link.label}
                                      </a>
                                    </li>
                                  ))}
                                </ul>
                              </div>
                            ))}
                          </div>
                        )}
                        {links.length > 0 && (
                          <ul>
                            {links.map((link) => (
                              <li key={link.href}>
                                <a {...linkAttributes(link.href)}>
                                  {link.label}
                                </a>
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>
                      {featuredLink && (
                        <a
                          className={styles.feature}
                          {...linkAttributes(featuredLink.href)}
                        >
                          <Image
                            src={feature.src}
                            alt=""
                            width={feature.width}
                            height={feature.height}
                            loading="lazy"
                            unoptimized
                          />
                          <span>{featuredLink.label}</span>
                        </a>
                      )}
                    </div>
                  </div>
                </li>
              );
            })}
            <li>
              <a
                className={styles.navTrigger}
                {...linkAttributes(navigation.contact.href)}
              >
                {navigation.contact.label}
              </a>
            </li>
          </ul>
          {currentPath !== "/thank-you" && (
            <a
              className={`action action-dark ${styles.booking}`}
              href={localHref(navigation.booking.href)}
              target="_blank"
              rel="noopener"
            >
              {navigation.booking.label}
            </a>
          )}
        </nav>
      </div>
    </header>
  );
}
