#!/usr/bin/env node
/**
 * Headless mobile layout audit: horizontal overflow, touch targets, form font sizes.
 * Usage: node scripts/mobile-layout-audit.mjs [--port 4173]
 */
import { createServer } from "node:http";
import { readFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const VIEWPORTS = [
  { width: 320, height: 568 },
  { width: 375, height: 667 },
  { width: 390, height: 844 },
  { width: 430, height: 932 },
];
const MIN_TAP = 44;
const MIN_INPUT_PX = 16;

const MAIN_PAGES = [
  "/",
  "/tools/",
  "/tools/position-sizing/",
  "/tools/drawdown-survival/",
  "/tools/streak-math/",
  "/learn/",
  "/learn/why-traders-blow-accounts/",
  "/learn/position-sizing-from-invalidation/",
  "/learn/daily-loss-limits-and-lockouts/",
  "/learn/netting-vs-hedging-across-exchanges/",
  "/learn/prop-firm-drawdown-protection/",
  "/learn/custom-rulesets-on-floor/",
  "/faq/",
  "/contact/",
  "/terms/",
  "/privacy/",
  "/risk/",
  "/legal/",
  "/legal/refusals/",
];

const MIMES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
  ".txt": "text/plain; charset=utf-8",
  ".xml": "application/xml; charset=utf-8",
};

function startStaticServer(port) {
  return new Promise((resolve, reject) => {
    const server = createServer((req, res) => {
      let urlPath = decodeURIComponent(req.url.split("?")[0]);
      if (urlPath.endsWith("/")) urlPath += "index.html";
      const filePath = path.join(ROOT, urlPath);
      const resolved = path.resolve(filePath);
      if (!resolved.startsWith(ROOT)) {
        res.writeHead(403);
        res.end();
        return;
      }
      try {
        const data = readFileSync(resolved);
        const ext = path.extname(resolved);
        res.writeHead(200, { "Content-Type": MIMES[ext] || "application/octet-stream" });
        res.end(data);
      } catch {
        res.writeHead(404);
        res.end("Not found");
      }
    });
    server.listen(port, "127.0.0.1", () => resolve(server));
    server.on("error", reject);
  });
}

async function auditPage(page, baseUrl, route) {
  const issues = [];
  await page.goto(`${baseUrl}${route}`, { waitUntil: "networkidle" });
  await page.waitForTimeout(300);

  const overflow = await page.evaluate(() => {
    const doc = document.documentElement;
    const body = document.body;
    const sw = Math.max(doc.scrollWidth, body ? body.scrollWidth : 0);
    const cw = doc.clientWidth;
    return { scrollWidth: sw, clientWidth: cw, overflow: sw > cw + 1 };
  });
  if (overflow.overflow) {
    issues.push(`horizontal overflow scrollWidth=${overflow.scrollWidth} clientWidth=${overflow.clientWidth}`);
  }

  const tapIssues = await page.evaluate((minTap) => {
    function isTapTarget(el) {
      const tag = el.tagName.toLowerCase();
      if (tag === "button" || tag === "summary" || tag === "select" || tag === "textarea") {
        return true;
      }
      if (tag === "input") {
        const type = (el.getAttribute("type") || "text").toLowerCase();
        return type !== "hidden";
      }
      if (tag === "a") {
        if (el.closest("header, footer, nav")) return true;
        if (el.classList.contains("btn") || el.classList.contains("mark-link") || el.classList.contains("card")) {
          return true;
        }
        if (el.closest(".cta, .bill-toggle, .eyebrow, dialog")) return true;
        return false;
      }
      return false;
    }
    const bad = [];
    document.querySelectorAll("a, button, input, select, textarea, summary").forEach((el) => {
      if (!isTapTarget(el)) return;
      const style = window.getComputedStyle(el);
      if (style.display === "none" || style.visibility === "hidden") return;
      const rect = el.getBoundingClientRect();
      if (rect.width < 1 || rect.height < 1) return;
      if (rect.right < 0 || rect.left > window.innerWidth) return;
      if (rect.bottom < 0 || rect.top > window.innerHeight) return;
      const w = Math.max(rect.width, parseFloat(style.minWidth) || 0);
      const h = Math.max(rect.height, parseFloat(style.minHeight) || 0);
      if (w < minTap - 0.5 || h < minTap - 0.5) {
        const label =
          (el.getAttribute("aria-label") || el.textContent || "").trim().slice(0, 40) ||
          el.tagName;
        bad.push(`${el.tagName.toLowerCase()} "${label}" ${Math.round(w)}×${Math.round(h)}`);
      }
    });
    return bad.slice(0, 12);
  }, MIN_TAP);
  if (tapIssues.length) {
    issues.push(`touch targets < ${MIN_TAP}px: ${tapIssues.join("; ")}`);
  }

  const inputIssues = await page.evaluate((minPx) => {
    const bad = [];
    document.querySelectorAll("input, textarea, select").forEach((el) => {
      const type = (el.getAttribute("type") || "text").toLowerCase();
      if (type === "hidden" || type === "checkbox" || type === "radio") return;
      const fs = parseFloat(window.getComputedStyle(el).fontSize);
      if (fs < minPx - 0.1) {
        bad.push(`${el.tagName} name=${el.getAttribute("name") || "?"} fontSize=${fs}px`);
      }
    });
    return bad;
  }, MIN_INPUT_PX);
  if (inputIssues.length) {
    issues.push(`form controls < ${MIN_INPUT_PX}px: ${inputIssues.join("; ")}`);
  }

  return issues;
}

async function main() {
  const port = Number(process.argv.find((a) => a.startsWith("--port="))?.split("=")[1]) || 4173;
  const server = await startStaticServer(port);
  const baseUrl = `http://127.0.0.1:${port}`;
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext();
  const page = await context.newPage();

  const failures = [];

  for (const vp of VIEWPORTS) {
    await page.setViewportSize(vp);
    for (const route of MAIN_PAGES) {
      const issues = await auditPage(page, baseUrl, route);
      if (issues.length) {
        failures.push({ viewport: `${vp.width}px`, route, issues });
      }
    }
  }

  // Mobile nav open on home
  await page.setViewportSize(VIEWPORTS[0]);
  await page.goto(`${baseUrl}/`, { waitUntil: "networkidle" });
  const toggle = page.locator(".nav-toggle");
  if (await toggle.count()) {
    await toggle.click();
    await page.waitForTimeout(400);
    const navOnly = await page.evaluate(({ minTap, minPx }) => {
      const issues = [];
      const doc = document.documentElement;
      if (doc.scrollWidth > doc.clientWidth + 1) {
        issues.push(`horizontal overflow scrollWidth=${doc.scrollWidth}`);
      }
      document.querySelectorAll("header nav.site-nav a, header nav.site-nav button").forEach((el) => {
        const rect = el.getBoundingClientRect();
        if (rect.height < minTap - 0.5) {
          issues.push(`nav item height ${Math.round(rect.height)}: ${el.textContent?.trim().slice(0, 30)}`);
        }
      });
      return issues;
    }, { minTap: MIN_TAP, minPx: MIN_INPUT_PX });
    if (navOnly.length) {
      failures.push({ viewport: "320px (nav open)", route: "/", issues: navOnly });
    }
  }

  // Access dialog on home (hero CTA is in-viewport; nav drawer button is off-screen on mobile)
  await page.setViewportSize(VIEWPORTS[0]);
  await page.goto(`${baseUrl}/`, { waitUntil: "networkidle" });
  await page.evaluate(() => {
    document.documentElement.removeAttribute("data-nav-open");
  });
  const accessBtn = page.locator("main [data-open-access]").first();
  if (await accessBtn.count()) {
    await accessBtn.click();
    await page.locator("dialog.access").waitFor({ state: "visible", timeout: 5000 });
    const dlgIssues = await page.evaluate(
      ({ minTap, minPx }) => {
        const issues = [];
        const dlg = document.querySelector("dialog.access");
        if (!dlg || !dlg.open) return ["dialog not open"];
        const doc = document.documentElement;
        if (doc.scrollWidth > doc.clientWidth + 1) {
          issues.push("horizontal overflow with dialog open");
        }
        dlg
          .querySelectorAll('input[type="email"], button.close, button.btn, #access-send')
          .forEach((el) => {
            const style = window.getComputedStyle(el);
            if (style.display === "none" || style.visibility === "hidden") return;
            const rect = el.getBoundingClientRect();
            if (rect.height < minTap - 0.5 || rect.width < minTap - 0.5) {
              issues.push(`dialog control ${Math.round(rect.width)}×${Math.round(rect.height)}`);
            }
            if (el.matches('input[type="email"]')) {
              const fs = parseFloat(style.fontSize);
              if (fs < minPx) issues.push(`email input font ${fs}px`);
            }
          });
        return issues;
      },
      { minTap: MIN_TAP, minPx: MIN_INPUT_PX },
    );
    if (dlgIssues.length) {
      failures.push({ viewport: "320px", route: "/ (access dialog)", issues: dlgIssues });
    }
  }

  await browser.close();
  server.close();

  if (failures.length) {
    console.error("Mobile layout audit FAILED:\n");
    for (const f of failures) {
      console.error(`  [${f.viewport}] ${f.route}`);
      for (const i of f.issues) console.error(`    - ${i}`);
    }
    process.exit(1);
  }
  console.log(
    `Mobile layout audit passed: ${MAIN_PAGES.length} routes × ${VIEWPORTS.length} viewports (+ nav/dialog checks).`,
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});