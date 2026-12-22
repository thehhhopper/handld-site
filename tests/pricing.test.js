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

test("plan limits match Desk and Floor", () => {
  assert.equal(PRICING.tiers.desk.connections, 1);
  assert.equal(PRICING.tiers.desk.namedRulesets, 5);
  assert.equal(PRICING.tiers.desk.groups, 5);
  assert.equal(PRICING.tiers.floor.connections, 5);
  assert.equal(PRICING.tiers.floor.namedRulesets, 10);
  assert.equal(PRICING.tiers.floor.groups, 5);
  assert.equal(tierCta("Desk"), "Request Desk access");
  assert.equal(tierCta("Floor"), "Request Floor access");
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