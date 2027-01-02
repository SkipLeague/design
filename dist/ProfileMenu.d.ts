import { type CSSProperties, type ReactNode } from "react";
import { type AppOrderStore } from "./appOrder.js";
import { type AppLink } from "./apps.js";
export interface ProfileMenuUser {
    displayName?: string | null;
    email?: string | null;
}
/** Args passed to a custom `renderLink` for internal (in-app) menu links. */
export interface ProfileMenuLinkArgs {
    href: string;
    role?: string;
    style?: CSSProperties;
    children: ReactNode;
}
export interface ProfileMenuProps {
    /** The signed-in user (name + email shown at the top of the menu). */
    user?: ProfileMenuUser;
    /**
     * Slug of the app you're currently in (e.g. "skipracquetball"). That app's row
     * is highlighted light-green and non-clickable. Omit on the platform apex.
     */
    currentSlug?: string;
    /** Apps to list in the switcher. Defaults to the live SkipLeague apps. */
    apps?: AppLink[];
    /**
     * Slugs of the apps THIS user has enabled (e.g. the platform's `app_slugs`).
     * When provided and non-empty, the switcher shows only those apps (the current
     * app is always kept), so every app shows the same "your apps" set without each
     * one re-implementing the filter. Omit — or pass an EMPTY array — to list every
     * app in `apps`. (Empty is treated as "show all" so super-admins, who are
     * authorized without per-app slugs, don't get an empty switcher.)
     */
    enabledSlugs?: string[];
    /** Target of the "Manage account" link. Defaults to the platform account page. */
    accountUrl?: string;
    /**
     * Target of the "SkipLeague Home" item: the platform dashboard by default
     * (`https://skipleague.com/`). Inside the iSkip app the same URL opens the
     * app's own Home screen. Pass `null` to hide the item. A relative URL (e.g.
     * `"/"` on the platform apex) is rendered through `renderLink` when given.
     */
    homeUrl?: string | null;
    /**
     * Mark "SkipLeague Home" as the current page — highlighted light-green and
     * non-clickable (the platform apex, on its dashboard).
     */
    homeIsCurrent?: boolean;
    /** Called when the user clicks "Sign out". */
    onSignOut: () => void;
    /**
     * Header tone the trigger button sits on — "dark" (default) for the apex/dark
     * headers, "light" for white headers. Only affects the button, not the menu.
     */
    tone?: "light" | "dark";
    /**
     * Render the internal "Manage account" link via your own router (e.g. React
     * Router's `<Link>`) instead of a full-page `<a href>`. App-switcher links to
     * OTHER SkipLeague apps are always plain `<a>` (cross-app navigation).
     * Example: `renderLink={({ href, ...p }) => <Link to={href} {...p} />}`.
     */
    renderLink?: (args: ProfileMenuLinkArgs) => ReactNode;
    /**
     * Mark "Manage account" as the current page — highlighted light-green and
     * non-clickable (e.g. the platform is already on /account).
     */
    accountIsCurrent?: boolean;
    /**
     * Signed-out support (platform apex): when there's no `user` AND this is
     * provided, the menu shows a single "Sign in" action instead of the
     * name / Manage-account / Sign-out items. Omit it to keep the always-signed-in
     * behavior product apps rely on.
     */
    onSignIn?: () => void;
    /** Label for the signed-out action (default "Sign in"). */
    signInLabel?: string;
    /**
     * Trigger button size in px (default 38). TopBar passes 34 so the account
     * button matches its 34px action buttons.
     */
    size?: number;
    /**
     * Where "Edit" saves the person's app order. Defaults to their SkipLeague
     * account, so every app and device shows the same order; products pass nothing.
     * Edit is hidden when there is no session token to save with (a dev bypass).
     * Pass `null` to always hide it.
     */
    appOrder?: AppOrderStore | null;
}
/**
 * The canonical SkipLeague account control: a boxed user-icon button that opens
 * a dropdown with the user's name/email, **SkipLeague Home** (the dashboard), an
 * inline two-column **app switcher** (one click to
 * jump to another SkipLeague app; the current app is highlighted and not
 * clickable; **Edit** rearranges it), **Manage account**, and **Sign out**. Also covers the platform
 * apex via `renderLink` (SPA nav), `accountIsCurrent`, and `onSignIn`
 * (signed-out state).
 *
 * Requires `@skipleague/design/tokens.css` to be imported once at the app root.
 */
export declare function ProfileMenu({ user, currentSlug, apps, enabledSlugs, accountUrl, homeUrl, homeIsCurrent, onSignOut, tone, renderLink, accountIsCurrent, onSignIn, signInLabel, size, appOrder, }: ProfileMenuProps): import("react").JSX.Element;
