const assert = require("node:assert/strict");
const { readFileSync, readdirSync, statSync } = require("node:fs");
const path = require("node:path");
const test = require("node:test");

const ROOT = path.join(__dirname, "..");

function walk(dir, acc = []) {
  for (const name of readdirSync(dir)) {
    if (name === ".git" || name === "node_modules") continue;
    const full = path.join(dir, name);
    const st = statSync(full);
    if (st.isDirectory()) walk(full, acc);
    else acc.push(full);
  }
  return acc;
}

const TEXT_EXT = new Set([".html", ".txt", ".xml", ".css", ".js", ".md", ".json"]);

test("marketing CTAs route to app early access with UTM params", () => {
  const html = readFileSync(path.join(ROOT, "index.html"), "utf8");
  assert.match(
    html,
    /href="https:\/\/app\.handld\.xyz\/early-access\?utm_source=handld_site&amp;utm_medium=cta&amp;utm_campaign=early_access"/,
  );
  assert.doesNotMatch(html, /formsubmit\.co/i);
  assert.doesNotMatch(html, /data-open-access/);
  assert.doesNotMatch(html, /<dialog class="access"/);
  const siteJs = readFileSync(path.join(ROOT, "assets/site.js"), "utf8");
  assert.doesNotMatch(siteJs, /formsubmit\.co/i);
});

test("marketing copy has no coming soon phrasing", () => {
  const files = walk(ROOT).filter((f) => TEXT_EXT.has(path.extname(f)));
  const marketing = files.filter((f) => {
    const rel = path.relative(ROOT, f);
    return (
      rel === "index.html" ||
      rel === "llms.txt" ||
      rel === "llms-full.txt" ||
      rel.startsWith("learn/") ||
      rel.startsWith("faq/") ||
      rel.startsWith("tools/") ||
      rel.startsWith("contact/")
    );
  });
  for (const file of marketing) {
    const text = readFileSync(file, "utf8");
    assert.equal(/\bcoming soon\b/i.test(text), false, `${file} uses coming soon`);
  }
});

test("added marketing copy has no em dashes or venue wording", () => {
  const files = walk(ROOT).filter((f) => TEXT_EXT.has(path.extname(f)));
  const marketing = files.filter((f) => {
    const rel = path.relative(ROOT, f);
    return (
      rel === "index.html" ||
      rel === "llms.txt" ||
      rel === "llms-full.txt" ||
      rel === "robots.txt" ||
      rel === "sitemap.xml" ||
      rel.startsWith("learn/") ||
      rel.startsWith("faq/") ||
      rel.startsWith("tools/") ||
      rel.startsWith("contact/")
    );
  });
  for (const file of marketing) {
    const text = readFileSync(file, "utf8");
    assert.equal(text.includes("\u2014"), false, `${file} has an em dash`);
    assert.equal(text.includes("\u2013"), false, `${file} has an en dash`);
    const lower = text.toLowerCase();
    assert.equal(lower.includes("&md" + "ash;"), false, `${file} has an em dash entity`);
    assert.equal(lower.includes("&nd" + "ash;"), false, `${file} has an en dash entity`);
    assert.equal(/\bvenue\b/i.test(text), false, `${file} uses venue`);
    const founderFirst = String.fromCharCode(77, 105, 99, 104, 97, 101, 108);
    assert.equal(
      new RegExp(`\\b${founderFirst}\\b`).test(text),
      false,
      `${file} uses the founder first name`,
    );
  }
});

test("learn guides are long-form and sitemap lists them", () => {
  const sitemap = readFileSync(path.join(ROOT, "sitemap.xml"), "utf8");
  const learnRoot = path.join(ROOT, "learn");
  for (const name of readdirSync(learnRoot)) {
    const page = path.join(learnRoot, name, "index.html");
    try {
      statSync(page);
    } catch {
      continue;
    }
    const html = readFileSync(page, "utf8");
    const text = html.replace(/<script[\s\S]*?<\/script>/g, " ").replace(/<[^>]+>/g, " ");
    const words = text.trim().split(/\s+/).filter(Boolean);
    assert.ok(words.length >= 800, `${name} has ${words.length} words`);
    assert.ok(words.length <= 1600, `${name} has ${words.length} words`);
    assert.match(html, /application\/ld\+json/);
    assert.match(html, /BreadcrumbList/);
    assert.match(sitemap, new RegExp(`https://handld.xyz/learn/${name}/`));
  }
});

test("robots.txt allows search and AI bots and points at the sitemap", () => {
  const robots = readFileSync(path.join(ROOT, "robots.txt"), "utf8");
  for (const bot of [
    "GPTBot",
    "OAI-SearchBot",
    "ChatGPT-User",
    "ClaudeBot",
    "PerplexityBot",
    "Google-Extended",
    "Applebot-Extended",
  ]) {
    assert.match(robots, new RegExp(`User-agent: ${bot}`));
  }
  assert.match(robots, /Sitemap: https:\/\/handld.xyz\/sitemap.xml/);
});

test("homepage UX and copy pins from security review", () => {
  const html = readFileSync(path.join(ROOT, "index.html"), "utf8");
  assert.equal(/\barmed\b/i.test(html), false, "homepage must not show ARMED status");
  assert.equal(html.includes("london-open"), false);
  assert.equal(html.includes("perps-base"), false);
  assert.equal(html.includes("challenge-buffer"), false);
  assert.equal(html.includes("On Hyperliquid the desk signs"), false);
  assert.equal(html.toLowerCase().includes("prop line is gone"), false);
  assert.match(html, /class="compare-table"/);
  assert.match(html, /rail-row-rules/);
  assert.match(html, /Main Desk/);
  assert.match(html, /Swing Accounts/);
  assert.match(html, /desk-preview/);
  assert.match(html, /composer-pill/);
  assert.match(html, /data-tier-rulesets="desk">3</);
  assert.match(html, /data-tier-groups="desk"[^>]*>No</);
  assert.doesNotMatch(html, /Tighten rules instantly/i);
  assert.equal(html.includes("Prop Challenges"), false);
  assert.equal(html.includes("Crypto Perps"), false);
  assert.equal(/\bprop\b/i.test(html), false, "homepage must not frame around prop");
});

test("homepage JSON-LD FAQ answers match visible FAQ copy", () => {
  const html = readFileSync(path.join(ROOT, "index.html"), "utf8");
  assert.match(html, /"@type": "FAQPage"/);
  assert.match(html, /"@type": "Organization"/);
  assert.match(html, /"@type": "SoftwareApplication"/);
  const visible = [
    "You type a short call: direction, symbol, and invalidation.",
    "The lockout lives on the server with your ruleset.",
    "Desk gets you started on one exchange with proven base rulesets and three named rulesets.",
    "Handld never holds your capital.",
    "One word, every time.",
  ];
  for (const snippet of visible) {
    assert.ok(html.includes(snippet), `missing visible FAQ snippet: ${snippet}`);
  }
  assert.match(html, /Handled\./);
  assert.doesNotMatch(html, /Handled\.[^<]*BTC/i);
  assert.doesNotMatch(html, /tighten|loosen|7 days/i);
});

test("homepage stays short and trader-first", () => {
  const html = readFileSync(path.join(ROOT, "index.html"), "utf8");
  const main = html.match(/<main>([\s\S]*?)<\/main>/);
  assert.ok(main, "homepage has a main landmark");
  const text = main[1].replace(/<script[\s\S]*?<\/script>/g, " ").replace(/<[^>]+>/g, " ");
  const words = text.trim().split(/\s+/).filter(Boolean);
  assert.ok(words.length <= 1050, `homepage main has ${words.length} words`);
  assert.match(
    html,
    /<h1>You find the trades\. The rest is handled\.<\/h1>/,
  );
  assert.match(html, /id="fixes"/);
  assert.match(html, /id="plans"/);
  assert.match(html, /How order entry, account groups, and custom rulesets work/);
  assert.doesNotMatch(html, /Three screens/);
  assert.doesNotMatch(html, /keep the rules on/);
  assert.match(html, /custom ruleset around how you actually trade/);
  assert.doesNotMatch(html, /You never see the account balance on your side/);
  assert.match(html, /You never see a leverage slider, a size box, or a cancel-stop button/);
  const tease = html.match(/id="plans"[\s\S]*?id="faq"/);
  assert.ok(tease, "Desk vs Floor teaser sits above FAQ");
  assert.doesNotMatch(tease[0], /€\d/, "plan teaser must not show prices");
});
