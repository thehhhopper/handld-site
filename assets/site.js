(function () {
  var STORAGE_KEY = "handld-site-theme";

  function getStoredTheme() {
    try {
      return localStorage.getItem(STORAGE_KEY);
    } catch (e) {
      return null;
    }
  }

  function applyTheme(theme) {
    var root = document.documentElement;
    if (theme === "dark" || theme === "light") {
      root.setAttribute("data-theme", theme);
    } else {
      root.removeAttribute("data-theme");
    }
    document.querySelectorAll("[data-theme-toggle]").forEach(function (btn) {
      var label = theme === "dark" ? "Light" : "Dark";
      if (!theme || theme === "system") label = root.matches("[data-theme=dark]") || (!root.hasAttribute("data-theme") && window.matchMedia("(prefers-color-scheme: dark)").matches) ? "Light" : "Dark";
      btn.textContent = label;
      btn.setAttribute("aria-label", "Switch to " + label.toLowerCase() + " theme");
    });
  }

  function initTheme() {
    var stored = getStoredTheme();
  if (stored === "dark" || stored === "light") {
      applyTheme(stored);
    } else {
      applyTheme(null);
    }
    document.querySelectorAll("[data-theme-toggle]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var root = document.documentElement;
        var isDark = root.getAttribute("data-theme") === "dark" ||
          (!root.hasAttribute("data-theme") && window.matchMedia("(prefers-color-scheme: dark)").matches);
        var next = isDark ? "light" : "dark";
        try {
          localStorage.setItem(STORAGE_KEY, next);
        } catch (e) {}
        applyTheme(next);
      });
    });
  }

  function mountReel() {
    var root = document.getElementById("exchange-reel");
    if (!root || !window.HANDLD_PRICING || !window.HANDLD_PRICING.PRICING.exchanges) return;
    var names = window.HANDLD_PRICING.PRICING.exchanges.map(function (x) { return x.name; });
    function row() {
      var el = document.createElement("div");
      el.className = "reel-row";
      el.setAttribute("role", "list");
      names.forEach(function (name) {
        var pill = document.createElement("span");
        pill.className = "reel-pill";
        pill.setAttribute("role", "listitem");
        pill.textContent = name;
        el.appendChild(pill);
      });
      return el;
    }
    var track = document.createElement("div");
    track.className = "reel-track";
    track.appendChild(row());
    var dup = row();
    dup.setAttribute("aria-hidden", "true");
    track.appendChild(dup);
    root.appendChild(track);
  }

  function initHeroTerminal() {
    if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    var line = document.getElementById("terminal-prompt");
    var reply = document.getElementById("terminal-reply");
    if (!line || !reply) return;
    var prompts = [
      "btc 76545",
      "btc 76545 at 74455",
      "long BTC 76500"
    ];
    var replyText = 'Handled.';
    var idx = 0;
    var char = 0;
    var cur = document.createElement("span");
    cur.className = "cursor";

    function typeNext() {
      var text = prompts[idx];
      if (char <= text.length) {
        line.textContent = text.slice(0, char);
        line.appendChild(cur);
        char++;
        setTimeout(typeNext, 28 + Math.random() * 35);
      } else {
        if (cur.parentNode) cur.remove();
        reply.innerHTML = '<strong>' + replyText + '</strong>';
        setTimeout(function () {
          idx = (idx + 1) % prompts.length;
          char = 0;
          reply.textContent = "";
          setTimeout(typeNext, 600);
        }, 2200);
      }
    }
    setTimeout(typeNext, 800);
  }

  function initAccess() {
    var FORM_ENDPOINT = "https://formsubmit.co/ajax/therestishandled@gmail.com";
    var CONTACT = "therestishandled@gmail.com";
    var dlg = document.getElementById("access");
    var form = document.getElementById("access-form");
    var email = document.getElementById("access-email");
    var consent = document.getElementById("access-consent");
    var send = document.getElementById("access-send");
    var err = document.getElementById("access-err");
    var note = document.getElementById("access-done-note");
    if (!dlg || !form || !send) return;

    function valid() {
      var ok = email.validity.valid && email.value.trim().length > 3 && consent.checked;
      send.setAttribute("aria-disabled", ok ? "false" : "true");
      return ok;
    }
    email.addEventListener("input", valid);
    consent.addEventListener("change", valid);

    function open() {
      dlg.removeAttribute("data-state");
      form.reset();
      err.textContent = "";
      valid();
      if (typeof dlg.showModal === "function") dlg.showModal();
      else dlg.setAttribute("open", "");
      setTimeout(function () { email.focus(); }, 30);
    }
    function close() {
      if (dlg.open) dlg.close();
      else dlg.removeAttribute("open");
    }

    var requestedPackage = "";
    document.querySelectorAll("[data-open-access]").forEach(function (b) {
      b.addEventListener("click", function () {
        var key = b.getAttribute("data-tier") || "";
        var names = window.HANDLD_PRICING && window.HANDLD_PRICING.TIER_NAMES;
        requestedPackage = key && names && names[key] ? names[key] : "";
        open();
      });
    });
    document.querySelectorAll("[data-close-access]").forEach(function (b) {
      b.addEventListener("click", close);
    });
    dlg.addEventListener("click", function (e) {
      if (e.target === dlg) close();
    });

    function done() {
      dlg.setAttribute("data-state", "done");
      note.textContent = "We'll write when there's access.";
    }

    send.addEventListener("click", function (e) {
      e.preventDefault();
      if (!valid()) {
        err.textContent = !email.validity.valid ? "That email doesn't look right." : "Tick the box so we're allowed to write to you.";
        return;
      }
      err.textContent = "";
      send.setAttribute("aria-disabled", "true");
      var payload = {
        email: email.value.trim(),
        consent: true,
        consentedAt: new Date().toISOString(),
        source: requestedPackage ? "pricing" : "landing",
        _subject: "handld access request",
        _template: "table"
      };
      if (requestedPackage) payload.package = requestedPackage;
      fetch(FORM_ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify(payload)
      })
        .then(function (r) {
          return r.json().then(function (data) {
            var okFlag = data && (data.success === true || data.success === "true");
            if (!r.ok || !okFlag) {
              var msg = (data && data.message) || "HTTP " + r.status;
              var err2 = new Error(msg);
              err2.payload = data;
              throw err2;
            }
            return data;
          });
        })
        .then(function () {
          done();
        })
        .catch(function (e) {
          send.setAttribute("aria-disabled", "false");
          var msg = (e && e.message) || "";
          if (/activation/i.test(msg)) {
            err.textContent = "Almost. Confirm the activation email we sent, then try again.";
          } else {
            err.textContent = "That didn't go through. Try again, or write to " + CONTACT + ".";
          }
        });
    });
  }

  function initContactInline() {
    var FORM_ENDPOINT = "https://formsubmit.co/ajax/therestishandled@gmail.com";
    var CONTACT = "therestishandled@gmail.com";
    var form = document.getElementById("contact-inline-form");
    var email = document.getElementById("contact-email");
    var consent = document.getElementById("contact-consent");
    var send = document.getElementById("contact-send");
    var err = document.getElementById("contact-err");
    var done = document.getElementById("contact-done");
    if (!form || !email || !send) return;

    function valid() {
      var ok =
        email.validity.valid && email.value.trim().length > 3 && consent.checked;
      send.setAttribute("aria-disabled", ok ? "false" : "true");
      return ok;
    }
    email.addEventListener("input", valid);
    consent.addEventListener("change", valid);
    valid();

    send.addEventListener("click", function (e) {
      e.preventDefault();
      if (!valid()) {
        err.textContent = !email.validity.valid
          ? "That email doesn't look right."
          : "Tick the box so we're allowed to write to you.";
        return;
      }
      err.textContent = "";
      send.setAttribute("aria-disabled", "true");
      var payload = {
        email: email.value.trim(),
        consent: true,
        consentedAt: new Date().toISOString(),
        source: "contact",
        _subject: "handld access request",
        _template: "table",
      };
      fetch(FORM_ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify(payload),
      })
        .then(function (r) {
          return r.json().then(function (data) {
            var okFlag = data && (data.success === true || data.success === "true");
            if (!r.ok || !okFlag) {
              var msg = (data && data.message) || "HTTP " + r.status;
              var err2 = new Error(msg);
              err2.payload = data;
              throw err2;
            }
            return data;
          });
        })
        .then(function () {
          form.hidden = true;
          if (done) done.hidden = false;
        })
        .catch(function (e) {
          send.setAttribute("aria-disabled", "false");
          var msg = (e && e.message) || "";
          if (/activation/i.test(msg)) {
            err.textContent =
              "Almost. Confirm the activation email we sent, then try again.";
          } else {
            err.textContent =
              "That didn't go through. Try again, or write to " + CONTACT + ".";
          }
        });
    });
  }

  function initMobileNav() {
    var toggle = document.querySelector(".nav-toggle");
    var nav = document.getElementById("site-nav");
    var backdrop = document.querySelector(".nav-backdrop");
    if (!toggle || !nav) return;

    function setOpen(open) {
      document.documentElement.setAttribute("data-nav-open", open ? "true" : "false");
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
      toggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
      if (backdrop) backdrop.hidden = !open;
      document.body.style.overflow = open ? "hidden" : "";
    }

    toggle.addEventListener("click", function () {
      var open = document.documentElement.getAttribute("data-nav-open") === "true";
      setOpen(!open);
    });
    if (backdrop) {
      backdrop.addEventListener("click", function () {
        setOpen(false);
      });
    }
    nav.querySelectorAll("a").forEach(function (link) {
      link.addEventListener("click", function () {
        setOpen(false);
      });
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") setOpen(false);
    });
  }

  function boot() {
    initTheme();
    initMobileNav();
    mountReel();
    initHeroTerminal();
    initAccess();
    initContactInline();
    if (window.HANDLD_PRICING && window.HANDLD_PRICING.mount) {
      window.HANDLD_PRICING.mount(document);
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();