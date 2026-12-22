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

test("card links suppress global anchor underline on hover and focus", () => {
  assert.match(css, /a\.card:hover[\s\S]*?text-decoration:\s*none/);
  assert.match(css, /a\.card:focus-visible[\s\S]*?text-decoration:\s*none/);
  assert.match(css, /a\.learn-card:hover[\s\S]*?text-decoration:\s*none/);
  assert.match(css, /a\.learn-card:focus-visible[\s\S]*?text-decoration:\s*none/);
  assert.match(
    css,
    /a\.card:hover\s*:is\(h2,\s*h3,\s*p,\s*span,\s*\.learn-meta,\s*\.tag-row,\s*\.tag\)[\s\S]*?text-decoration:\s*none/,
  );
  assert.match(
    css,
    /a\.learn-card:hover\s*:is\(h2,\s*h3,\s*p,\s*span,\s*\.learn-meta,\s*\.tag-row,\s*\.tag\)[\s\S]*?text-decoration:\s*none/,
  );
});