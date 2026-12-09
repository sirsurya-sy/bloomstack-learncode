"use client";

import { usePathname, useRouter } from "next/navigation";
import { Suspense, type ReactNode } from "react";

import { LocaleSwitcher } from "@/components/learning/LocaleSwitcher";
import { M3AppShell, M3Button, type M3NavItem } from "@/components/m3";
import { getAdminNavActiveState } from "@/components/m3/navigation";
import { NavigationProgressBar } from "@/components/transitions/NavigationProgressBar";
import type { AuthUser } from "@/lib/auth/types";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import type { Locale } from "@/lib/i18n/locales";
import { localePath } from "@/lib/i18n/routing";
import { hasPermission } from "@/lib/permissions/rbac";

export function AdminShell({
  locale,
  dictionary,
  user,
  children,
}: {
  locale: Locale;
  dictionary: Dictionary;
  user: AuthUser;
  children: ReactNode;
}) {
  const pathname = usePathname() || localePath(locale, "/admin");
  const router = useRouter();

  const queueHref = localePath(locale, "/admin");
  const newLessonHref = localePath(locale, "/admin/lessons/new");
  const pathsHref = localePath(locale, "/admin/paths");
  const auditHref = localePath(locale, "/admin/audit");
  const publicHref = localePath(locale, "/");
  const activeNav = getAdminNavActiveState(pathname, locale);

  const navItems: M3NavItem[] = [
    {
      id: "queue",
      label: dictionary.admin.navQueue,
      icon: "fact_check",
      href: queueHref,
      active: activeNav.queue,
    },
    ...(hasPermission(user.role, "content:write_draft")
      ? [
          {
            id: "new-lesson",
            label: dictionary.admin.navNewLesson,
            icon: "note_add",
            href: newLessonHref,
            active: activeNav.newLesson,
          },
        ]
      : []),
    {
      id: "paths",
      label: dictionary.admin.navPaths,
      icon: "route",
      href: pathsHref,
      active: activeNav.paths,
    },
    ...(hasPermission(user.role, "audit:read")
      ? [
          {
            id: "audit",
            label: dictionary.admin.navAudit,
            icon: "history",
            href: auditHref,
            active: activeNav.audit,
          },
        ]
      : []),
    {
      id: "public",
      label: dictionary.admin.navPublicSite,
      icon: "public",
      href: publicHref,
      active: false,
    },
  ];

  async function handleSignOut() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push(localePath(locale, "/admin/login"));
    router.refresh();
  }

  const headerActions = (
    <div className="flex items-center gap-2">
      <span className="hidden rounded-full bg-[var(--md-sys-color-secondary-container)] px-3 py-1 text-xs font-medium text-[var(--md-sys-color-on-secondary-container)] sm:inline-block">
        {user.role}
      </span>
      <Suspense fallback={null}>
        <LocaleSwitcher
          locale={locale}
          switchLabel={dictionary.locale.switchLabel}
          englishName={dictionary.locale.englishName}
          indonesianName={dictionary.locale.indonesianName}
        />
      </Suspense>
      <M3Button
        variant="text"
        leadingIcon="logout"
        onClick={() => void handleSignOut()}
      >
        {dictionary.admin.signOut}
      </M3Button>
    </div>
  );

  return (
    <>
      <NavigationProgressBar ariaLabel={dictionary.loading.routeProgressLabel} />
      <M3AppShell
        navItems={navItems}
        locale={locale}
        brandHref={queueHref}
        brandTitle={`${dictionary.brand.name} CMS`}
        skipToMainLabel={dictionary.nav.skipToMain}
        openMenuLabel={dictionary.nav.openMenu}
        closeMenuLabel={dictionary.nav.closeMenu}
        navigationAriaLabel={dictionary.nav.ariaLabel}
        themeLabels={dictionary.theme}
        headerActions={headerActions}
      >
        {children}
      </M3AppShell>
    </>
  );
}
