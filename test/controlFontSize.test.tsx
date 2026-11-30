import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { createElement } from "react";
import { render } from "@testing-library/react";
import { controlStyle } from "../src/styles.js";
import { ListSearch } from "../src/ListSearch.js";

// iOS WebKit magnifies the page when a focused control's text is under 16px.
describe("control font size", () => {
  const css = readFileSync(resolve(process.cwd(), "src/tokens.css"), "utf8");

  it("reads the control token, falling back to the small text size", () => {
    expect(controlStyle.fontSize).toBe("var(--skl-control-font-size, var(--skl-text-sm))");
  });

  it("gives controls that size themselves a 16px floor on touch devices only", () => {
    expect(css).toMatch(/:root\s*{[^}]*--skl-control-font-size-min:\s*0px;/);
    expect(css).toMatch(/@media \(pointer: coarse\)\s*{\s*:root\s*{[^}]*--skl-control-font-size-min:\s*16px;/);
    const { container } = render(createElement(ListSearch, { value: "", onChange: () => {}, placeholder: "Search" }));
    expect(container.querySelector("input")?.getAttribute("style")).toContain("max(var(--skl-control-font-size-min, 0px), 14px)");
  });

  it("keeps the desktop size by default and is at least 16px on touch devices", () => {
    expect(css).toMatch(/:root\s*{[^}]*--skl-control-font-size:\s*var\(--skl-text-sm\);/);
    expect(css).toMatch(/@media \(pointer: coarse\)\s*{\s*:root\s*{\s*--skl-control-font-size:\s*max\(16px, var\(--skl-text-sm\)\);/);
  });
});
