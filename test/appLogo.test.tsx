import { describe, it, expect } from "vitest";
import { render } from "@testing-library/react";

import { AppLogo, appGlyphForSlug, APP_GLYPHS } from "../src/AppLogo";

describe("appGlyphForSlug", () => {
  it("maps platform slugs to glyphs by dropping the skip prefix", () => {
    expect(appGlyphForSlug("skiplists")).toBe("lists");
    expect(appGlyphForSlug("skipracquetball")).toBe("racquetball");
    expect(appGlyphForSlug("SkipGifts")).toBe("gifts"); // case-insensitive
    expect(appGlyphForSlug("skipcalendar")).toBe("calendar");
    expect(appGlyphForSlug("skipprints")).toBe("prints");
    expect(appGlyphForSlug("skiphome")).toBe("home");
    expect(appGlyphForSlug("skipsupport")).toBe("support");
    expect(appGlyphForSlug("skiptask")).toBe("task");
    expect(appGlyphForSlug("skiphub")).toBe("hub");
    expect(appGlyphForSlug("skipyesterday")).toBe("yesterday");
  });

  it("returns null for slugs with no glyph", () => {
    expect(appGlyphForSlug("skipevolve")).toBeNull();
    expect(appGlyphForSlug("whatever")).toBeNull();
  });
});

describe("AppLogo", () => {
  it("renders an svg glyph for every registered app", () => {
    for (const app of APP_GLYPHS) {
      const { container, unmount } = render(<AppLogo app={app} />);
      expect(container.querySelector("svg")).toBeTruthy();
      unmount();
    }
  });

  it("draws something for every registered app", () => {
    for (const app of APP_GLYPHS) {
      const { container, unmount } = render(<AppLogo app={app} />);
      expect(container.querySelectorAll("svg path, svg rect, svg circle").length).toBeGreaterThan(0);
      unmount();
    }
  });

  it("sizes the badge from the size prop", () => {
    const { container } = render(<AppLogo app="lists" size={48} />);
    const badge = container.firstElementChild as HTMLElement;
    expect(badge.style.width).toBe("48px");
    expect(badge.style.height).toBe("48px");
  });

  it("uses the thinner line only for the detailed glyphs", () => {
    const thin: string[] = [];
    for (const app of APP_GLYPHS) {
      const { container, unmount } = render(<AppLogo app={app} />);
      const width = container.querySelector("svg")!.getAttribute("stroke-width");
      if (width === "1.7") thin.push(app);
      else expect(width).toBe("2.2");
      unmount();
    }
    expect(thin.sort()).toEqual(["calendar", "contacts", "gifts", "home", "hub", "prints", "task", "trips"]);
  });

  it("gives each SkipPrints logo its own filament gradient", () => {
    const { container } = render(
      <>
        <AppLogo app="prints" />
        <AppLogo app="prints" />
      </>
    );
    const ids = [...container.querySelectorAll("linearGradient")].map((g) => g.id);
    expect(ids).toHaveLength(2);
    expect(new Set(ids).size).toBe(2);
    for (const id of ids) {
      expect(id).toMatch(/^[\w-]+$/);
      expect(container.querySelector(`path[stroke="url(#${id})"]`)).toBeInTheDocument();
    }
  });
});
