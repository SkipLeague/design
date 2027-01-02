import { jsx as _jsx, Fragment as _Fragment, jsxs as _jsxs } from "react/jsx-runtime";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { CircleUser, House, LogIn, LogOut, RotateCw, Settings } from "lucide-react";
import { getHost } from "./host.js";
import { platformAppOrder, useSavedOrder } from "./appOrder.js";
import { AppSwitcher, ownWidth } from "./AppSwitcher.js";
import { SKIPLEAGUE_ACCOUNT_URL, SKIPLEAGUE_APPS, SKIPLEAGUE_HOME_URL } from "./apps.js";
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
export function ProfileMenu({ user, currentSlug, apps = SKIPLEAGUE_APPS, enabledSlugs, accountUrl = SKIPLEAGUE_ACCOUNT_URL, homeUrl = SKIPLEAGUE_HOME_URL, homeIsCurrent = false, onSignOut, tone = "dark", renderLink, accountIsCurrent = false, onSignIn, signInLabel = "Sign in", size = 38, appOrder = platformAppOrder, }) {
    const [open, setOpen] = useState(false);
    const [hover, setHover] = useState(false);
    const [editing, setEditing] = useState(false);
    const dirty = useRef(false);
    const onDirtyChange = useCallback((value) => {
        dirty.current = value;
    }, []);
    const ref = useRef(null);
    const bounds = useMenuBounds(open, ref);
    useEffect(() => {
        if (!open)
            return;
        const onDocClick = (e) => {
            // A stray click must not throw away an arrangement: Done or Cancel decides.
            if (dirty.current)
                return;
            if (ref.current && !ref.current.contains(e.target))
                setOpen(false);
        };
        const onKey = (e) => {
            if (e.key === "Escape")
                setOpen(false);
        };
        document.addEventListener("mousedown", onDocClick);
        document.addEventListener("keydown", onKey);
        return () => {
            document.removeEventListener("mousedown", onDocClick);
            document.removeEventListener("keydown", onKey);
        };
    }, [open]);
    useEffect(() => {
        if (!open)
            setEditing(false);
    }, [open]);
    const who = user?.email ?? user?.displayName ?? "";
    const orderedApps = useSavedOrder(who, apps);
    // Show only the apps this user has enabled (always keeping the current app),
    // when the caller passes the user's enabled slugs. Otherwise list every app.
    const visibleApps = enabledSlugs && enabledSlugs.length > 0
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
    const label = signedIn ? user.displayName || user.email || "Account" : "Account";
    const brand = tone === "light" ? "var(--skl-color-brand)" : "var(--skl-color-brand-bright)";
    const idleIcon = tone === "light" ? "#334155" : "#e2e8f0";
    const idleBorder = tone === "light" ? "var(--skl-color-border)" : "rgba(255,255,255,0.18)";
    const boxBg = tone === "light" ? "#ffffff" : "rgba(255,255,255,0.06)";
    const active = open || hover;
    const accountLabel = (_jsxs(_Fragment, { children: [_jsx(Settings, { size: 15 }), " Manage account"] }));
    const accountItem = accountIsCurrent ? (_jsx("div", { "aria-current": "page", style: { ...itemStyle, fontWeight: 600, background: "var(--skl-color-current-bg)", color: "var(--skl-color-current-text)", cursor: "default" }, children: accountLabel })) : renderLink ? (renderLink({ href: accountUrl, role: itemRole, style: itemStyle, children: accountLabel })) : (_jsx("a", { href: accountUrl, role: itemRole, style: itemStyle, children: accountLabel }));
    // "SkipLeague Home" (MyEcosystem D2): the way back to the dashboard from any
    // product. A plain <a> to the apex in products (cross-origin); only a
    // relative URL, i.e. a page inside the app rendering the menu, goes through
    // renderLink, since renderLink is for in-app routing.
    const homeLabel = (_jsxs(_Fragment, { children: [_jsx(House, { size: 15 }), " SkipLeague Home"] }));
    const homeItem = homeUrl == null ? null : homeIsCurrent ? (_jsx("div", { "aria-current": "page", style: { ...itemStyle, fontWeight: 600, background: "var(--skl-color-current-bg)", color: "var(--skl-color-current-text)", cursor: "default" }, children: homeLabel })) : renderLink && isInAppPath(homeUrl) ? (renderLink({ href: homeUrl, role: itemRole, style: itemStyle, children: homeLabel })) : (_jsx("a", { href: homeUrl, role: itemRole, style: itemStyle, children: homeLabel }));
    return (_jsxs("div", { ref: ref, style: { position: "relative", fontFamily: "var(--skl-font-sans)" }, children: [_jsx("button", { onClick: () => setOpen((o) => !o), onMouseEnter: () => setHover(true), onMouseLeave: () => setHover(false), "aria-haspopup": "menu", "aria-expanded": open, "aria-label": "Account", title: label, style: {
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
                }, children: _jsx(CircleUser, { size: Math.round(size * 0.58) }) }), open && (_jsx("div", { role: editing ? "dialog" : "menu", "aria-label": editing ? "Rearrange apps" : undefined, style: { ...menuStyle, ...(bounds && { maxWidth: bounds.maxWidth, maxHeight: bounds.maxHeight }) }, children: showSignedOut ? (_jsxs(_Fragment, { children: [_jsx("div", { style: { padding: "0.5rem 0.75rem", borderBottom: "1px solid var(--skl-color-border)" }, children: _jsx("div", { style: { fontWeight: 600, fontSize: "var(--skl-text-sm)", color: "var(--skl-color-text)" }, children: "Not signed in" }) }), _jsxs("button", { role: "menuitem", onClick: onSignIn, style: { ...itemStyle, width: "100%", textAlign: "left", background: "none", border: "none", cursor: "pointer" }, children: [_jsx(LogIn, { size: 15 }), " ", signInLabel] })] })) : (_jsxs(_Fragment, { children: [_jsxs("div", { style: { flex: "0 0 auto", padding: "0.5rem 0.75rem", borderBottom: "1px solid var(--skl-color-border)", ...(visibleApps.length > 0 && ownWidth) }, children: [_jsx("div", { style: { fontWeight: 600, fontSize: "var(--skl-text-sm)", color: "var(--skl-color-text)" }, children: label }), user?.email && _jsx("div", { style: { fontSize: "var(--skl-text-xs)", color: "var(--skl-color-text-muted)" }, children: user.email })] }), homeItem && (_jsxs(_Fragment, { children: [_jsx("div", { style: { height: "0.25rem" } }), homeItem, visibleApps.length > 0 && _jsx("div", { style: divider })] })), visibleApps.length > 0 && (_jsx(AppSwitcher, { apps: visibleApps, hostApps: apps, currentSlug: currentSlug, who: who, store: canReorder ? appOrder : null, editing: editing, onEditingChange: setEditing, onDirtyChange: onDirtyChange, maxWidth: bounds?.maxWidth })), _jsx("div", { style: divider }), accountItem, showReload && (_jsxs("button", { type: "button", role: itemRole, onClick: () => window.location.reload(), style: { ...itemStyle, width: "100%", textAlign: "left", background: "none", border: "none", cursor: "pointer" }, children: [_jsx(RotateCw, { size: 15 }), " Reload page"] })), _jsx("div", { style: divider }), _jsxs("button", { role: itemRole, onClick: onSignOut, style: { ...itemStyle, width: "100%", textAlign: "left", background: "none", border: "none", cursor: "pointer" }, children: [_jsx(LogOut, { size: 15 }), " Sign out"] })] })) }))] }));
}
/** A same-origin path like "/" or "/account" (not "//host", which is another site). */
function isInAppPath(url) {
    return url.startsWith("/") && !url.startsWith("//") && !url.startsWith("/\\");
}
/** Kept clear between the menu and the edges of the window, in px. */
const EDGE_GAP = 8;
/**
 * How big the open menu may get before it would leave the window: it hangs from
 * the button's right edge, so that sets both limits. `null` until measured.
 */
function useMenuBounds(open, anchor) {
    const [bounds, setBounds] = useState(null);
    useLayoutEffect(() => {
        if (!open)
            return;
        const measure = () => {
            const box = anchor.current?.getBoundingClientRect();
            if (!box || box.width === 0)
                return; // not laid out (jsdom)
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
const menuStyle = {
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
const itemStyle = {
    display: "flex",
    flex: "0 0 auto",
    alignItems: "center",
    gap: "0.5rem",
    padding: "0.55rem 0.75rem",
    fontSize: "var(--skl-text-sm)",
    color: "var(--skl-color-text)",
    textDecoration: "none",
};
const divider = {
    flex: "0 0 auto",
    borderTop: "1px solid var(--skl-color-border)",
    margin: "0.25rem 0",
};
