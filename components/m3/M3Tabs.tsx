"use client";

import { useEffect, useRef } from "react";

import { M3Icon } from "./M3Icon";
import { useMaterialWebElement } from "./register";

const loadTabs = () => import("@material/web/tabs/tabs.js");
const loadPrimaryTab = () => import("@material/web/tabs/primary-tab.js");

export interface M3TabItem {
  id: string;
  label: string;
  icon?: string;
}

export function M3Tabs({
  tabs,
  activeIndex,
  onTabChange,
  ariaLabel,
  className,
}: {
  tabs: readonly M3TabItem[];
  activeIndex: number;
  onTabChange: (index: number) => void;
  ariaLabel: string;
  className?: string;
}) {
  const tabsDefined = useMaterialWebElement("md-tabs", loadTabs);
  const tabDefined = useMaterialWebElement("md-primary-tab", loadPrimaryTab);
  const defined = tabsDefined && tabDefined;
  const tabsRef = useRef<HTMLElement & { activeTabIndex: number }>(null);

  useEffect(() => {
    const el = tabsRef.current;
    if (!el || !defined) return;

    const handleChange = () => {
      onTabChange(el.activeTabIndex ?? 0);
    };

    el.addEventListener("change", handleChange);
    return () => el.removeEventListener("change", handleChange);
  }, [defined, onTabChange]);

  if (!defined) {
    return (
      <div
        role="tablist"
        aria-label={ariaLabel}
        className={`flex border-b border-[var(--md-sys-color-outline-variant)] ${className ?? ""}`}
      >
        {tabs.map((tab, index) => {
          const active = index === activeIndex;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => onTabChange(index)}
              className={`inline-flex h-12 items-center gap-2 border-b-2 px-4 text-sm font-medium ${
                active
                  ? "border-[var(--md-sys-color-primary)] text-[var(--md-sys-color-primary)]"
                  : "border-transparent text-[var(--md-sys-color-on-surface-variant)]"
              }`}
            >
              {tab.icon ? <M3Icon name={tab.icon} /> : null}
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>
    );
  }

  return (
    <md-tabs
      ref={tabsRef}
      aria-label={ariaLabel}
      activeTabIndex={activeIndex}
      className={className}
    >
      {tabs.map((tab, index) => (
        <md-primary-tab
          key={tab.id}
          active={index === activeIndex || undefined}
          has-icon={tab.icon ? true : undefined}
          inline-icon={tab.icon ? true : undefined}
        >
          {tab.icon ? <M3Icon slot="icon" name={tab.icon} /> : null}
          {tab.label}
        </md-primary-tab>
      ))}
    </md-tabs>
  );
}
