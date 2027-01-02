import type { AppLink } from "./apps.js";
/** Where the switcher saves an order. Defaults to the platform; replaceable in stories and tests. */
export interface AppOrderStore {
    /** Whether an order can be saved right now. `false` hides Edit. */
    available(): boolean;
    /** Save an order (app slugs), or `null` to go back to the default. Resolves the order now in effect. */
    save(slugs: string[] | null): Promise<string[]>;
    /** The platform's default order, for "Reset to default order". */
    loadDefault(): Promise<string[]>;
}
/** `GET` / `PUT <platform>/me/app-order`, as the signed-in person. */
export declare const platformAppOrder: AppOrderStore;
/**
 * `apps` sorted by `slugs`. Apps the list does not name keep their given order
 * at the end; names with no app are ignored. Never adds or drops an app.
 */
export declare function arrangeApps(apps: readonly AppLink[], slugs: readonly string[]): AppLink[];
/** Show `slugs` in every menu on the page from now on. */
export declare function rememberSavedOrder(who: string, hostApps: readonly AppLink[], slugs: string[]): void;
/** The host's apps, in the order saved on this page if there is a newer one. */
export declare function useSavedOrder(who: string, hostApps: AppLink[]): AppLink[];
