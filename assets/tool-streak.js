(function () {
  var math = window.HANDLD_TOOLS_MATH;
  if (!math) return;

  var form = document.getElementById("streak-form");
  if (!form) return;

  var out = document.getElementById("streak-out");

  function field(name) {
    var el = form.elements[name];
    return el ? el.value : "";
  }

  function fmtNum(n, digits) {
    if (!isFinite(n)) return "n/a";
    return n.toLocaleString(undefined, {
      minimumFractionDigits: digits,
      maximumFractionDigits: digits,
    });
  }

  function render() {
    var r = math.streakMath({
      winRatePct: field("winRatePct"),
      riskPerTradePct: field("riskPerTradePct"),
      sampleSize: field("sampleSize"),
    });
    while (out.firstChild) out.removeChild(out.firstChild);
    if (r.error) {
      var p = document.createElement("p");
      p.textContent =
        "Win rate must be between 0 and 100, and risk per trade must be positive.";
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

    row(
      "Expected worst losing streak (rough)",
      String(r.expectedWorstStreak) + " trades"
    );
    row(
      "Drawdown if each loss is full risk",
      fmtNum(r.drawdownPct, 2) + "%"
    );
    if (r.recoveryPctNeeded !== null) {
      row("Recovery % from that drawdown", fmtNum(r.recoveryPctNeeded, 1) + "%");
    }
    out.appendChild(dl);
  }

  form.addEventListener("input", render);
  form.addEventListener("change", render);
  render();
})();