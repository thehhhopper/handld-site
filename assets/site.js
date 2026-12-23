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
      "long btc 1r",
      "btc 76545",
      "btc 76545 at 74455"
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
        reply.innerHTML = "<strong>" + replyText + "</strong>";
        setTimeout(function () {
          idx = (idx + 1) % prompts.length;
          char = 0;
          reply.textContent = "";
          setTimeout(typeNext, 600);
        }, 2200);
      }
    }
    reply.textContent = "";
    setTimeout(typeNext, 800);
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