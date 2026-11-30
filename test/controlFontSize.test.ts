import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { controlStyle } from "../src/styles.js";

// iOS WebKit magnifies the page when a focused control's text is under 16px.
describe("control font size", () => {
  const css = readFileSync(resolve(process.cwd(), "src/tokens.css"), "utf8");

  it("reads the control token, falling back to the small text size", () => {
    expect(controlStyle.fontSize).toBe("var(--skl-control-font-size, var(--skl-text-sm))");
  });

  it("keeps the desktop size by default and is at least 16px on touch devices", () => {
    expect(css).toMatch(/:root\s*{[^}]*--skl-control-font-size:\s*var\(--skl-text-sm\);/);
    expect(css).toMatch(/@media \(pointer: coarse\)\s*{\s*:root\s*{\s*--skl-control-font-size:\s*max\(16px, var\(--skl-text-sm\)\);/);
  });
});
