/**
 * The person's own app switcher order: saving it, and keeping it on screen.
 *
 * The platform owns the order. It sorts the apps it sends every product, so a
 * saved order shows up across the fleet with nothing to fetch here. This module
 * only writes it, and remembers what was just saved until the host page next
 * loads its session (products hold the app list they got at page load).
 */
import { useEffect, useSyncExternalStore } from "react";

import type { AppLink } from "./apps.js";
import { getAccessToken, getPlatformUrl, renew } from "./session.js";

/** Where the switcher saves an order. Defaults to the platform; replaceable in stories and tests. */
export interface AppOrderStore {
  /** Whether an order can be saved right now. `false` hides Edit. */
  available(): boolean;
  /** Save an order (app slugs), or `null` to go back to the default. Resolves the order now in effect. */
  save(slugs: string[] | null): Promise<string[]>;
  /** The platform's default order, for "Reset to default order". */
  loadDefault(): Promise<string[]>;
}

async function request(init: RequestInit): Promise<{ app_slugs: string[]; default_app_slugs: string[] }> {
  const send = (token: string | null) =>
    fetch(`${getPlatformUrl()}/me/app-order`, {
      ...init,
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token ?? ""}` },
    });
  let res = await send(getAccessToken());
  if (res.status === 401) {
    const token = await renew();
    if (token) res = await send(token);
  }
  if (!res.ok) throw new Error(`App order request failed (${res.status})`);
  return res.json();
}

/** `GET` / `PUT <platform>/me/app-order`, as the signed-in person. */
export const platformAppOrder: AppOrderStore = {
  // No token means a dev bypass or a signed-out page: nothing to save to.
  available: () => getAccessToken() !== null,
  save: async (slugs) => (await request({ method: "PUT", body: JSON.stringify({ app_slugs: slugs }) })).app_slugs,
  loadDefault: async () => (await request({ method: "GET" })).default_app_slugs,
};

/**
 * `apps` sorted by `slugs`. Apps the list does not name keep their given order
 * at the end; names with no app are ignored. Never adds or drops an app.
 */
export function arrangeApps(apps: readonly AppLink[], slugs: readonly string[]): AppLink[] {
  const place = new Map(slugs.map((slug, i) => [slug, i]));
  return apps
    .map((app, i) => ({ app, at: place.get(app.slug) ?? slugs.length + i }))
    .sort((a, b) => a.at - b.at)
    .map(({ app }) => app);
}

const signature = (apps: readonly AppLink[]) => apps.map((a) => a.slug).join(" ");

// What was saved on this page. Module-level because products mount more than one
// menu (phone and desktop bars) and remount it on navigation. `replaces` is the
// list the host was showing at the time: once the host passes a different one it
// has fresher data than this, and this stops applying. `who` keeps one person's
// order off another's menu if the account changes without a page load.
let saved: { who: string; replaces: string; slugs: string[] } | null = null;
const listeners = new Set<() => void>();

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** Show `slugs` in every menu on the page from now on. */
export function rememberSavedOrder(who: string, hostApps: readonly AppLink[], slugs: string[]): void {
  saved = { who, replaces: signature(hostApps), slugs };
  listeners.forEach((listener) => listener());
}

/** The host's apps, in the order saved on this page if there is a newer one. */
export function useSavedOrder(who: string, hostApps: AppLink[]): AppLink[] {
  const current = useSyncExternalStore(subscribe, () => saved, () => null);
  const mine = current?.who === who ? current : null;
  const shown = signature(hostApps);
  // The host now sends the saved order itself, so this has done its job. Kept, it
  // would come back if another device later returned to the order it replaced.
  const caughtUp = !!mine && mine.replaces !== shown && signature(arrangeApps(hostApps, mine.slugs)) === shown;
  useEffect(() => {
    if (!caughtUp || saved !== mine) return;
    saved = null;
    listeners.forEach((listener) => listener());
  }, [caughtUp, mine]);
  return mine && mine.replaces === shown ? arrangeApps(hostApps, mine.slugs) : hostApps;
}
