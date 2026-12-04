import type { CSSProperties, ReactNode } from "react";

/** A SkipLeague app's logo glyph (monoline, drawn on the brand tile). */
export type AppGlyph =
  | "lists"
  | "racquetball"
  | "trips"
  | "gifts"
  | "reading"
  | "today"
  | "guide"
  | "flow"
  | "contacts"
  | "calendar";

/** Every app that has a glyph, for slug→glyph resolution and fallbacks. */
export const APP_GLYPHS: readonly AppGlyph[] = [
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
];

/**
 * Resolve a platform app slug (e.g. `"skipracquetball"`) to its {@link AppGlyph}
 * by dropping the `skip` prefix, or `null` when no glyph exists for it (so a
 * caller can fall back to a letter {@link AppBadge}). Case-insensitive.
 */
export function appGlyphForSlug(slug: string): AppGlyph | null {
  const key = slug.replace(/^skip/i, "").toLowerCase();
  return (APP_GLYPHS as readonly string[]).includes(key) ? (key as AppGlyph) : null;
}

// Exact 24×24 glyph paths (design_handoff_app_glyphs — the finalized round that
// fixed racquetball, trips, and flow and added the guide mark). `color` only
// matters for filled sub-shapes (e.g. the racquetball ball), which are filled
// rather than stroked.
function glyphPaths(app: AppGlyph, color: string): ReactNode {
  switch (app) {
    case "lists":
      // Checklist ticks.
      return (
        <>
          <path d="M3.5 7l1.8 1.8L8.5 5.6" />
          <path d="M12.5 7H20.5" />
          <path d="M3.5 16l1.8 1.8L8.5 14.6" />
          <path d="M12.5 16.5H20.5" />
        </>
      );
    case "racquetball":
      // Racquet (teardrop head + handle rotated 40°) with a filled ball.
      return (
        <>
          <g transform="rotate(40 10 9)">
            <path d="M10 3C13.2 3 14.8 5.6 14.8 8.4C14.8 11.4 12.6 13.6 10 15.6C7.4 13.6 5.2 11.4 5.2 8.4C5.2 5.6 6.8 3 10 3Z" />
            <path d="M10 15.6L10 21" />
          </g>
          <circle cx="17.8" cy="17" r="2.3" fill={color} stroke="none" />
        </>
      );
    case "trips":
      // Hard-shell suitcase: top handle and two clasps on the body.
      return (
        <>
          <rect x="3.5" y="8" width="17" height="11.5" rx="2.2" />
          <path d="M8.5 8V6.2a1.6 1.6 0 0 1 1.6-1.6h3.8a1.6 1.6 0 0 1 1.6 1.6V8" />
          <path d="M9.5 12.4h1.8" />
          <path d="M12.7 12.4h1.8" />
        </>
      );
    case "gifts":
      // Gift box: body, lid band, vertical ribbon, and a two-loop bow.
      return (
        <>
          <path d="M4 11h16v8.5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1z" />
          <path d="M3 7.5h18v3.5H3z" />
          <path d="M12 7.5v13" />
          <path d="M12 7.5C11 5.2 7.6 4.6 7.6 6.5C7.6 7.7 9.7 8 12 7.5z" />
          <path d="M12 7.5C13 5.2 16.4 4.6 16.4 6.5C16.4 7.7 14.3 8 12 7.5z" />
        </>
      );
    case "reading":
      // Open book: two pages meeting at a center spine.
      return (
        <>
          <path d="M12 6.6C9.8 5.1 6.4 4.8 4 5.4v12.8c2.4-.6 5.8-.3 8 1.2 2.2-1.5 5.6-1.8 8-1.2V5.4c-2.4-.6-5.8-.3-8 1.2z" />
          <path d="M12 6.6v12.8" />
        </>
      );
    case "today":
      // Sun = "today" / the day.
      return (
        <>
          <circle cx="12" cy="12" r="4" />
          <path d="M12 2.4v2.2" />
          <path d="M12 19.4v2.2" />
          <path d="M4.6 4.6l1.6 1.6" />
          <path d="M17.8 17.8l1.6 1.6" />
          <path d="M2.4 12h2.2" />
          <path d="M19.4 12h2.2" />
          <path d="M6.2 17.8l-1.6 1.6" />
          <path d="M17.8 6.2l1.6-1.6" />
        </>
      );
    case "calendar":
      // Calendar page: binding rings, header rule, and a few filled days.
      return (
        <>
          <rect x="3.5" y="5" width="17" height="15.5" rx="2.2" />
          <path d="M3.5 9.6h17" />
          <path d="M8 3v4" />
          <path d="M16 3v4" />
          <circle cx="8" cy="13.6" r="1.05" fill={color} stroke="none" />
          <circle cx="12" cy="13.6" r="1.05" fill={color} stroke="none" />
          <circle cx="16" cy="13.6" r="1.05" fill={color} stroke="none" />
          <circle cx="8" cy="17.2" r="1.05" fill={color} stroke="none" />
          <circle cx="12" cy="17.2" r="1.05" fill={color} stroke="none" />
        </>
      );
    case "guide":
      // Folded map.
      return (
        <>
          <path d="M9 4L3 6.4v13.6L9 17.6l6 2.4 6-2.4V6L15 8.4z" />
          <path d="M9 4v13.6" />
          <path d="M15 8.4V20" />
        </>
      );
    case "flow":
      // Two rounded cards linked by an elbow connector — orchestration
      // ("when X happens, do Y").
      return (
        <>
          <rect x="3.5" y="4.5" width="7" height="6" rx="1.6" />
          <rect x="13.5" y="13" width="7" height="6" rx="1.6" />
          <path d="M10.5 7.5h2.5a2 2 0 0 1 2 2v3.5" />
        </>
      );
    case "contacts":
      // Card stack: a front contact card (avatar head + shoulders + two detail
      // lines) overlapping a second card peeking behind it. Draw order matters —
      // back card first so the front card overlaps it. Keep all six paths at every
      // size; the shoulders arc is the piece most easily dropped when scaling down.
      return (
        <>
          <path d="M6.5 5.2V5a2 2 0 0 1 2-2H19a2 2 0 0 1 2 2v8.3" />
          <rect x="3" y="8" width="15.5" height="12.5" rx="2.2" />
          <circle cx="8" cy="12.7" r="1.9" />
          <path d="M5.4 17.5c.4-1.7 4.8-1.7 5.2 0" />
          <path d="M13 12h3" />
          <path d="M13 15.5h3" />
        </>
      );
  }
}

/**
 * The per-app logo mark — a brand-green rounded tile holding a white monoline
 * glyph. Replaces the single-letter {@link AppBadge}; gives each SkipLeague app a
 * distinct mark for the top bar, app switcher, and home screens.
 */
export function AppLogo({
  app,
  size = 28,
  bg = "var(--skl-color-brand)",
  glyph = "#ffffff",
}: {
  app: AppGlyph;
  size?: number;
  bg?: string;
  glyph?: string;
}) {
  const inner = Math.round(size * 0.84);
  const style: CSSProperties = {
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
  return (
    <span style={style} aria-hidden>
      <svg
        width={inner}
        height={inner}
        viewBox="0 0 24 24"
        fill="none"
        stroke={glyph}
        strokeWidth={2.2}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {glyphPaths(app, glyph)}
      </svg>
    </span>
  );
}
