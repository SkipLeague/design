import { jsx as _jsx, Fragment as _Fragment, jsxs as _jsxs } from "react/jsx-runtime";
import { useId } from "react";
/** Every app that has a glyph, for slug→glyph resolution and fallbacks. */
export const APP_GLYPHS = [
    "lists",
    "racquetball",
    "trips",
    "gifts",
    "reading",
    "today",
    "guide",
    "flow",
    "contacts",
    "calendar",
    "prints",
    "home",
    "support",
    "task",
    "hub",
    "yesterday",
];
/**
 * Resolve a platform app slug (e.g. `"skipracquetball"`) to its {@link AppGlyph}
 * by dropping the `skip` prefix, or `null` when no glyph exists for it (so a
 * caller can fall back to a letter {@link AppBadge}). Case-insensitive.
 */
export function appGlyphForSlug(slug) {
    const key = slug.replace(/^skip/i, "").toLowerCase();
    return APP_GLYPHS.includes(key) ? key : null;
}
/** Line weight for most glyphs, in the 24×24 grid. */
const STROKE = 2.2;
/**
 * Glyphs with small interior detail take a thinner line. At the regular weight
 * their gaps (the contact's face, the gift bow, the suitcase clasps, the hub's
 * spokes) fill in.
 */
const FINE_STROKE = 1.7;
const FINE_GLYPHS = new Set([
    "calendar",
    "contacts",
    "gifts",
    "home",
    "hub",
    "prints",
    "task",
    "trips",
]);
// SkipPrints is the one glyph with color inside it. The cube faces stay darker
// than brand mint on purpose: white edges on mint are only 1.5:1.
const PRINTS_FACE_LIGHT = "#2ba596"; // 3:1 with the white edges
const PRINTS_FACE_DARK = "#0a4f49"; // 9.4:1 with the white edges
const PRINTS_FILAMENT = "#5eead4"; // --skl-color-brand-bright
// Exact 24×24 glyph paths (design_handoff_app_glyphs — the finalized round that
// fixed racquetball, trips, and flow and added the guide mark). `color` only
// matters for filled sub-shapes (e.g. the racquetball ball), which are filled
// rather than stroked. `gradientId` must be unique per rendered logo: two logos on
// one page sharing an id would resolve to whichever came first, and lose the fill
// if that one is hidden or removed.
function glyphPaths(app, color, gradientId) {
    switch (app) {
        case "lists":
            // Checklist ticks.
            return (_jsxs(_Fragment, { children: [_jsx("path", { d: "M3.5 7l1.8 1.8L8.5 5.6" }), _jsx("path", { d: "M12.5 7H20.5" }), _jsx("path", { d: "M3.5 16l1.8 1.8L8.5 14.6" }), _jsx("path", { d: "M12.5 16.5H20.5" })] }));
        case "racquetball":
            // Racquet (teardrop head + handle rotated 40°) with a filled ball. Placed by
            // eye: centering its outer edges pushes the ball into the tile's corner.
            return (_jsxs("g", { transform: "translate(.4 .4)", children: [_jsxs("g", { transform: "rotate(40 10 9)", children: [_jsx("path", { d: "M10 3C13.2 3 14.8 5.6 14.8 8.4C14.8 11.4 12.6 13.6 10 15.6C7.4 13.6 5.2 11.4 5.2 8.4C5.2 5.6 6.8 3 10 3Z" }), _jsx("path", { d: "M10 15.6L10 21" })] }), _jsx("circle", { cx: "17.8", cy: "17", r: "2.3", fill: color, stroke: "none" })] }));
        case "trips":
            // Hard-shell suitcase: top handle and two clasps on the body.
            return (_jsxs(_Fragment, { children: [_jsx("rect", { x: "3.5", y: "8", width: "17", height: "11.5", rx: "2.2" }), _jsx("path", { d: "M8.5 8V6.2a1.6 1.6 0 0 1 1.6-1.6h3.8a1.6 1.6 0 0 1 1.6 1.6V8" }), _jsx("path", { d: "M8 12.6h1.6" }), _jsx("path", { d: "M14.4 12.6h1.6" })] }));
        case "gifts":
            // Gift box: body, lid band, vertical ribbon, and a bow with two open loops.
            return (_jsxs("g", { transform: "translate(0 -.2)", children: [_jsx("path", { d: "M4 11h16v8.5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1z" }), _jsx("path", { d: "M3 7.5h18v3.5H3z" }), _jsx("path", { d: "M12 7.5v13" }), _jsx("path", { d: "M12 7.5C11.2 4.6 9.6 3.2 8.1 3.6C6.3 4.1 6.6 7.5 9 7.5z" }), _jsx("path", { d: "M12 7.5C12.8 4.6 14.4 3.2 15.9 3.6C17.7 4.1 17.4 7.5 15 7.5z" })] }));
        case "reading":
            // Open book: two pages meeting at a center spine.
            return (_jsxs(_Fragment, { children: [_jsx("path", { d: "M12 6.6C9.8 5.1 6.4 4.8 4 5.4v12.8c2.4-.6 5.8-.3 8 1.2 2.2-1.5 5.6-1.8 8-1.2V5.4c-2.4-.6-5.8-.3-8 1.2z" }), _jsx("path", { d: "M12 6.6v12.8" })] }));
        case "today":
            // Sun = "today" / the day.
            return (_jsxs(_Fragment, { children: [_jsx("circle", { cx: "12", cy: "12", r: "4" }), _jsx("path", { d: "M12 2.4v2.2" }), _jsx("path", { d: "M12 19.4v2.2" }), _jsx("path", { d: "M4.6 4.6l1.6 1.6" }), _jsx("path", { d: "M17.8 17.8l1.6 1.6" }), _jsx("path", { d: "M2.4 12h2.2" }), _jsx("path", { d: "M19.4 12h2.2" }), _jsx("path", { d: "M6.2 17.8l-1.6 1.6" }), _jsx("path", { d: "M17.8 6.2l1.6-1.6" })] }));
        case "calendar":
            // Calendar page: binding rings, header rule, and one marked day. One solid
            // day rather than a grid of dots, which blur together at top-bar size.
            return (_jsxs(_Fragment, { children: [_jsx("rect", { x: "3.5", y: "5", width: "17", height: "15.5", rx: "2.2" }), _jsx("path", { d: "M3.5 9.6h17" }), _jsx("path", { d: "M8 3v4" }), _jsx("path", { d: "M16 3v4" }), _jsx("rect", { x: "12.6", y: "12.6", width: "4.6", height: "4.6", rx: "1.2", fill: color, stroke: "none" })] }));
        case "guide":
            // Folded map.
            return (_jsxs(_Fragment, { children: [_jsx("path", { d: "M9 4L3 6.4v13.6L9 17.6l6 2.4 6-2.4V6L15 8.4z" }), _jsx("path", { d: "M9 4v13.6" }), _jsx("path", { d: "M15 8.4V20" })] }));
        case "flow":
            // Two rounded cards linked by an elbow connector — orchestration
            // ("when X happens, do Y").
            return (_jsxs(_Fragment, { children: [_jsx("rect", { x: "3.5", y: "4.5", width: "7", height: "6", rx: "1.6" }), _jsx("rect", { x: "13.5", y: "13", width: "7", height: "6", rx: "1.6" }), _jsx("path", { d: "M10.5 7.5h2.5a2 2 0 0 1 2 2v3.5" })] }));
        case "contacts":
            // Card stack: a front contact card (avatar head + shoulders + two detail
            // lines) overlapping a second card peeking behind it. Draw order matters —
            // back card first so the front card overlaps it. Keep all six paths at every
            // size; the shoulders arc is the piece most easily dropped when scaling down.
            return (_jsxs(_Fragment, { children: [_jsx("path", { d: "M6.5 5.2V5a2 2 0 0 1 2-2H19a2 2 0 0 1 2 2v8.3" }), _jsx("rect", { x: "3", y: "8", width: "15.5", height: "12.5", rx: "2.2" }), _jsx("circle", { cx: "8", cy: "12.7", r: "1.9" }), _jsx("path", { d: "M5.4 17.5c.4-1.7 4.8-1.7 5.2 0" }), _jsx("path", { d: "M13 12h3" }), _jsx("path", { d: "M13 15.5h3" })] }));
        case "prints":
            // 3D printer finishing a cube: the filament leaves the nozzle mint and has
            // turned white by the time it is the cube's back edge. Draw order matters:
            // faces first, so the edges cover their borders.
            return (_jsxs(_Fragment, { children: [_jsx("defs", { children: _jsxs("linearGradient", { id: gradientId, gradientUnits: "userSpaceOnUse", x1: "12", y1: "6", x2: "6.2", y2: "11", children: [_jsx("stop", { offset: ".15", stopColor: PRINTS_FILAMENT }), _jsx("stop", { offset: "1", stopColor: color })] }) }), _jsx("path", { d: "M5.5 11.45L12 14.7V21.3L5.5 18.05z", fill: PRINTS_FACE_LIGHT, stroke: "none" }), _jsx("path", { d: "M18.5 11.45L12 14.7V21.3L18.5 18.05z", fill: PRINTS_FACE_DARK, stroke: "none" }), _jsx("path", { d: "M5.5 11.45V18.05L12 21.3L18.5 18.05V11.45L14.34 9.37", strokeLinecap: "butt" }), _jsx("path", { d: "M5.5 11.45L12 14.7L18.5 11.45" }), _jsx("path", { d: "M12 14.7V21.3" }), _jsx("path", { d: "M12 6C12 8.1 11.5 8.45 8.75 9.83L5.5 11.45", stroke: `url(#${gradientId})`, strokeLinecap: "butt" }), _jsx("path", { d: "M5.5 11.45v.01" }), _jsxs("g", { fill: color, stroke: "none", children: [_jsx("rect", { x: "8.4", y: "1.6", width: "7.2", height: "2.7", rx: ".8" }), _jsx("rect", { x: "1.8", y: "2.15", width: "5.8", height: "1.6", rx: ".8" }), _jsx("rect", { x: "16.4", y: "2.15", width: "5.8", height: "1.6", rx: ".8" }), _jsx("path", { d: "M10.2 4.75h3.6l-.45.8a.5.5 0 0 1-.45.25h-1.8a.5.5 0 0 1-.45-.25z" })] })] }));
        case "home":
            // Roof over shelves: a home and what is kept in it. The roof overhangs the
            // body and does not touch it.
            return (_jsxs(_Fragment, { children: [_jsx("path", { d: "M3 10.2L12 3.4l9 6.8" }), _jsx("rect", { x: "5.5", y: "11", width: "13", height: "9.5", rx: "1.6" }), _jsx("path", { d: "M5.5 15.7h13" }), _jsx("path", { d: "M12 11v9.5" })] }));
        case "support":
            // Question mark in a circle. The dot is a zero-length round-capped stroke.
            return (_jsxs(_Fragment, { children: [_jsx("circle", { cx: "12", cy: "12", r: "8.8" }), _jsx("path", { d: "M9.3 9.4a2.8 2.8 0 1 1 4.2 2.4c-.9.5-1.5 1.1-1.5 2.1" }), _jsx("path", { d: "M12 17.2v.01" })] }));
        case "task":
            // Clipboard with a check. The board's outline is open behind the clip.
            return (_jsxs(_Fragment, { children: [_jsx("path", { d: "M9 5H7a2 2 0 0 0-2 2v11.5a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2" }), _jsx("rect", { x: "9", y: "3", width: "6", height: "3.8", rx: "1.4" }), _jsx("path", { d: "M8.8 13.6l2.2 2.2 4.2-4.4" })] }));
        case "hub":
            // Hub and spokes: one center with six apps around it. The outer dots are
            // filled, so they hold at top-bar size where six small rings would close up.
            return (_jsxs(_Fragment, { children: [_jsx("circle", { cx: "12", cy: "12", r: "2.8" }), _jsx("path", { d: "M12 9.2V5.4" }), _jsx("path", { d: "M14.4 10.6l3.3-1.9" }), _jsx("path", { d: "M14.4 13.4l3.3 1.9" }), _jsx("path", { d: "M12 14.8v3.8" }), _jsx("path", { d: "M9.6 13.4l-3.3 1.9" }), _jsx("path", { d: "M9.6 10.6L6.3 8.7" }), _jsxs("g", { fill: color, stroke: "none", children: [_jsx("circle", { cx: "12", cy: "3.6", r: "1.7" }), _jsx("circle", { cx: "19.3", cy: "7.8", r: "1.7" }), _jsx("circle", { cx: "19.3", cy: "16.2", r: "1.7" }), _jsx("circle", { cx: "12", cy: "20.4", r: "1.7" }), _jsx("circle", { cx: "4.7", cy: "16.2", r: "1.7" }), _jsx("circle", { cx: "4.7", cy: "7.8", r: "1.7" })] })] }));
        case "yesterday":
            // Setting sun: the SkipToday sun half below the horizon, with one line of
            // reflection under it.
            return (_jsxs(_Fragment, { children: [_jsx("path", { d: "M2.8 16.5h18.4" }), _jsx("path", { d: "M7.4 16.5a4.6 4.6 0 0 1 9.2 0" }), _jsx("path", { d: "M12 6v2.4" }), _jsx("path", { d: "M5 9.5l1.7 1.7" }), _jsx("path", { d: "M19 9.5l-1.7 1.7" }), _jsx("path", { d: "M8 20.3h8" })] }));
    }
}
/**
 * The per-app logo mark — a brand-green rounded tile holding a white monoline
 * glyph. Replaces the single-letter {@link AppBadge}; gives each SkipLeague app a
 * distinct mark for the top bar, app switcher, and home screens.
 */
export function AppLogo({ app, size = 28, bg = "var(--skl-color-brand)", glyph = "#ffffff", }) {
    // useId output contains ":" (React 18), which is not safe inside url(#...).
    const gradientId = `skl-filament-${useId().replace(/[^\w-]/g, "")}`;
    const inner = Math.round(size * 0.84);
    const style = {
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        width: size,
        height: size,
        borderRadius: Math.round(size * 0.32),
        background: bg,
        boxShadow: "0 1px 2px rgba(2,6,23,0.18)",
        flexShrink: 0,
    };
    return (_jsx("span", { style: style, "aria-hidden": true, children: _jsx("svg", { width: inner, height: inner, viewBox: "0 0 24 24", fill: "none", stroke: glyph, strokeWidth: FINE_GLYPHS.has(app) ? FINE_STROKE : STROKE, strokeLinecap: "round", strokeLinejoin: "round", children: glyphPaths(app, glyph, gradientId) }) }));
}
