const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const { PRICING, priceLabel, yearlySavingsPercent } = require("../pricing.js");

const html = readFileSync(path.join(__dirname, "../index.html"), "utf8");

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
    assert.ok(html.includes(`data-price="${plan}">${label("monthly")}</p>`));
    assert.ok(html.includes(`€${monthly} per month or €${yearly} per year`));
  }
  assert.match(html, /prices exclude VAT/i);
  assert.equal(PRICING.paidCheckout, false);
});

test("plan limits and the connector roadmap match the static page", () => {
  assert.equal(PRICING.tiers.desk.connections, 1);
  assert.equal(PRICING.tiers.floor.connections, 5);
  assert.match(html, /up to five of your own wallets or trading accounts/i);
  const venues = ["hyperliquid", "mt5", "bybit", "binance", "propr"];
  assert.deepEqual(PRICING.venues.map((venue) => venue.id), venues);
  assert.deepEqual(PRICING.venues.filter((venue) => !venue.coming).map((venue) => venue.id), ["hyperliquid"]);
  assert.deepEqual(Array.from(html.matchAll(/data-venue="([^"]+)"/g), (match) => match[1]), venues);
});
