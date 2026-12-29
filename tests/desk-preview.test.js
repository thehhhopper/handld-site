const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const path = require("node:path");
const test = require("node:test");

const ROOT = path.join(__dirname, "..");
const html = readFileSync(path.join(ROOT, "index.html"), "utf8");
const css = readFileSync(path.join(ROOT, "assets/desk-preview.css"), "utf8");

test("collapsed desk previews mirror the app rail chrome", () => {
  const collapsed = html.split('class="rail rail-collapsed"');
  assert.equal(collapsed.length - 1, 2);
  for (const chunk of collapsed.slice(1)) {
    const rail = chunk.slice(0, chunk.indexOf("</nav>"));
    assert.match(rail, /rail-collapse/);
    assert.match(rail, /rail-add/);
    assert.match(rail, /rail-bell-glyph/);
    assert.match(rail, /rail-menu-glyph/);
    assert.match(rail, /r="5"/);
    assert.match(rail, /icon-disc/);
    assert.doesNotMatch(rail, /r="12"/);
  }
  assert.match(css, /rail-bell-glyph/);
  assert.match(css, /rail-footer \.rail-icon-btn:has\(\.rail-menu-glyph\)/);
  assert.match(css, /exchange-row\.is-desk:has\(\.line:empty\)/);
  assert.match(html, /id="terminal-reply"><strong>Handled\.<\/strong>/);
});
