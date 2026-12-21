(function () {
  var math = window.HANDLD_TOOLS_MATH;
  if (!math) return;

  var STORAGE_KEY = "handld-personal-rulesets";
  var STANDARD_PRESET = {
    name: "Standard",
    equity: 10000,
    riskPct: 1,
    maxLeverage: 5,
    marketType: "futures",
    entryMode: "market",
  };

  var tabStandard = document.getElementById("tab-standard");
  var tabPersonal = document.getElementById("tab-personal");
  var panelStandard = document.getElementById("panel-standard");
  var panelPersonal = document.getElementById("panel-personal");
  var formStandard = document.getElementById("ps-form-standard");
  var formPersonal = document.getElementById("ps-form-personal");
  var outStandard = document.getElementById("ps-out-standard");
  var outPersonal = document.getElementById("ps-out-personal");
  var rulesetSelect = document.getElementById("ruleset-select");
  var rulesetName = document.getElementById("ruleset-name");
  var btnSaveRuleset = document.getElementById("ruleset-save");
  var btnDeleteRuleset = document.getElementById("ruleset-delete");
  var btnCopyStandard = document.getElementById("ps-copy-standard");
  var btnCopyPersonal = document.getElementById("ps-copy-personal");

  if (!formStandard || !outStandard) return;

  function loadStore() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return {};
      var parsed = JSON.parse(raw);
      return parsed && typeof parsed === "object" ? parsed : {};
    } catch (e) {
      return {};
    }
  }

  function saveStore(data) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch (e) {}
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

  function readForm(form) {
    var get = function (name) {
      var el = form.elements[name];
      if (!el) return "";
      if (el.type === "checkbox") return el.checked;
      return el.value;
    };
    return {
      equity: get("equity"),
      riskPct: get("riskPct"),
      maxLeverage: get("maxLeverage"),
      entry: get("entry"),
      invalidation: get("invalidation"),
      target: get("target"),
      marketType: get("marketType"),
      entryMode: get("entryMode"),
      limitPrice: get("limitPrice"),
    };
  }

  function summaryText(input, r) {
    if (r.error) return "Invalid inputs. Check entry, invalidation, equity, and risk %.";
    var lines = [
      "Direction: " + r.direction,
      "Stop distance: " + fmtNum(r.stopDistancePct, 2) + "%",
      "Risk at stop: " + fmtMoney(r.riskDollars),
      "Notional: " + fmtMoney(r.notional),
      "Units: " + fmtNum(r.units, 6),
    ];
    if (r.effectiveLeverage !== null) {
      lines.push("Effective leverage: " + fmtNum(r.effectiveLeverage, 2) + "x");
      if (r.leverageCapped) lines.push("Capped at max leverage you set.");
      lines.push("Margin (approx): " + fmtMoney(r.requiredMargin));
    }
    if (r.rMultiple !== null) {
      lines.push("R multiple to target: " + fmtNum(r.rMultiple, 2));
    }
    lines.push("Desk line preview: " + r.commandPreview);
    return lines.join("\n");
  }

  function updateKeyBar(container, r) {
    var bar = document.getElementById(
      container === outStandard ? "ps-key-bar-standard" : "ps-key-bar-personal"
    );
    if (!bar) return;
    while (bar.firstChild) bar.removeChild(bar.firstChild);
    if (r.error) {
      bar.textContent = "";
      return;
    }
    var lines = [
      "Direction: " + r.direction,
      "Risk at stop: " + fmtMoney(r.riskDollars),
      "Notional: " + fmtMoney(r.notional),
      "Desk line: " + r.commandPreview,
    ];
    lines.forEach(function (text) {
      var div = document.createElement("div");
      div.textContent = text;
      bar.appendChild(div);
    });
  }

  function renderInto(container, input) {
    var r = math.positionSizing(input);
    updateKeyBar(container, r);
    while (container.firstChild) container.removeChild(container.firstChild);
    if (r.error) {
      var p = document.createElement("p");
      p.textContent =
        "Enter a positive equity, risk %, entry, and invalidation on the correct side of entry.";
      container.appendChild(p);
      container._summary = summaryText(input, r);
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

    row("Direction", r.direction);
    row("Stop distance", fmtNum(r.stopDistancePct, 2) + "%");
    row("Risk dollars at stop", fmtMoney(r.riskDollars));
    row("Notional", fmtMoney(r.notional));
    row("Units", fmtNum(r.units, 6));
    if (r.effectiveLeverage !== null) {
      row("Effective leverage", fmtNum(r.effectiveLeverage, 2) + "x");
      if (r.leverageCapped) {
        row("Leverage note", "Size reduced to respect max leverage.");
      }
      row("Margin (approx)", fmtMoney(r.requiredMargin));
    }
    if (r.rMultiple !== null) {
      row("R to target", fmtNum(r.rMultiple, 2));
    }
    container.appendChild(dl);
    var cmd = document.createElement("p");
    cmd.className = "cmd-preview";
    cmd.textContent = r.commandPreview;
    container.appendChild(cmd);
    container._summary = summaryText(input, r);
  }

  function applyPresetToForm(form, preset) {
    Object.keys(preset).forEach(function (key) {
      var el = form.elements[key];
      if (!el || preset[key] === undefined) return;
      el.value = String(preset[key]);
    });
  }

  function snapshotFromPersonalForm() {
    var f = readForm(formPersonal);
    return {
      equity: math.parseNum(f.equity, 10000),
      riskPct: math.parseNum(f.riskPct, 1),
      maxLeverage: math.parseNum(f.maxLeverage, 5),
      marketType: f.marketType === "spot" ? "spot" : "futures",
      entryMode: f.entryMode || "market",
    };
  }

  function refreshRulesetSelect(selected) {
    if (!rulesetSelect) return;
    var store = loadStore();
    var names = Object.keys(store).sort();
    while (rulesetSelect.firstChild) rulesetSelect.removeChild(rulesetSelect.firstChild);
    var blank = document.createElement("option");
    blank.value = "";
    blank.textContent = "Select a saved ruleset";
    rulesetSelect.appendChild(blank);
    names.forEach(function (name) {
      var opt = document.createElement("option");
      opt.value = name;
      opt.textContent = name;
      rulesetSelect.appendChild(opt);
    });
    if (selected && store[selected]) {
      rulesetSelect.value = selected;
    }
  }

  function fillPersonalFromRuleset(name) {
    var store = loadStore();
    var rs = store[name];
    if (!rs) return;
    applyPresetToForm(formPersonal, rs);
    if (rulesetName) rulesetName.value = name;
    renderPersonal();
  }

  function renderStandard() {
    renderInto(outStandard, readForm(formStandard));
  }

  function renderPersonal() {
    if (!outPersonal || !formPersonal) return;
    renderInto(outPersonal, readForm(formPersonal));
  }

  function setTab(which) {
    var isStd = which === "standard";
    if (tabStandard) {
      tabStandard.setAttribute("aria-selected", isStd ? "true" : "false");
    }
    if (tabPersonal) {
      tabPersonal.setAttribute("aria-selected", isStd ? "false" : "true");
    }
    if (panelStandard) panelStandard.hidden = !isStd;
    if (panelPersonal) panelPersonal.hidden = isStd;
  }

  applyPresetToForm(formStandard, STANDARD_PRESET);
  formStandard.elements.entry.value = "76545";
  formStandard.elements.invalidation.value = "74455";

  formStandard.addEventListener("input", renderStandard);
  formStandard.addEventListener("change", renderStandard);
  renderStandard();

  if (formPersonal) {
    applyPresetToForm(formPersonal, STANDARD_PRESET);
    formPersonal.addEventListener("input", renderPersonal);
    formPersonal.addEventListener("change", renderPersonal);
    renderPersonal();
  }

  if (tabStandard) {
    tabStandard.addEventListener("click", function () {
      setTab("standard");
    });
  }
  if (tabPersonal) {
    tabPersonal.addEventListener("click", function () {
      setTab("personal");
      refreshRulesetSelect(rulesetSelect && rulesetSelect.value);
    });
  }
  setTab("standard");

  refreshRulesetSelect();

  if (rulesetSelect) {
    rulesetSelect.addEventListener("change", function () {
      if (rulesetSelect.value) fillPersonalFromRuleset(rulesetSelect.value);
    });
  }

  if (btnSaveRuleset && formPersonal) {
    btnSaveRuleset.addEventListener("click", function () {
      var name = rulesetName && rulesetName.value.trim();
      if (!name) return;
      var store = loadStore();
      store[name] = snapshotFromPersonalForm();
      saveStore(store);
      refreshRulesetSelect(name);
      renderPersonal();
    });
  }

  if (btnDeleteRuleset && rulesetSelect) {
    btnDeleteRuleset.addEventListener("click", function () {
      var name = rulesetSelect.value;
      if (!name) return;
      var store = loadStore();
      delete store[name];
      saveStore(store);
      refreshRulesetSelect("");
      if (rulesetName) rulesetName.value = "";
    });
  }

  function copySummary(container) {
    var text = container && container._summary;
    if (!text) return;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text);
    }
  }

  if (btnCopyStandard) {
    btnCopyStandard.addEventListener("click", function () {
      copySummary(outStandard);
    });
  }
  if (btnCopyPersonal) {
    btnCopyPersonal.addEventListener("click", function () {
      copySummary(outPersonal);
    });
  }
})();