"use client";

import { usePathname } from "next/navigation";
import { Suspense, type ReactNode } from "react";

import { M3AppShell, type M3NavItem } from "@/components/m3";
import { isRouteActive, normalizePathname } from "@/components/m3/navigation";
import { AppLaunchIntro } from "@/components/transitions/AppLaunchIntro";
import { NavigationProgressBar } from "@/components/transitions/NavigationProgressBar";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import type { Locale } from "@/lib/i18n/locales";
import { localePath } from "@/lib/i18n/routing";
import { hasPermission } from "@/lib/permissions/rbac";

import { AccountNavControl } from "./AccountNavControl";
import {
  LearnerSessionProvider,
  useLearnerSession,
} from "./LearnerSessionProvider";
import { LocaleSwitcher } from "./LocaleSwitcher";
import { PublicFooter } from "./PublicFooter";

export function PublicShell({
  locale,
  dictionary,
  children,
}: {
  locale: Locale;
  dictionary: Dictionary;
  children: ReactNode;
}) {
  return (
    <LearnerSessionProvider>
      <PublicShellInner locale={locale} dictionary={dictionary}>
        {children}
      </PublicShellInner>
    </LearnerSessionProvider>
  );
}

function PublicShellInner({
  locale,
  dictionary,
  children,
}: {
  locale: Locale;
  dictionary: Dictionary;
  children: ReactNode;
}) {
  const pathname = usePathname() || localePath(locale, "/");
  const { user } = useLearnerSession();

  const homeHref = localePath(locale, "/");
  const learnHref = localePath(locale, "/learn");
  const pathsHref = localePath(locale, "/paths");
  const searchHref = localePath(locale, "/search");
  const playgroundHref = localePath(locale, "/playground");
  const dashboardHref = localePath(locale, "/dashboard");

  const normalizedPathname = normalizePathname(pathname);

  const navItems: readonly M3NavItem[] = [
    {
      id: "home",
      label: dictionary.nav.home,
      icon: "home",
      href: homeHref,
      active: normalizedPathname === normalizePathname(homeHref),
    },
    {
      id: "learn",
      label: dictionary.nav.learn,
      icon: "menu_book",
      href: learnHref,
      active: isRouteActive(normalizedPathname, learnHref),
    },
    {
      id: "paths",
      label: dictionary.nav.paths,
      icon: "route",
      href: pathsHref,
      active: isRouteActive(normalizedPathname, pathsHref),
    },
    {
      id: "search",
      label: dictionary.nav.search,
      icon: "search",
      href: searchHref,
      active: isRouteActive(normalizedPathname, searchHref),
    },
    {
      id: "playground",
      label: dictionary.nav.playground,
      icon: "code",
      href: playgroundHref,
      active: isRouteActive(normalizedPathname, playgroundHref),
    },
    ...(user
      ? [
          {
            id: "dashboard",
            label: dictionary.dashboard.navLabel,
            icon: "fact_check",
            href: dashboardHref,
            active: isRouteActive(normalizedPathname, dashboardHref),
          },
          ...(hasPermission(user.role, "content:read_drafts")
            ? [
                {
                  id: "admin",
                  label: dictionary.admin.navPanelLabel,
                  icon: "admin_panel_settings",
                  href: localePath(locale, "/admin"),
                  active: false,
                },
              ]
            : []),
        ]
      : []),
  ];

  const headerActions = (
    <div className="flex items-center gap-1.5">
      <AccountNavControl
        locale={locale}
        signInLabel={dictionary.auth.signInLink}
        dashboardLabel={dictionary.auth.accountLink}
        adminPanelLabel={dictionary.admin.navPanelLabel}
      />
      <Suspense fallback={null}>
        <LocaleSwitcher
          locale={locale}
          switchLabel={dictionary.locale.switchLabel}
          englishName={dictionary.locale.englishName}
          indonesianName={dictionary.locale.indonesianName}
        />
      </Suspense>
    </div>
  );

  return (
    <>
      <NavigationProgressBar ariaLabel={dictionary.loading.routeProgressLabel} />
      <AppLaunchIntro
        brandName={dictionary.brand.name}
        statusLabel={dictionary.loading.launchStatus}
        ariaLabel={dictionary.loading.launchAriaLabel}
      />
      <M3AppShell
        navItems={navItems}
        locale={locale}
        brandHref={homeHref}
        brandTitle={dictionary.brand.name}
        skipToMainLabel={dictionary.nav.skipToMain}
        openMenuLabel={dictionary.nav.openMenu}
        closeMenuLabel={dictionary.nav.closeMenu}
        navigationAriaLabel={dictionary.nav.ariaLabel}
        themeLabels={dictionary.theme}
        headerActions={headerActions}
      >
        <div className="flex flex-1 flex-col justify-between gap-14">
          <div className="flex min-w-0 flex-1 flex-col">{children}</div>
          <PublicFooter locale={locale} dictionary={dictionary} />
        </div>
      </M3AppShell>
    </>
  );
}
