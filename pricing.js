// Pricing config for the marketing site.
var TIER_NAMES = {
  desk: "Desk",
  floor: "Floor"
};

var PRICING = {
  placeholderPrices: false,
  paidCheckout: false,
  tiers: {
    desk: {
      connections: 1,
      namedRulesets: 3,
      groups: 0,
      monthly: 39,
      yearly: 299
    },
    floor: {
      connections: 5,
      namedRulesets: 10,
      groups: 5,
      monthly: 49,
      yearly: 399
    }
  },
  exchanges: [
    { id: "hyperliquid", name: "Hyperliquid", live: true },
    { id: "mt5", name: "MetaTrader 5", live: false },
    { id: "propr", name: "Propr", live: false },
    { id: "bybit", name: "Bybit", live: false },
    { id: "binance", name: "Binance", live: false },
    { id: "lighter", name: "Lighter", live: false },
    { id: "okx", name: "OKX", live: false },
    { id: "bitget", name: "Bitget", live: false },
    { id: "aster", name: "Aster", live: false },
    { id: "variational", name: "Variational", live: false }
  ]
};

var BANNED_EXCHANGE_NAMES = ["Gate", "edgeX", "MEXC"];

var PRICE_COMING_SOON = "Price on request";
var YEARLY_BILLING_AVAILABLE = "Yearly billing available";

function yearlySavingsPercent(monthly, yearly) {
  if (typeof monthly !== "number" || typeof yearly !== "number") return null;
  if (!isFinite(monthly) || !isFinite(yearly)) return null;
  if (monthly <= 0 || yearly < 0) return null;
  var twelveMonths = monthly * 12;
  return Math.round(((twelveMonths - yearly) / twelveMonths) * 100);
}

function formatEuros(amount) {
  if (typeof amount !== "number" || !isFinite(amount) || amount < 0) return null;
  var cents = Math.round(amount * 100);
  var whole = Math.floor(cents / 100);
  var rem = cents % 100;
  var body = String(whole).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  if (rem !== 0) {
    body += "." + (rem < 10 ? "0" : "") + rem;
  }
  return "€" + body;
}

function priceLabel(placeholderPrices, monthly, yearly, period) {
  if (placeholderPrices) return PRICE_COMING_SOON;
  var amount = period === "yearly" ? yearly : monthly;
  var formatted = formatEuros(amount);
  if (formatted === null) return PRICE_COMING_SOON;
  if (period === "yearly") return formatted + " per year";
  return formatted + " per month";
}

function saveLine(percent) {
  if (typeof percent !== "number" || percent < 0) return null;
  return "Save " + percent + "% with yearly";
}

function yearlyToggleLabel(placeholderPrices, tiers) {
  if (placeholderPrices) return YEARLY_BILLING_AVAILABLE;
  var keys = Object.keys(tiers);
  if (!keys.length) return YEARLY_BILLING_AVAILABLE;
  var percents = [];
  for (var i = 0; i < keys.length; i++) {
    var tier = tiers[keys[i]];
    var pct = yearlySavingsPercent(tier.monthly, tier.yearly);
    if (pct === null) return YEARLY_BILLING_AVAILABLE;
    percents.push(pct);
  }
  var first = percents[0];
  for (var j = 1; j < percents.length; j++) {
    if (percents[j] !== first) return null;
  }
  return saveLine(first) || YEARLY_BILLING_AVAILABLE;
}

function connectionLabel(count) {
  if (count === 1) return "1 connection";
  return "Up to " + count + " connections";
}

function tierCta(name) {
  return "Request " + name + " access";
}

function everythingInLine(deskName) {
  return "Everything in " + deskName + ".";
}

function applyTierNames(doc) {
  Object.keys(TIER_NAMES).forEach(function (key) {
    var name = TIER_NAMES[key];
    doc.querySelectorAll('[data-tier-name="' + key + '"]').forEach(function (el) {
      el.textContent = name;
    });
    doc.querySelectorAll('[data-tier-cta="' + key + '"]').forEach(function (el) {
      el.textContent = tierCta(name);
      if (!PRICING.paidCheckout && el.tagName === "A") el.removeAttribute("href");
    });
  });
  doc.querySelectorAll("[data-everything-in]").forEach(function (el) {
    el.textContent = everythingInLine(TIER_NAMES.desk);
  });
  Object.keys(PRICING.tiers).forEach(function (key) {
    var tier = PRICING.tiers[key];
    var count = tier.connections;
    doc.querySelectorAll('.pricing-tier[data-tier="' + key + '"], .plan[data-tier="' + key + '"]').forEach(function (el) {
      el.setAttribute("data-connections", String(count));
    });
    doc.querySelectorAll('[data-tier-limit="' + key + '"]').forEach(function (el) {
      el.textContent = connectionLabel(count);
    });
    if (typeof tier.namedRulesets === "number") {
      doc.querySelectorAll('[data-tier-rulesets="' + key + '"]').forEach(function (el) {
        el.textContent = String(tier.namedRulesets);
      });
    }
    if (typeof tier.groups === "number") {
      doc.querySelectorAll('[data-tier-groups="' + key + '"]').forEach(function (el) {
        el.textContent = tier.groups === 0 ? "No" : String(tier.groups);
      });
    }
  });
}

function renderPrices(doc, period) {
  var section = doc.getElementById("pricing");
  if (section) section.setAttribute("data-billing", period);
  Object.keys(PRICING.tiers).forEach(function (key) {
    var tier = PRICING.tiers[key];
    doc.querySelectorAll('[data-price="' + key + '"]').forEach(function (el) {
      el.textContent = priceLabel(PRICING.placeholderPrices, tier.monthly, tier.yearly, period);
    });
  });

  var shared = yearlyToggleLabel(PRICING.placeholderPrices, PRICING.tiers);
  var note = doc.getElementById("yearly-note");
  if (note) {
    if (shared) {
      note.hidden = false;
      note.textContent = shared;
    } else {
      note.hidden = true;
      note.textContent = "";
    }
  }

  Object.keys(PRICING.tiers).forEach(function (key) {
    doc.querySelectorAll('[data-save="' + key + '"]').forEach(function (el) {
      if (PRICING.placeholderPrices || shared) {
        el.hidden = true;
        el.textContent = "";
        return;
      }
      var tier = PRICING.tiers[key];
      var line = saveLine(yearlySavingsPercent(tier.monthly, tier.yearly));
      el.hidden = !line;
      el.textContent = line || "";
    });
  });
}

function bindToggle(doc) {
  var buttons = doc.querySelectorAll("#pricing [data-period]");
  var order = ["monthly", "yearly"];

  function select(period) {
    buttons.forEach(function (btn) {
      var on = btn.getAttribute("data-period") === period;
      btn.setAttribute("aria-checked", on ? "true" : "false");
      btn.tabIndex = on ? 0 : -1;
    });
    var section = doc.getElementById("pricing");
    if (section) section.setAttribute("data-billing", period);
    renderPrices(doc, period);
  }

  buttons.forEach(function (btn) {
    btn.addEventListener("click", function () {
      select(btn.getAttribute("data-period"));
    });
  });

  var group = doc.querySelector("#pricing .bill-toggle");
  if (!group) return;
  group.addEventListener("keydown", function (event) {
    if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
    event.preventDefault();
    var current = doc.querySelector('#pricing [data-period][aria-checked="true"]');
    var idx = order.indexOf(current ? current.getAttribute("data-period") : "monthly");
    if (idx < 0) idx = 0;
    if (event.key === "ArrowRight") idx = Math.min(order.length - 1, idx + 1);
    if (event.key === "ArrowLeft") idx = Math.max(0, idx - 1);
    select(order[idx]);
    buttons[idx].focus();
  });
}

function mount(doc) {
  if (!doc || !doc.getElementById || !doc.getElementById("pricing")) return;
  applyTierNames(doc);
  bindToggle(doc);
  renderPrices(doc, "monthly");
}

var HANDLD_PRICING = {
  TIER_NAMES: TIER_NAMES,
  PRICING: PRICING,
  BANNED_EXCHANGE_NAMES: BANNED_EXCHANGE_NAMES,
  PRICE_COMING_SOON: PRICE_COMING_SOON,
  YEARLY_BILLING_AVAILABLE: YEARLY_BILLING_AVAILABLE,
  yearlySavingsPercent: yearlySavingsPercent,
  formatEuros: formatEuros,
  priceLabel: priceLabel,
  yearlyToggleLabel: yearlyToggleLabel,
  connectionLabel: connectionLabel,
  tierCta: tierCta,
  everythingInLine: everythingInLine,
  mount: mount
};

if (typeof module === "object" && module.exports) {
  module.exports = HANDLD_PRICING;
}
if (typeof window !== "undefined") {
  window.HANDLD_PRICING = HANDLD_PRICING;
}