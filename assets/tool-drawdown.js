(function () {
  var math = window.HANDLD_TOOLS_MATH;
  if (!math) return;

  var form = document.getElementById("drawdown-form");
  if (!form) return;

  var out = document.getElementById("drawdown-out");

  function field(name) {
    var el = form.elements[name];
    return el ? el.value : "";
  }

  function fmtMoney(n) {
    if (!isFinite(n)) return "n/a";
    return "$" + n.toLocaleString(undefined, { maximumFractionDigits: 2 });
  }

  function fmtNum(n, digits) {
    if (!isFinite(n)) return "n/a";
    return n.toLocaleString(undefined, {
      minimumFractionDigits: digits,
      maximumFractionDigits: digits,
    });
  }

  function render() {
    var r = math.drawdownSurvival({
      accountSize: field("accountSize"),
      dailyLossPct: field("dailyLossPct"),
      maxDrawdownPct: field("maxDrawdownPct"),
      riskPerTradePct: field("riskPerTradePct"),
      drawdownMode: field("drawdownMode"),
    });
    while (out.firstChild) out.removeChild(out.firstChild);
    if (r.error) {
      var p = document.createElement("p");
      p.textContent = "Check that all values are positive numbers.";
      out.appendChild(p);
      return;
    }
    var dl = document.createElement("dl");
    dl.className = "tool-out";

    function row(label, value) {
      var dt = document.createElement("dt");
      dt.textContent = label;
      var dd = document.createElement("dd");
      dd.textContent = value;
      dl.appendChild(dt);
      dl.appendChild(dd);
    }

    row("Loss per trade at your risk %", fmtMoney(r.lossPerTrade));
    row(
      "Full-risk losers to daily loss line",
      String(r.tradesToDailyLimit)
    );
    row(
      "Full-risk losers to max drawdown",
      String(r.tradesToMaxDrawdown)
    );
    row("Drawdown mode", r.drawdownMode === "trailing" ? "Trailing" : "Static");
    if (r.recoveryPctNeeded !== null) {
      row(
        "Recovery % if you touch max drawdown",
        fmtNum(r.recoveryPctNeeded, 1) + "%"
      );
    }
    out.appendChild(dl);
  }

  form.addEventListener("input", render);
  form.addEventListener("change", render);
  render();
})();