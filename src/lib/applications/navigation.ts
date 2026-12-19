import { applicationHref, canOpenApplication, memberOf, type ApplicationManifest, type ApplicationMenu, type ApplicationMenuLink, type ApplicationUser } from "./manifest";
import { hasModuleGroup } from "../access/membership";

/** Serializable presentation metadata; no model profiles or icon components. */
export type ApplicationNavigation = { id: string; name: string; href: string; menus: readonly ApplicationMenu[] };

export function applicationNavigation(application: ApplicationManifest, actor: ApplicationUser): ApplicationNavigation | null {
  if (!canOpenApplication(application, actor)) return null;
  const hidden = (id: string) => !actor?.isAdmin && actor?.hiddenMenus?.some(item => item.application === application.id && item.menu === id);
  const visible = (item: { access?: "authenticated" | "admin"; groups?: readonly string[]; model?: string }) =>
    item.model ? Boolean(actor?.modelAccess?.[item.model]?.read === true && (actor.isAdmin || hasModuleGroup(item.model.split(".")[0], actor.directGroups ?? actor.groups))) : (item.access !== "admin" || Boolean(actor?.isAdmin)) && memberOf(actor, item.groups);
  const menus: ApplicationMenu[] = [];
  for (const item of application.menus ?? []) {
    if (hidden(item.id)) continue;
    if ("items" in item) {
      if (!(actor?.modelAccess && item.items.some(child => child.model)) && !visible(item)) continue;
      const items = item.items.filter(child => !hidden(child.id) && visible(child));
      if (items.length) menus.push({ ...item, items });
    } else if (visible(item)) menus.push(item);
  }
  return { id: application.id, name: application.name, href: applicationHref(application), menus };
}

export function firstApplicationMenu(menus: readonly ApplicationMenu[], preferredId?: string) {
  const links = menus.flatMap(item => "items" in item ? item.items : [item]);
  return links.find(item => item.id === preferredId) ?? links[0];
}

export function activeApplication(applications: readonly ApplicationNavigation[], pathname: string) {
  return applications.find(application => pathname === application.href || pathname.startsWith(`${application.href}/`));
}

/**
 * Prefer the most specific matching route; list links also cover record forms. Links to screens of
 * the same route are told apart by the `screen` query value (absent = links without a screen).
 */
export function activeApplicationMenu(menus: readonly ApplicationMenu[], pathname: string, screen?: string | null): ApplicationMenuLink | undefined {
  const links = menus.flatMap(item => "items" in item ? item.items : [item]);
  const matching = links.filter(item => pathname === item.href || (item.match !== "exact" && pathname.startsWith(`${item.href}/`)));
  const longest = Math.max(0, ...matching.map(item => item.href.length));
  const candidates = matching.filter(item => item.href.length === longest);
  return candidates.find(item => (item.screen ?? null) === (screen || null)) ?? candidates.find(item => !item.screen) ?? candidates[0];
}
