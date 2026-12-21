// Shared math for marketing tools (Node + browser).

function parseNum(value, fallback) {
  if (value === "" || value === null || value === undefined) return fallback;
  var n = typeof value === "number" ? value : Number(String(value).trim());
  if (!isFinite(n)) return fallback;
  return n;
}

function detectDirection(entry, invalidation) {
  if (invalidation < entry) return "long";
  if (invalidation > entry) return "short";
  return null;
}

function stopDistancePct(entry, invalidation) {
  if (!entry || entry <= 0) return null;
  return (Math.abs(entry - invalidation) / entry) * 100;
}

function positionSizing(input) {
  var equity = parseNum(input.equity, 0);
  var riskPct = parseNum(input.riskPct, 1) / 100;
  var maxLev = parseNum(input.maxLeverage, 10);
  var entry = parseNum(input.entry, 0);
  var stop = parseNum(input.invalidation, 0);
  var target = input.target !== undefined && input.target !== "" ? parseNum(input.target, null) : null;
  var marketType = input.marketType === "spot" ? "spot" : "futures";

  var direction = detectDirection(entry, stop);
  if (!direction || equity <= 0 || entry <= 0 || riskPct <= 0) {
    return { error: "invalid_input" };
  }

  var distPct = stopDistancePct(entry, stop);
  if (!distPct || distPct <= 0) return { error: "invalid_input" };

  var riskDollars = equity * riskPct;
  var notional = riskDollars / (distPct / 100);
  var units = notional / entry;
  var effLev = marketType === "spot" ? null : notional / equity;
  var cappedLev = effLev !== null && effLev > maxLev;
  var margin = effLev !== null ? notional / Math.min(maxLev, effLev) : notional;

  var rMult = null;
  if (target !== null && isFinite(target)) {
    var rewardDist = Math.abs(target - entry);
    var riskDist = Math.abs(entry - stop);
    if (riskDist > 0) rMult = rewardDist / riskDist;
  }

  var cmd = direction === "long" ? "long BTC" : "short BTC";
  if (input.limitPrice && parseNum(input.limitPrice, 0) > 0) {
    cmd = (direction === "long" ? "long" : "short") + " BTC at " + input.limitPrice;
  } else if (input.entryMode === "limit" || input.entryMode === "chase limit") {
    cmd = (direction === "long" ? "long" : "short") + " BTC at " + entry;
  } else {
    cmd = "btc " + Math.round(entry);
  }

  return {
    direction: direction,
    stopDistancePct: distPct,
    riskDollars: riskDollars,
    units: units,
    notional: notional,
    effectiveLeverage: effLev,
    leverageCapped: cappedLev,
    requiredMargin: margin,
    rMultiple: rMult,
    commandPreview: cmd,
    marketType: marketType
  };
}

function drawdownSurvival(input) {
  var size = parseNum(input.accountSize, 100000);
  var dailyPct = parseNum(input.dailyLossPct, 5) / 100;
  var maxDdPct = parseNum(input.maxDrawdownPct, 10) / 100;
  var riskPct = parseNum(input.riskPerTradePct, 0.5) / 100;
  var mode = input.drawdownMode === "trailing" ? "trailing" : "static";

  if (size <= 0 || dailyPct <= 0 || maxDdPct <= 0 || riskPct <= 0) {
    return { error: "invalid_input" };
  }

  var lossPerTrade = size * riskPct;
  var dailyLimit = size * dailyPct;
  var maxDd = size * maxDdPct;

  var tradesToDaily = Math.floor(dailyLimit / lossPerTrade);
  var tradesToMaxDd = Math.floor(maxDd / lossPerTrade);

  var recoveryPct = tradesToMaxDd > 0 ? (1 / (1 - maxDdPct) - 1) * 100 : null;

  return {
    lossPerTrade: lossPerTrade,
    tradesToDailyLimit: tradesToDaily,
    tradesToMaxDrawdown: tradesToMaxDd,
    drawdownMode: mode,
    recoveryPctNeeded: recoveryPct
  };
}

function streakMath(input) {
  var winRate = parseNum(input.winRatePct, 50) / 100;
  var riskPct = parseNum(input.riskPerTradePct, 1) / 100;
  var samples = Math.max(1, Math.floor(parseNum(input.sampleSize, 100)));

  if (winRate <= 0 || winRate >= 1 || riskPct <= 0) return { error: "invalid_input" };

  var loseRate = 1 - winRate;
  var expectedWorstStreak = Math.ceil(Math.log(samples) / Math.log(1 / loseRate));
  var ddPct = expectedWorstStreak * riskPct * 100;
  var recoveryPct = ddPct < 100 ? (ddPct / (100 - ddPct)) * 100 : null;

  return {
    expectedWorstStreak: expectedWorstStreak,
    drawdownPct: ddPct,
    recoveryPctNeeded: recoveryPct,
    winRate: winRate,
    riskPerTradePct: riskPct * 100
  };
}

var HANDLD_TOOLS_MATH = {
  parseNum: parseNum,
  detectDirection: detectDirection,
  stopDistancePct: stopDistancePct,
  positionSizing: positionSizing,
  drawdownSurvival: drawdownSurvival,
  streakMath: streakMath
};

if (typeof module === "object" && module.exports) {
  module.exports = HANDLD_TOOLS_MATH;
}
if (typeof window !== "undefined") {
  window.HANDLD_TOOLS_MATH = HANDLD_TOOLS_MATH;
}