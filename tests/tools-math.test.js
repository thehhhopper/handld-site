const assert = require("node:assert/strict");
const test = require("node:test");
const {
  positionSizing,
  drawdownSurvival,
  streakMath,
  detectDirection,
} = require("../assets/tools-math.js");

test("detectDirection from entry vs invalidation", () => {
  assert.equal(detectDirection(100, 95), "long");
  assert.equal(detectDirection(100, 105), "short");
  assert.equal(detectDirection(100, 100), null);
});

test("position sizing long futures", () => {
  const r = positionSizing({
    equity: 10000,
    riskPct: 1,
    maxLeverage: 10,
    entry: 76545,
    invalidation: 74455,
    marketType: "futures",
  });
  assert.equal(r.direction, "long");
  assert.ok(r.stopDistancePct > 2.5 && r.stopDistancePct < 3);
  assert.equal(r.riskDollars, 100);
  assert.ok(r.notional > 0);
  assert.match(r.commandPreview, /^btc 76545/);
});

test("drawdown survival consecutive losses", () => {
  const r = drawdownSurvival({
    accountSize: 100000,
    dailyLossPct: 5,
    maxDrawdownPct: 10,
    riskPerTradePct: 0.5,
    drawdownMode: "static",
  });
  assert.equal(r.lossPerTrade, 500);
  assert.equal(r.tradesToDailyLimit, 10);
  assert.equal(r.tradesToMaxDrawdown, 20);
});

test("streak math expected worst streak", () => {
  const r = streakMath({ winRatePct: 50, riskPerTradePct: 1, sampleSize: 100 });
  assert.ok(r.expectedWorstStreak >= 6);
  assert.ok(r.drawdownPct > 0);
});