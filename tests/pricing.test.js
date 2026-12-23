const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const {
  PRICING,
  BANNED_EXCHANGE_NAMES,
  priceLabel,
  yearlySavingsPercent,
  tierCta,
} = require("../pricing.js");

const html = readFileSync(path.join(__dirname, "../index.html"), "utf8");
const faqHtml = readFileSync(path.join(__dirname, "../faq/index.html"), "utf8");

const EXPECTED_EXCHANGES = [
  "Hyperliquid",
  "MetaTrader 5",
  "Propr",
  "Bybit",
  "Binance",
  "Lighter",
  "OKX",
  "Bitget",
  "Aster",
  "Variational",
];

test("monthly and annual prices use the full EUR charge for each period", () => {
  assert.deepEqual(Object.keys(PRICING.tiers), ["desk", "floor"]);
  for (const [plan, monthly, yearly, saving] of [
    ["desk", 39, 299, 36],
    ["floor", 49, 399, 32],
  ]) {
    const tier = PRICING.tiers[plan];
    const label = (period) => priceLabel(PRICING.placeholderPrices, tier.monthly, tier.yearly, period);
    assert.equal(label("monthly"), `€${monthly} per month`);
    assert.equal(label("yearly"), `€${yearly} per year`);
    assert.equal(yearlySavingsPercent(tier.monthly, tier.yearly), saving);
    assert.ok(
      html.includes(`data-price="${plan}">${label("monthly")}</p>`),
      `missing monthly price for ${plan}`,
    );
    assert.match(html, /compare-table/);
  }
  assert.match(html, /prices exclude VAT/i);
  assert.equal(PRICING.paidCheckout, false);
});

test("pricing and FAQ disclose Hyperliquid builder fee and no performance fee", () => {
  for (const page of [html, faqHtml]) {
    assert.match(page, /0\.01%/);
    assert.match(page, /builder fee/i);
    assert.match(page, /performance fee/i);
    assert.match(page, /never takes a share of your gains/i);
    assert.doesNotMatch(page, /\bvenue\b/i);
    assert.equal(page.includes("\u2014"), false);
  }
  assert.match(html, /Hyperliquid/);
});

test("plan limits match Desk and Floor", () => {
  assert.equal(PRICING.tiers.desk.connections, 1);
  assert.equal(PRICING.tiers.desk.namedRulesets, 3);
  assert.equal(PRICING.tiers.desk.groups, 0);
  assert.equal(PRICING.tiers.floor.connections, 5);
  assert.equal(PRICING.tiers.floor.namedRulesets, 10);
  assert.equal(PRICING.tiers.floor.groups, 5);
  assert.equal(tierCta("Desk"), "Request Desk access");
  assert.equal(tierCta("Floor"), "Request Floor access");
  assert.match(html, /data-tier-rulesets="desk">3</);
  assert.match(html, /data-tier-groups="desk"[^>]*>No</);
  assert.match(html, /compare-split/);
  const tbody = html.match(/<tbody>([\s\S]*?)<\/tbody>/)[1];
  const deskCells = [...tbody.matchAll(/<tr[\s\S]*?<td>([\s\S]*?)<\/td>/g)].map((m) =>
    m[1].replace(/<[^>]+>/g, "").trim(),
  );
  const firstNo = deskCells.findIndex((c) => c === "No");
  assert.ok(firstNo >= 0, "Desk has at least one No row");
  assert.ok(
    deskCells.slice(0, firstNo).every((c) => c !== "No"),
    "all Desk ticks/values sit above the first No",
  );
  assert.ok(
    deskCells.slice(firstNo).every((c) => c === "No"),
    "every Desk cell after the first No stays No",
  );
});

test("exchanges list is exact launch order with Hyperliquid live only", () => {
  assert.deepEqual(
    PRICING.exchanges.map((e) => e.name),
    EXPECTED_EXCHANGES
  );
  assert.deepEqual(
    PRICING.exchanges.filter((e) => e.live).map((e) => e.name),
    ["Hyperliquid"]
  );
  for (const banned of BANNED_EXCHANGE_NAMES) {
    assert.ok(!PRICING.exchanges.some((e) => e.name === banned || e.id === banned.toLowerCase()));
    assert.ok(!html.includes(banned));
  }
  assert.ok(!html.match(/data-venue="/));
});