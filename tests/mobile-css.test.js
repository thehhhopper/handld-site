const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const path = require("node:path");
const test = require("node:test");

const css = readFileSync(path.join(__dirname, "../assets/site.css"), "utf8");

test("site.css defines mobile tap and form sizing tokens", () => {
  assert.match(css, /--tap-min:\s*44px/);
  assert.match(css, /font-size:\s*16px/);
  assert.match(css, /100dvh/);
  assert.match(css, /safe-area-inset/);
  assert.match(css, /overflow-x:\s*clip/);
});

test("interactive controls use minimum tap height", () => {
  for (const rule of [".btn-nav {", ".theme-toggle {", "footer .cols a", ".nav-toggle {"]) {
    assert.ok(css.includes(rule), `expected rule block for ${rule}`);
  }
  assert.ok(css.includes("min-height: var(--tap-min)"), "tap min-height utility");
});

test("learn and tool cards never underline on hover or focus", () => {
  assert.match(css, /a\.learn-card:hover/);
  assert.match(css, /a\.learn-card:focus-visible/);
  assert.match(css, /a\.card:hover/);
  assert.match(css, /a\.card:focus-visible/);
  const hoverBlock = css.slice(css.indexOf("a.card,\na.learn-card,"));
  assert.match(hoverBlock, /text-decoration:\s*none/);
});