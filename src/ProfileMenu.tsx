import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { CircleUser, House, LogIn, LogOut, RotateCw, Settings } from "lucide-react";
import { getHost } from "./host.js";
import { platformAppOrder, useSavedOrder, type AppOrderStore } from "./appOrder.js";
import { AppSwitcher, ownWidth } from "./AppSwitcher.js";
import { SKIPLEAGUE_ACCOUNT_URL, SKIPLEAGUE_APPS, SKIPLEAGUE_HOME_URL, type AppLink } from "./apps.js";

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
export function ProfileMenu({
  user,
  currentSlug,
  apps = SKIPLEAGUE_APPS,
  enabledSlugs,
  accountUrl = SKIPLEAGUE_ACCOUNT_URL,
  homeUrl = SKIPLEAGUE_HOME_URL,
  homeIsCurrent = false,
  onSignOut,
  tone = "dark",
  renderLink,
  accountIsCurrent = false,
  onSignIn,
  signInLabel = "Sign in",
  size = 38,
  appOrder = platformAppOrder,
}: ProfileMenuProps) {
  const [open, setOpen] = useState(false);
  const [hover, setHover] = useState(false);
  const [editing, setEditing] = useState(false);
  const dirty = useRef(false);
  const onDirtyChange = useCallback((value: boolean) => {
    dirty.current = value;
  }, []);
  const ref = useRef<HTMLDivElement>(null);
  const bounds = useMenuBounds(open, ref);

  useEffect(() => {
    if (!open) return;
    const onDocClick = (e: MouseEvent) => {
      // A stray click must not throw away an arrangement: Done or Cancel decides.
      if (dirty.current) return;
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onDocClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDocClick);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);
  useEffect(() => {
    if (!open) setEditing(false);
  }, [open]);

  const who = user?.email ?? user?.displayName ?? "";
  const orderedApps = useSavedOrder(who, apps);

  // Show only the apps this user has enabled (always keeping the current app),
  // when the caller passes the user's enabled slugs. Otherwise list every app.
  const visibleApps =
    enabledSlugs && enabledSlugs.length > 0
      ? orderedApps.filter((a) => a.slug === currentSlug || enabledSlugs.includes(a.slug))
      : orderedApps;

  const showReload = !!currentSlug && getHost().kind === "skipleague-ios";
  const signedIn = !!(user?.displayName || user?.email);
  const canReorder = open && signedIn && !!appOrder?.available();
  // Edit mode is a form, not a menu: its tiles are not menu items.
  const itemRole = editing ? undefined : "menuitem";
  // Signed-out menu only when a sign-in handler is supplied — otherwise keep the
  // existing always-signed-in behavior product apps depend on.
  const showSignedOut = !signedIn && !!onSignIn;

  const label = signedIn ? user!.displayName || user!.email || "Account" : "Account";
  const brand = tone === "light" ? "var(--skl-color-brand)" : "var(--skl-color-brand-bright)";
  const idleIcon = tone === "light" ? "#334155" : "#e2e8f0";
  const idleBorder = tone === "light" ? "var(--skl-color-border)" : "rgba(255,255,255,0.18)";
  const boxBg = tone === "light" ? "#ffffff" : "rgba(255,255,255,0.06)";
  const active = open || hover;

  const accountLabel = (
    <>
      <Settings size={15} /> Manage account
    </>
  );
  const accountItem = accountIsCurrent ? (
    <div aria-current="page" style={{ ...itemStyle, fontWeight: 600, background: "var(--skl-color-current-bg)", color: "var(--skl-color-current-text)", cursor: "default" }}>
      {accountLabel}
    </div>
  ) : renderLink ? (
    renderLink({ href: accountUrl, role: itemRole, style: itemStyle, children: accountLabel })
  ) : (
    <a href={accountUrl} role={itemRole} style={itemStyle}>
      {accountLabel}
    </a>
  );

  // "SkipLeague Home" (MyEcosystem D2): the way back to the dashboard from any
  // product. A plain <a> to the apex in products (cross-origin); only a
  // relative URL, i.e. a page inside the app rendering the menu, goes through
  // renderLink, since renderLink is for in-app routing.
  const homeLabel = (
    <>
      <House size={15} /> SkipLeague Home
    </>
  );
  const homeItem =
    homeUrl == null ? null : homeIsCurrent ? (
      <div aria-current="page" style={{ ...itemStyle, fontWeight: 600, background: "var(--skl-color-current-bg)", color: "var(--skl-color-current-text)", cursor: "default" }}>
        {homeLabel}
      </div>
    ) : renderLink && isInAppPath(homeUrl) ? (
      renderLink({ href: homeUrl, role: itemRole, style: itemStyle, children: homeLabel })
    ) : (
      <a href={homeUrl} role={itemRole} style={itemStyle}>
        {homeLabel}
      </a>
    );

  return (
    <div ref={ref} style={{ position: "relative", fontFamily: "var(--skl-font-sans)" }}>
      <button
        onClick={() => setOpen((o) => !o)}
        onMouseEnter={() => setHover(true)}
        onMouseLeave={() => setHover(false)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label="Account"
        title={label}
        style={{
          display: "inline-flex",
          alignItems: "center",
          justifyContent: "center",
          // Explicit padding:0 — a host app's global `button { padding }` would
          // otherwise collapse this fixed-size box's content area (border-box)
          // and shrink the icon to a dot.
          padding: 0,
          // Exact square, locked against a host app's global min-height /
          // min-width button rules (they made it 34x40 on SkipLists phones).
          width: size,
          height: size,
          minWidth: size,
          minHeight: size,
          maxHeight: size,
          boxSizing: "border-box",
          borderRadius: "var(--skl-radius-control)",
          cursor: "pointer",
          border: `1px solid ${active ? brand : idleBorder}`,
          background: boxBg,
          color: active ? brand : idleIcon,
          transition: "border-color 0.15s, color 0.15s",
        }}
      >
        <CircleUser size={Math.round(size * 0.58)} />
      </button>

      {open && (
        <div
          role={editing ? "dialog" : "menu"}
          aria-label={editing ? "Rearrange apps" : undefined}
          style={{ ...menuStyle, ...(bounds && { maxWidth: bounds.maxWidth, maxHeight: bounds.maxHeight }) }}
        >
          {showSignedOut ? (
            <>
              <div style={{ padding: "0.5rem 0.75rem", borderBottom: "1px solid var(--skl-color-border)" }}>
                <div style={{ fontWeight: 600, fontSize: "var(--skl-text-sm)", color: "var(--skl-color-text)" }}>Not signed in</div>
              </div>
              <button
                role="menuitem"
                onClick={onSignIn}
                style={{ ...itemStyle, width: "100%", textAlign: "left", background: "none", border: "none", cursor: "pointer" }}
              >
                <LogIn size={15} /> {signInLabel}
              </button>
            </>
          ) : (
            <>
              <div style={{ flex: "0 0 auto", padding: "0.5rem 0.75rem", borderBottom: "1px solid var(--skl-color-border)", ...(visibleApps.length > 0 && ownWidth) }}>
                <div style={{ fontWeight: 600, fontSize: "var(--skl-text-sm)", color: "var(--skl-color-text)" }}>{label}</div>
                {user?.email && <div style={{ fontSize: "var(--skl-text-xs)", color: "var(--skl-color-text-muted)" }}>{user.email}</div>}
              </div>

              {homeItem && (
                <>
                  <div style={{ height: "0.25rem" }} />
                  {homeItem}
                  {/* The divider before "Manage account" already follows when
                      there is no switcher; don't stack two. */}
                  {visibleApps.length > 0 && <div style={divider} />}
                </>
              )}

              {/* Switcher only when there are apps to switch to — pass apps={[]} to
                  hide it entirely (e.g. dev mode, or a single-app deployment). */}
              {visibleApps.length > 0 && (
                <AppSwitcher
                  apps={visibleApps}
                  hostApps={apps}
                  currentSlug={currentSlug}
                  who={who}
                  store={canReorder ? appOrder : null}
                  editing={editing}
                  onEditingChange={setEditing}
                  onDirtyChange={onDirtyChange}
                  maxWidth={bounds?.maxWidth}
                />
              )}

              <div style={divider} />
              {accountItem}
              {showReload && (
                <button
                  type="button"
                  role={itemRole}
                  onClick={() => window.location.reload()}
                  style={{ ...itemStyle, width: "100%", textAlign: "left", background: "none", border: "none", cursor: "pointer" }}
                >
                  <RotateCw size={15} /> Reload page
                </button>
              )}
              <div style={divider} />
              <button
                role={itemRole}
                onClick={onSignOut}
                style={{ ...itemStyle, width: "100%", textAlign: "left", background: "none", border: "none", cursor: "pointer" }}
              >
                <LogOut size={15} /> Sign out
              </button>
            </>
          )}
        </div>
      )}
    </div>
  );
}

/** A same-origin path like "/" or "/account" (not "//host", which is another site). */
function isInAppPath(url: string): boolean {
  return url.startsWith("/") && !url.startsWith("//") && !url.startsWith("/\\");
}

/** Kept clear between the menu and the edges of the window, in px. */
const EDGE_GAP = 8;

/**
 * How big the open menu may get before it would leave the window: it hangs from
 * the button's right edge, so that sets both limits. `null` until measured.
 */
function useMenuBounds(open: boolean, anchor: { current: HTMLElement | null }) {
  const [bounds, setBounds] = useState<{ maxWidth: number; maxHeight: number } | null>(null);
  useLayoutEffect(() => {
    if (!open) return;
    const measure = () => {
      const box = anchor.current?.getBoundingClientRect();
      if (!box || box.width === 0) return; // not laid out (jsdom)
      setBounds({
        maxWidth: Math.max(Math.floor(box.right) - EDGE_GAP, 200),
        maxHeight: Math.max(Math.floor(window.innerHeight - box.bottom) - MENU_DROP - EDGE_GAP, 240),
      });
    };
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [open, anchor]);
  return bounds;
}

const MENU_DROP = 8;

const menuStyle: CSSProperties = {
  position: "absolute",
  right: 0,
  top: `calc(100% + ${MENU_DROP}px)`,
  // As wide as its widest row and no wider. Only the app list scrolls when the
  // window is short, so the account actions below it stay in reach; the menu
  // itself scrolls only if even those do not fit.
  display: "flex",
  flexDirection: "column",
  width: "max-content",
  minWidth: 200,
  background: "var(--skl-color-surface)",
  border: "1px solid var(--skl-color-border)",
  borderRadius: "var(--skl-radius-panel)",
  boxShadow: "var(--skl-shadow-menu)",
  boxSizing: "border-box",
  overflowX: "hidden",
  overflowY: "auto",
  zIndex: 50,
};

const itemStyle: CSSProperties = {
  display: "flex",
  flex: "0 0 auto",
  alignItems: "center",
  gap: "0.5rem",
  padding: "0.55rem 0.75rem",
  fontSize: "var(--skl-text-sm)",
  color: "var(--skl-color-text)",
  textDecoration: "none",
};

const divider: CSSProperties = {
  flex: "0 0 auto",
  borderTop: "1px solid var(--skl-color-border)",
  margin: "0.25rem 0",
};
