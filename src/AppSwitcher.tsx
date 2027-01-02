import {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from "react";
import { GripVertical } from "lucide-react";

import { AppBadge } from "./AppBadge.js";
import { AppLogo, appGlyphForSlug } from "./AppLogo.js";
import { arrangeApps, rememberSavedOrder, type AppOrderStore } from "./appOrder.js";
import { STATUS_DOT, type AppLifecycleStatus, type AppLink } from "./apps.js";

/** How tightly the grid is packed. Type and icon sizes are the same in all three. */
type Density = "regular" | "tight" | "single";
const DENSITIES: Density[] = ["regular", "tight", "single"];

/** How far a pointer travels before a press becomes a drag. */
const DRAG_THRESHOLD = 4;

interface Drag {
  slug: string;
  /** The order when the drag began: what Escape restores, and the DOM order until it ends. */
  before: string[];
  /** Where the lifted tile is drawn, in grid coordinates. */
  left: number;
  top: number;
  width: number;
  height: number;
}

interface AppSwitcherProps {
  apps: AppLink[];
  /** `apps` as the host passed them, before an order saved on this page. */
  hostApps: AppLink[];
  currentSlug?: string;
  /** Identifies the person, so a saved order never shows on another account's menu. */
  who: string;
  /** Where to save. `null` hides Edit. */
  store: AppOrderStore | null;
  editing: boolean;
  onEditingChange: (editing: boolean) => void;
  /** Told whether there are unsaved changes, so an outside click does not drop them. */
  onDirtyChange: (dirty: boolean) => void;
  /** Widest the menu may be, in px; a change re-fits the grid. */
  maxWidth?: number;
}

/**
 * The "Switch app" section of {@link ProfileMenu}: the person's apps in two
 * content-sized columns, read left to right then down, and an edit mode that
 * rearranges them by mouse, touch or keyboard.
 *
 * Tiles are links only outside edit mode, so nothing can launch while editing.
 */
export function AppSwitcher({
  apps,
  hostApps,
  currentSlug,
  who,
  store,
  editing,
  onEditingChange,
  onDirtyChange,
  maxWidth,
}: AppSwitcherProps) {
  const editRef = useRef<HTMLButtonElement>(null);
  const wasEditing = useRef(false);
  useEffect(() => {
    // The editor takes its own focus; give it back to Edit when it closes.
    if (wasEditing.current && !editing) editRef.current?.focus();
    wasEditing.current = editing;
  }, [editing]);

  if (editing && store) {
    return (
      <Editor
        apps={apps}
        hostApps={hostApps}
        currentSlug={currentSlug}
        who={who}
        store={store}
        onClose={() => onEditingChange(false)}
        onDirtyChange={onDirtyChange}
        maxWidth={maxWidth}
      />
    );
  }

  return (
    <>
      <div style={headingRow}>
        <span style={headingText}>Switch app</span>
        {store && apps.length > 1 && (
          <button ref={editRef} type="button" role="menuitem" aria-label="Edit app order" onClick={() => onEditingChange(true)} style={textButton}>
            Edit
          </button>
        )}
      </div>
      <Launcher apps={apps} currentSlug={currentSlug} maxWidth={maxWidth} />
    </>
  );
}

// --- Normal mode -------------------------------------------------------------

function Launcher({ apps, currentSlug, maxWidth }: { apps: AppLink[]; currentSlug?: string; maxWidth?: number }) {
  const scroller = useRef<HTMLDivElement>(null);
  const [density, tighten] = useDensity(`${maxWidth}|${apps.map((a) => a.name).join()}|${currentSlug}`);
  useLayoutEffect(() => {
    const el = scroller.current;
    if (el && el.scrollWidth > el.clientWidth) tighten();
  });

  return (
    <div ref={scroller} role="none" style={scrollerStyle}>
      <div role="none" style={gridStyle(density, apps.length, false)}>
        {apps.map((a) => {
          const style = { ...tileStyle, padding: `0.55rem ${density === "regular" ? 8 : 5}px`, gap: density === "regular" ? 8 : 6 };
          // The app you're in: light-green highlight, not clickable.
          return a.slug === currentSlug ? (
            <div key={a.slug} aria-current="page" style={{ ...style, ...currentStyle }}>
              <TileContent app={a} gap={style.gap} />
            </div>
          ) : (
            <a key={a.slug} href={a.url} role="menuitem" style={style}>
              <TileContent app={a} gap={style.gap} />
            </a>
          );
        })}
      </div>
    </div>
  );
}

// --- Edit mode ---------------------------------------------------------------

function Editor({
  apps,
  hostApps,
  currentSlug,
  who,
  store,
  onClose,
  onDirtyChange,
  maxWidth,
}: {
  apps: AppLink[];
  hostApps: AppLink[];
  currentSlug?: string;
  who: string;
  store: AppOrderStore;
  onClose: () => void;
  onDirtyChange: (dirty: boolean) => void;
  maxWidth?: number;
}) {
  const [draft, setDraft] = useState(() => apps.map((a) => a.slug));
  // Reset was the last thing done: Done then clears the saved order, so this
  // person follows later changes to the default instead of freezing today's.
  const [isReset, setIsReset] = useState(false);
  const [busy, setBusy] = useState<"saving" | "resetting" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [announcement, setAnnouncement] = useState("");
  const [drag, setDrag] = useState<Drag | null>(null);
  /** The app the keyboard is holding, and the order to put back on Escape. */
  const [held, setHeld] = useState<{ slug: string; before: string[]; wasReset: boolean } | null>(null);
  const [scrolls, setScrolls] = useState(false);

  const hintId = useId();
  const scroller = useRef<HTMLDivElement>(null);
  const grid = useRef<HTMLDivElement>(null);
  const tiles = useRef(new Map<string, HTMLDivElement>());
  const endDrag = useRef<((restore: boolean) => void) | null>(null);
  const alive = useRef(true);

  const ordered = arrangeApps(apps, draft);
  const order = ordered.map((a) => a.slug);
  const nameOf = (slug: string) => apps.find((a) => a.slug === slug)?.name ?? slug;
  const dirty = isReset || order.join() !== apps.map((a) => a.slug).join();

  const [density, tighten] = useDensity(`${maxWidth}|${apps.map((a) => a.name).join()}`);
  const columns = density === "single" ? 1 : 2;

  useEffect(() => onDirtyChange(dirty), [dirty, onDirtyChange]);
  useEffect(() => {
    alive.current = true;
    tiles.current.get(order[0])?.focus({ preventScroll: true });
    return () => {
      alive.current = false;
      endDrag.current?.(false);
      onDirtyChange(false);
    };
    // Once, on entering edit mode.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useLayoutEffect(() => {
    const box = scroller.current;
    if (!box) return;
    // Fit for the WORST arrangement (the two widest apps side by side), so the
    // grid never changes its column count in the middle of a drag.
    const widths = [...tiles.current.values()].map(naturalWidth).sort((a, b) => b - a);
    const { columnGap, side } = GRID_SPACING.edit[density === "regular" ? "regular" : "tight"];
    if (box.clientWidth > 0 && columns === 2 && (widths[0] ?? 0) + (widths[1] ?? 0) + columnGap + side * 2 > (maxWidth ?? Infinity) - 2) {
      tighten();
    }
    setScrolls(box.scrollHeight > box.clientHeight + 1);
  });
  useSlide(tiles, order, drag?.slug ?? null);

  function reorder(next: string[], reset = false) {
    setDraft(next);
    setIsReset(reset);
    setError(null);
  }

  // Escape backs out one step at a time: the drag, then the held app, then edit
  // mode. Captured on the document so the menu's own Escape (close) never sees it.
  const onEscape = useRef(() => {});
  onEscape.current = () => {
    if (busy === "saving") return;
    if (endDrag.current) return endDrag.current(true);
    if (held) {
      reorder(held.before, held.wasReset);
      setHeld(null);
      setAnnouncement(`${nameOf(held.slug)} put back.`);
      return;
    }
    onClose();
  };
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      e.stopPropagation();
      e.preventDefault();
      onEscape.current();
    };
    document.addEventListener("keydown", onKey, true);
    return () => document.removeEventListener("keydown", onKey, true);
  }, []);

  function onPointerDown(e: ReactPointerEvent<HTMLDivElement>, slug: string) {
    if (busy || endDrag.current || (e.pointerType === "mouse" && e.button !== 0)) return;
    const tile = e.currentTarget;
    const { pointerId, clientX: startX, clientY: startY } = e;
    const before = order;
    const wasReset = isReset;
    // Slot centers as they stand now. Columns are content-sized, so they shift as
    // tiles move; aiming at live positions could make a tile flicker between two.
    const slots = before.map((s) => {
      const el = tiles.current.get(s)!;
      return { x: el.offsetLeft + el.offsetWidth / 2, y: el.offsetTop + el.offsetHeight / 2 };
    });
    const grab = { x: startX - tile.getBoundingClientRect().left, y: startY - tile.getBoundingClientRect().top };
    const size = { width: tile.offsetWidth, height: tile.offsetHeight };
    let lifted = false;
    let at = before.indexOf(slug);
    let pointer = { x: startX, y: startY };
    let frame = 0;

    const place = () => {
      const g = grid.current;
      if (!g) return;
      const box = g.getBoundingClientRect();
      const x = pointer.x - box.left;
      const y = pointer.y - box.top;
      const clamp = (v: number, max: number) => Math.min(Math.max(v, 0), Math.max(max, 0));
      setDrag({
        slug,
        before,
        ...size,
        left: clamp(x - grab.x, g.offsetWidth - size.width),
        top: clamp(y - grab.y, g.offsetHeight - size.height),
      });
      const distance = (i: number) => (slots[i].x - x) ** 2 + (slots[i].y - y) ** 2;
      const nearest = slots.reduce((best, _, i) => (distance(i) < distance(best) ? i : best), at);
      if (nearest !== at) {
        at = nearest;
        reorder(move(before, slug, at));
      }
    };
    // A list taller than the menu scrolls while the tile is held near its edge.
    const autoScroll = () => {
      const s = scroller.current;
      if (s && s.scrollHeight > s.clientHeight) {
        const box = s.getBoundingClientRect();
        const step = pointer.y < box.top + 24 ? -5 : pointer.y > box.bottom - 24 ? 5 : 0;
        if (step) {
          s.scrollTop += step;
          place();
        }
      }
      frame = requestAnimationFrame(autoScroll);
    };
    const onMove = (ev: PointerEvent) => {
      if (ev.pointerId !== pointerId) return;
      pointer = { x: ev.clientX, y: ev.clientY };
      if (!lifted) {
        if (Math.hypot(pointer.x - startX, pointer.y - startY) < DRAG_THRESHOLD) return;
        lifted = true;
        setHeld(null);
        tile.setPointerCapture?.(pointerId);
        frame = requestAnimationFrame(autoScroll);
      }
      ev.preventDefault();
      place();
    };
    const finish = (restore: boolean) => {
      endDrag.current = null;
      cancelAnimationFrame(frame);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onCancel);
      if (!alive.current || !lifted) return;
      setDrag(null);
      if (restore) reorder(before, wasReset);
      setAnnouncement(restore ? `${nameOf(slug)} put back.` : `${nameOf(slug)} moved to position ${at + 1} of ${before.length}.`);
    };
    const onUp = (ev: PointerEvent) => ev.pointerId === pointerId && finish(false);
    // The browser took the gesture over (a scroll, a system swipe).
    const onCancel = (ev: PointerEvent) => ev.pointerId === pointerId && finish(true);
    endDrag.current = finish;
    window.addEventListener("pointermove", onMove, { passive: false });
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onCancel);
  }

  function onTileKeyDown(e: ReactKeyboardEvent<HTMLDivElement>, slug: string) {
    if (busy || drag) return;
    const index = order.indexOf(slug);
    const position = (i: number) => `position ${i + 1} of ${order.length}`;
    if (e.key === " " || e.key === "Enter") {
      e.preventDefault();
      if (held?.slug === slug) {
        setHeld(null);
        setAnnouncement(`${nameOf(slug)} dropped at ${position(index)}.`);
      } else {
        setHeld({ slug, before: order, wasReset: isReset });
        setAnnouncement(`${nameOf(slug)} picked up at ${position(index)}. Use the arrow keys to move it.`);
      }
      return;
    }
    const to = arrowTarget(e.key, index, order.length, columns);
    if (to === null) return;
    e.preventDefault();
    if (to === index) return;
    if (held?.slug === slug) {
      reorder(move(order, slug, to));
      setAnnouncement(`${nameOf(slug)}, ${position(to)}.`);
    } else {
      tiles.current.get(order[to])?.focus();
    }
  }
  // Moving a node in the DOM can drop its focus; the held tile keeps it.
  useLayoutEffect(() => {
    if (held) tiles.current.get(held.slug)?.focus();
  }, [held, draft]);

  async function onReset() {
    if (busy) return;
    setHeld(null);
    setError(null);
    setBusy("resetting");
    try {
      const slugs = await store.loadDefault();
      if (!alive.current) return;
      setDraft(slugs);
      setIsReset(true);
      setAnnouncement("Default order restored. Choose Done to save it.");
    } catch {
      if (alive.current) setError("The default order could not be loaded. Try again.");
    } finally {
      if (alive.current) setBusy(null);
    }
  }

  async function onDone() {
    if (busy) return;
    if (!dirty) return onClose();
    setHeld(null);
    setError(null);
    setBusy("saving");
    try {
      const slugs = await store.save(isReset ? null : order);
      rememberSavedOrder(who, hostApps, slugs);
      if (alive.current) onClose();
    } catch {
      if (!alive.current) return;
      setBusy(null);
      setError("Your order was not saved. Try again.");
    }
  }

  const dragged = drag && apps.find((a) => a.slug === drag.slug);
  // While dragging, the DOM keeps the starting order and CSS `order` does the
  // moving: re-inserting the pressed node would end a touch mid-gesture.
  const rendered = drag ? arrangeApps(apps, drag.before) : ordered;

  return (
    <>
      <div style={headingRow}>
        <span style={headingText}>Switch app</span>
        <span style={{ display: "inline-flex", gap: 14 }}>
          <button type="button" onClick={onClose} disabled={busy === "saving"} style={{ ...textButton, color: "var(--skl-color-text-muted)" }}>
            Cancel
          </button>
          <button type="button" onClick={onDone} disabled={busy !== null} style={{ ...textButton, opacity: busy ? 0.6 : 1 }}>
            {busy === "saving" ? "Saving" : "Done"}
          </button>
        </span>
      </div>
      <div style={{ ...ownWidth, ...noteStyle }}>Drag apps to rearrange.</div>
      <div id={hintId} style={visuallyHidden}>
        With a keyboard, press Space to pick up an app, the arrow keys to move it, and Space again to drop it.
      </div>

      <div ref={scroller} style={scrollerStyle}>
        <div ref={grid} role="list" aria-label="Your apps" aria-describedby={hintId} style={gridStyle(density, apps.length, true)}>
          {rendered.map((a) => {
            const isHeld = held?.slug === a.slug;
            const isDragged = drag?.slug === a.slug;
            return (
              <div key={a.slug} role="listitem" style={{ order: order.indexOf(a.slug), display: "flex", minWidth: 0 }}>
                <div
                  ref={(el) => {
                    if (el) tiles.current.set(a.slug, el);
                    else tiles.current.delete(a.slug);
                  }}
                  role="button"
                  tabIndex={0}
                  aria-pressed={isHeld}
                  aria-label={a.status && a.status !== "live" ? `${a.name}, ${STATUS_DOT[a.status].label}` : a.name}
                  onPointerDown={(e) => onPointerDown(e, a.slug)}
                  onKeyDown={(e) => onTileKeyDown(e, a.slug)}
                  onContextMenu={(e) => e.preventDefault()}
                  style={{
                    ...editTileStyle(density, a.slug === currentSlug),
                    // A list that fits never needs to scroll, so a drag may start
                    // anywhere on a tile. One that scrolls keeps vertical swipes.
                    touchAction: scrolls ? "pan-y" : "none",
                    ...(isHeld ? liftedStyle : null),
                    ...(isDragged ? { opacity: 0.35, borderStyle: "dashed" } : null),
                  }}
                >
                  <EditTileContent app={a} density={density} />
                </div>
              </div>
            );
          })}
          {drag && dragged && (
            <div
              aria-hidden
              data-testid="lifted-app"
              style={{
                ...editTileStyle(density, dragged.slug === currentSlug),
                ...liftedStyle,
                position: "absolute",
                left: drag.left,
                top: drag.top,
                width: drag.width,
                height: drag.height,
                zIndex: 1,
                pointerEvents: "none",
              }}
            >
              <EditTileContent app={dragged} density={density} />
            </div>
          )}
        </div>
      </div>

      {error && (
        <div role="alert" style={{ ...ownWidth, ...noteStyle, color: "#b91c1c" }}>
          {error}
        </div>
      )}
      <div style={{ padding: "0 0.25rem" }}>
        <button type="button" onClick={onReset} disabled={busy !== null} style={{ ...textButton, margin: 0, fontWeight: 400, color: "var(--skl-color-text-muted)" }}>
          Reset to default order
        </button>
      </div>
      <div role="status" style={visuallyHidden}>
        {announcement}
      </div>
    </>
  );
}

// --- Pieces ------------------------------------------------------------------

function TileContent({ app, gap }: { app: AppLink; gap: number }) {
  // Per-app glyph when one exists; letter badge otherwise.
  const glyph = appGlyphForSlug(app.slug);
  return (
    <>
      <span style={{ display: "flex", alignItems: "center", gap, whiteSpace: "nowrap" }}>
        {glyph ? <AppLogo app={glyph} size={22} /> : <AppBadge name={app.name} />}
        {app.name}
      </span>
      <StatusDot status={app.status} />
    </>
  );
}

function EditTileContent({ app, density }: { app: AppLink; density: Density }): ReactNode {
  return (
    <>
      <GripVertical
        aria-hidden
        size={14}
        // The handle always drags, even where the rest of the tile scrolls. Its
        // padding makes it a full-height target without widening the tile.
        style={{ flex: "0 0 auto", boxSizing: "content-box", padding: "12px 6px", margin: "-12px -6px", color: "var(--skl-color-text-faint)", touchAction: "none" }}
      />
      <span style={{ display: "flex", flex: "1 1 auto", alignItems: "center", justifyContent: "space-between" }}>
        <TileContent app={app} gap={density === "regular" ? 7 : 5} />
      </span>
    </>
  );
}

/**
 * The lifecycle dot at the right edge of an app's tile. Renders nothing for a Live
 * app (or one whose status the caller didn't supply), so a user who can only reach
 * Live apps, i.e. almost everyone, sees a switcher with no dots at all. `title` +
 * `aria-label` carry the status in words: at 8px, hue alone is exactly what
 * red-green color blindness loses.
 */
function StatusDot({ status }: { status?: AppLifecycleStatus }) {
  if (!status || status === "live") return null;
  const { color, label } = STATUS_DOT[status];
  const isOutline = status === "in_development";
  return (
    <span
      role="img"
      aria-label={label}
      title={label}
      style={{
        width: 8,
        height: 8,
        boxSizing: "border-box",
        borderRadius: 999,
        flex: "0 0 auto",
        marginLeft: 6,
        background: isOutline ? "transparent" : color,
        border: isOutline ? `1.5px solid ${color}` : "none",
      }}
    />
  );
}

// --- Behaviour helpers -------------------------------------------------------

function move(order: readonly string[], slug: string, to: number): string[] {
  const next = order.filter((s) => s !== slug);
  next.splice(to, 0, slug);
  return next;
}

/** Where an arrow key leads in a row-major grid; the same index when it is at the edge, `null` for other keys. */
function arrowTarget(key: string, index: number, count: number, columns: number): number | null {
  const last = count - 1;
  switch (key) {
    case "ArrowLeft":
      return Math.max(index - 1, 0);
    case "ArrowRight":
      return Math.min(index + 1, last);
    case "ArrowUp":
      return index - columns >= 0 ? index - columns : index;
    case "ArrowDown":
      if (index + columns <= last) return index + columns;
      // Above the gap in a short last row: the last app is the nearest below.
      return Math.floor(last / columns) > Math.floor(index / columns) ? last : index;
    case "Home":
      return 0;
    case "End":
      return last;
    default:
      return null;
  }
}

/**
 * The density that fits, starting over whenever `key` changes. The caller measures
 * after layout and calls the second value when the grid is too wide.
 */
function useDensity(key: string): [Density, () => void] {
  const [state, setState] = useState({ key, level: 0 });
  const level = state.key === key ? state.level : 0;
  const tighten = () => {
    if (level < DENSITIES.length - 1) setState({ key, level: level + 1 });
  };
  return [DENSITIES[level], tighten];
}

/** A tile's width before the grid stretches it to its column. */
function naturalWidth(tile: HTMLElement): number {
  // The name and its dot sit at opposite ends of this group; the rest is slack.
  const group = tile.querySelector<HTMLElement>("span > span")?.parentElement;
  if (!group) return 0;
  const used = Array.from(group.children).reduce((w, el) => w + (el as HTMLElement).offsetWidth + (parseFloat(getComputedStyle(el).marginLeft) || 0), 0);
  return tile.offsetWidth - group.offsetWidth + used;
}

/** Slide tiles to their new places instead of jumping. */
function useSlide(tiles: { current: Map<string, HTMLDivElement> }, order: string[], skip: string | null) {
  const last = useRef(new Map<string, { x: number; y: number }>());
  const key = order.join();
  useLayoutEffect(() => {
    const still = typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const next = new Map<string, { x: number; y: number }>();
    tiles.current.forEach((el, slug) => {
      const now = { x: el.offsetLeft, y: el.offsetTop };
      next.set(slug, now);
      const was = last.current.get(slug);
      if (still || slug === skip || !was || (was.x === now.x && was.y === now.y) || typeof el.animate !== "function") return;
      el.animate([{ transform: `translate(${was.x - now.x}px, ${was.y - now.y}px)` }, { transform: "none" }], { duration: 160, easing: "ease-out" });
    });
    last.current = next;
  }, [key, skip, tiles]);
}

// --- Styles ------------------------------------------------------------------

const GRID_SPACING = {
  normal: { regular: { columnGap: 4, rowGap: 0, side: 4 }, tight: { columnGap: 0, rowGap: 0, side: 3 } },
  edit: { regular: { columnGap: 6, rowGap: 6, side: 8 }, tight: { columnGap: 4, rowGap: 6, side: 4 } },
};

function gridStyle(density: Density, count: number, editing: boolean): CSSProperties {
  const { columnGap, rowGap, side } = GRID_SPACING[editing ? "edit" : "normal"][density === "regular" ? "regular" : "tight"];
  return {
    position: "relative",
    display: "grid",
    // `auto`, not `1fr`: each column is as wide as its own widest app. They only
    // share out extra room when something else makes the menu wider than both.
    gridTemplateColumns: density === "single" || count < 2 ? "auto" : "auto auto",
    columnGap,
    rowGap,
    padding: editing ? `2px ${side}px 4px` : `0 ${side}px`,
  };
}

/** Takes the space between the fixed parts of the menu, and scrolls when that is not enough. */
const scrollerStyle: CSSProperties = { flex: "0 1 auto", minHeight: 88, overflowX: "hidden", overflowY: "auto", overscrollBehavior: "contain" };

const tileStyle: CSSProperties = {
  display: "flex",
  alignItems: "center",
  justifyContent: "space-between",
  boxSizing: "border-box",
  borderRadius: "var(--skl-radius-md)",
  fontSize: "var(--skl-text-sm)",
  color: "var(--skl-color-text)",
  textDecoration: "none",
  whiteSpace: "nowrap",
};

const currentStyle: CSSProperties = {
  fontWeight: 600,
  background: "var(--skl-color-current-bg)",
  color: "var(--skl-color-current-text)",
  cursor: "default",
};

function editTileStyle(density: Density, current: boolean): CSSProperties {
  return {
    ...tileStyle,
    ...(current ? currentStyle : { background: "var(--skl-color-surface)" }),
    flex: "1 1 auto",
    gap: density === "regular" ? 5 : 3,
    padding: `0.4rem ${density === "regular" ? 6 : 4}px`,
    border: "1px solid var(--skl-color-border)",
    cursor: "grab",
    outlineOffset: -1,
    userSelect: "none",
    WebkitUserSelect: "none",
    WebkitTouchCallout: "none",
  };
}

const liftedStyle: CSSProperties = {
  borderColor: "var(--skl-color-brand)",
  boxShadow: "0 6px 18px rgba(2, 6, 23, 0.18)",
  cursor: "grabbing",
};

const headingRow: CSSProperties = {
  display: "flex",
  alignItems: "center",
  justifyContent: "space-between",
  gap: "0.75rem",
  flex: "0 0 auto",
  padding: "0.5rem 0.75rem 0.25rem",
};

const headingText: CSSProperties = {
  fontSize: "var(--skl-text-2xs)",
  fontWeight: 600,
  color: "var(--skl-color-text-faint)",
  textTransform: "uppercase",
  letterSpacing: 0.5,
  whiteSpace: "nowrap",
};

/** A word that acts. The negative margin gives it a finger-sized target without a taller row. */
const textButton: CSSProperties = {
  margin: "-0.5rem -0.5rem",
  padding: "0.5rem 0.5rem",
  minWidth: 0,
  minHeight: 32,
  background: "none",
  border: "none",
  borderRadius: "var(--skl-radius-md)",
  fontFamily: "inherit",
  fontSize: "var(--skl-text-xs)",
  fontWeight: 600,
  lineHeight: 1.3,
  color: "var(--skl-color-brand)",
  whiteSpace: "nowrap",
  cursor: "pointer",
};

const noteStyle: CSSProperties = { flex: "0 0 auto", padding: "0 0.75rem 0.35rem", fontSize: "var(--skl-text-xs)", color: "var(--skl-color-text-muted)" };

/** Text that wraps to the menu's width instead of setting it. */
export const ownWidth: CSSProperties = { width: 0, minWidth: "100%", boxSizing: "border-box", overflowWrap: "anywhere" };

const visuallyHidden: CSSProperties = {
  position: "absolute",
  width: 1,
  height: 1,
  margin: -1,
  padding: 0,
  overflow: "hidden",
  clipPath: "inset(50%)",
  whiteSpace: "nowrap",
  border: 0,
};
