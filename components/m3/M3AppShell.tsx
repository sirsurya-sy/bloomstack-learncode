"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";

import type { Dictionary } from "@/lib/i18n/dictionaries";
import type { Locale } from "@/lib/i18n/locales";

import { BloomLogoMark } from "./BloomLogoMark";
import { M3Icon } from "./M3Icon";
import { M3IconButton } from "./M3IconButton";
import { isInternalHref, shouldHandleClientNavigation } from "./navigation";
import { useMaterialWebElement } from "./register";
import { M3ThemeToggle } from "./ThemeProvider";

const loadList = () => import("@material/web/list/list.js");
const loadListItem = () => import("@material/web/list/list-item.js");

export interface M3NavItem {
  id: string;
  label: string;
  icon: string;
  href: string;
  active?: boolean;
}

export interface M3AppShellProps {
  navItems: readonly M3NavItem[];
  locale?: Locale;
  brandHref?: string;
  brandTitle?: string;
  skipToMainLabel?: string;
  openMenuLabel?: string;
  closeMenuLabel?: string;
  navigationAriaLabel?: string;
  themeLabels?: Partial<Dictionary["theme"]>;
  headerActions?: ReactNode;
  children: ReactNode;
}

function M3DrawerList({
  items,
  onNavigate,
}: {
  items: readonly M3NavItem[];
  onNavigate?: () => void;
}) {
  const listDefined = useMaterialWebElement("md-list", loadList);
  const itemDefined = useMaterialWebElement("md-list-item", loadListItem);
  const defined = listDefined && itemDefined;

  if (!defined) {
    return (
      <ul className="flex flex-col gap-1 px-3 py-2">
        {items.map((item) => (
          <li key={item.id}>
            <Link
              href={item.href}
              aria-current={item.active ? "page" : undefined}
              data-active={item.active ? "true" : undefined}
              onClick={onNavigate}
              className={`flex h-12 items-center gap-3 rounded-full px-4 text-sm font-medium ${
                item.active
                  ? "bg-[var(--md-sys-color-secondary-container)] font-semibold text-[var(--md-sys-color-on-secondary-container)]"
                  : "text-[var(--md-sys-color-on-surface-variant)] hover:bg-[var(--md-sys-color-surface-container-high)]"
              }`}
            >
              <M3Icon name={item.icon} />
              <span>{item.label}</span>
            </Link>
          </li>
        ))}
      </ul>
    );
  }

  return <DefinedM3DrawerList items={items} onNavigate={onNavigate} />;
}

function DefinedM3DrawerList({
  items,
  onNavigate,
}: {
  items: readonly M3NavItem[];
  onNavigate?: () => void;
}) {
  const router = useRouter();

  useEffect(() => {
    for (const item of items) {
      if (isInternalHref(item.href)) {
        router.prefetch(item.href);
      }
    }
  }, [items, router]);

  return (
    <md-list className="m3-nav-list px-3 py-2">
      {items.map((item) => (
        <md-list-item
          key={item.id}
          type="link"
          href={item.href}
          aria-current={item.active ? "page" : undefined}
          data-active={item.active ? "true" : undefined}
          onMouseEnter={() => {
            if (isInternalHref(item.href)) router.prefetch(item.href);
          }}
          onFocus={() => {
            if (isInternalHref(item.href)) router.prefetch(item.href);
          }}
          onClickCapture={(event) => {
            if (shouldHandleClientNavigation(event, item.href)) {
              event.preventDefault();
              router.push(item.href);
              onNavigate?.();
            } else {
              onNavigate?.();
            }
          }}
          className={`mb-1 rounded-full ${
            item.active
              ? "bg-[var(--md-sys-color-secondary-container)] font-semibold text-[var(--md-sys-color-on-secondary-container)]"
              : ""
          }`}
        >
          <M3Icon slot="start" name={item.icon} />
          <div slot="headline">{item.label}</div>
        </md-list-item>
      ))}
    </md-list>
  );
}

export function M3AppShell({
  navItems,
  locale = "en",
  brandHref = "/",
  brandTitle = "BloomStack",
  skipToMainLabel = "Skip to main content",
  openMenuLabel = "Open navigation menu",
  closeMenuLabel = "Close navigation menu",
  navigationAriaLabel = "Primary navigation",
  themeLabels,
  headerActions,
  children,
}: M3AppShellProps) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const drawerRef = useRef<HTMLElement>(null);

  const cornerCutouts = [
    "top-16 sm:left-28 lg:left-[17rem]",
    "top-16 sm:right-4 rotate-90",
    "bottom-4 sm:right-4 rotate-180",
    "bottom-4 sm:left-28 lg:left-[17rem] -rotate-90",
  ] as const;

  useEffect(() => {
    const updateScrolled = () => {
      const next = window.scrollY > 8;
      setScrolled((prev) => (prev === next ? prev : next));
    };
    updateScrolled();
    window.addEventListener("scroll", updateScrolled, { passive: true });
    return () => window.removeEventListener("scroll", updateScrolled);
  }, []);

  useEffect(() => {
    if (!drawerOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setDrawerOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [drawerOpen]);

  return (
    <div className="min-h-dvh bg-[var(--md-sys-color-surface-container)] text-[var(--md-sys-color-on-surface)]">
      <a href="#main-content" className="m3-skip-link">
        {skipToMainLabel}
      </a>

      <header
        data-scrolled={scrolled ? "true" : undefined}
        className={`m3-header-shell fixed inset-x-0 top-0 z-30 flex h-16 items-center justify-between gap-3 px-3 sm:px-5 ${
          scrolled
            ? "m3-header-scrolled"
            : "bg-[var(--md-sys-color-surface-container)]"
        }`}
      >
        <div className="flex items-center gap-2">
          <div className="lg:hidden">
            <M3IconButton
              icon={drawerOpen ? "menu_open" : "menu"}
              ariaLabel={drawerOpen ? closeMenuLabel : openMenuLabel}
              ariaExpanded={drawerOpen}
              onClick={() => setDrawerOpen((prev) => !prev)}
            />
          </div>
          <Link
            href={brandHref}
            className="inline-flex items-center gap-2.5 rounded-full px-2 py-1 text-[var(--md-sys-color-on-surface)] no-underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--md-sys-color-primary)]"
          >
            <BloomLogoMark size={30} className="h-7 w-7 shrink-0" />
            <span className="md-typescale-title-large font-semibold tracking-tight text-[var(--md-sys-color-primary)]">
              {brandTitle}
            </span>
          </Link>
        </div>

        <div className="flex items-center gap-1 sm:gap-2">
          {headerActions}
          <M3ThemeToggle locale={locale} labels={themeLabels} />
        </div>
      </header>

      <div className="flex min-h-dvh flex-col pt-16 pb-16 sm:pb-4 sm:pl-28 sm:pr-4 lg:pl-[17rem]">
        {/* Tablet navigation rail */}
        <nav
          aria-label={navigationAriaLabel}
          data-lenis-prevent
          className="fixed top-16 bottom-4 left-4 z-20 hidden w-20 flex-col items-center gap-2 overflow-y-auto overscroll-contain py-2 sm:flex lg:hidden"
        >
          {navItems.map((item) => (
            <Link
              key={item.id}
              href={item.href}
              aria-current={item.active ? "page" : undefined}
              className="group flex w-full flex-col items-center gap-1 py-1 text-center no-underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--md-sys-color-primary)]"
            >
              <span
                className={`inline-flex h-8 w-14 items-center justify-center rounded-full ${
                  item.active
                    ? "bg-[var(--md-sys-color-secondary-container)] text-[var(--md-sys-color-on-secondary-container)]"
                    : "text-[var(--md-sys-color-on-surface-variant)]"
                }`}
              >
                <M3Icon name={item.icon} />
              </span>
              <span
                className={`md-typescale-label-medium max-w-full truncate px-1 ${
                  item.active
                    ? "font-semibold text-[var(--md-sys-color-on-surface)]"
                    : "text-[var(--md-sys-color-on-surface-variant)]"
                }`}
              >
                {item.label}
              </span>
            </Link>
          ))}
        </nav>

        {/* Desktop permanent navigation drawer */}
        <aside
          aria-label={navigationAriaLabel}
          data-lenis-prevent
          className="fixed top-16 bottom-4 left-4 z-20 hidden w-60 flex-col overflow-y-auto overscroll-contain py-2 lg:flex"
        >
          <nav>
            <M3DrawerList items={navItems} />
          </nav>
        </aside>

        {/* Mobile/tablet modal navigation drawer */}
        {drawerOpen ? (
          <div
            data-lenis-prevent
            className="fixed inset-0 z-40 flex lg:hidden"
          >
            <div
              className="m3-scrim fixed inset-0 bg-black/40"
              aria-hidden="true"
              onClick={() => setDrawerOpen(false)}
            />
            <aside
              ref={drawerRef}
              aria-label={navigationAriaLabel}
              className="m3-drawer-panel relative z-10 flex h-full w-72 max-w-[85vw] flex-col rounded-r-[28px] bg-[var(--md-sys-color-surface-container-low)] py-4 shadow-xl"
            >
              <div className="mb-2 flex items-center justify-between px-4">
                <span className="md-typescale-title-medium text-[var(--md-sys-color-primary)]">
                  {brandTitle}
                </span>
                <M3IconButton
                  icon="close"
                  ariaLabel={closeMenuLabel}
                  onClick={() => setDrawerOpen(false)}
                />
              </div>
              <nav className="flex-1 overflow-y-auto">
                <M3DrawerList
                  items={navItems}
                  onNavigate={() => setDrawerOpen(false)}
                />
              </nav>
            </aside>
          </div>
        ) : null}

        <main
          id="main-content"
          tabIndex={-1}
          className="flex min-w-0 flex-1 flex-col bg-[var(--md-sys-color-surface)] px-4 py-6 text-[var(--md-sys-color-on-surface)] outline-none sm:rounded-[28px] sm:px-8 sm:py-8 lg:px-10 lg:py-9"
        >
          {children}
        </main>
      </div>

      {/* Persistent outer gutter + curved 28px corner masks keep surface corners rounded during scroll */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed right-0 bottom-0 left-0 z-20 hidden h-4 bg-[var(--md-sys-color-surface-container)] sm:block"
      />
      {cornerCutouts.map((positionClass, index) => (
        <svg
          key={index}
          width={28}
          height={28}
          viewBox="0 0 28 28"
          aria-hidden="true"
          className={`pointer-events-none fixed z-20 hidden h-7 w-7 fill-[var(--md-sys-color-surface-container)] sm:block ${positionClass}`}
        >
          <path d="M 0 0 L 28 0 A 28 28 0 0 0 0 28 Z" />
        </svg>
      ))}

      {/* Mobile bottom navigation bar */}
      <nav
        aria-label={navigationAriaLabel}
        className="fixed inset-x-0 bottom-0 z-30 flex h-16 items-center justify-around border-t border-[var(--md-sys-color-outline-variant)] bg-[var(--md-sys-color-surface-container)] px-2 sm:hidden"
      >
        {navItems.slice(0, 4).map((item) => (
          <Link
            key={item.id}
            href={item.href}
            aria-current={item.active ? "page" : undefined}
            className="flex min-w-0 flex-1 flex-col items-center justify-center gap-0.5 py-1 text-center no-underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--md-sys-color-primary)]"
          >
            <span
              className={`inline-flex h-7 w-14 items-center justify-center rounded-full ${
                item.active
                  ? "bg-[var(--md-sys-color-secondary-container)] text-[var(--md-sys-color-on-secondary-container)]"
                  : "text-[var(--md-sys-color-on-surface-variant)]"
              }`}
            >
              <M3Icon name={item.icon} />
            </span>
            <span
              className={`md-typescale-label-small max-w-full truncate ${
                item.active
                  ? "font-semibold text-[var(--md-sys-color-on-surface)]"
                  : "text-[var(--md-sys-color-on-surface-variant)]"
              }`}
            >
              {item.label}
            </span>
          </Link>
        ))}
      </nav>
    </div>
  );
}
