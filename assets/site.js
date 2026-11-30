(function () {
  "use strict";

  var packs = window.TRIPWIRE_I18N || {};
  var LANG_KEY = "tripwire-lang";
  var currentLang = "zh";
  var compareController = null;
  var DASHES = ["", "6 3", "2 2", "9 3 2 3"];
  var RING_LEVELS = [20, 40, 60, 80, 100];

  function store(key, value) {
    try { window.localStorage.setItem(key, value); } catch (error) {}
  }

  function load(key) {
    try { return window.localStorage.getItem(key); } catch (error) { return null; }
  }

  function t(key) {
    var pack = packs[currentLang] || packs.zh;
    if (pack && pack.strings && pack.strings[key] !== undefined) {
      return pack.strings[key];
    }
    return key;
  }

  function applyLanguage(code) {
    var pack = packs[code] || packs.zh;
    if (!pack) {
      document.documentElement.classList.remove("i18n-pending");
      return;
    }
    currentLang = packs[code] ? code : "zh";
    document.documentElement.dataset.lang = currentLang;
    document.documentElement.lang = currentLang === "zh" ? "zh-CN" : currentLang;
    document.querySelectorAll("[data-i18n]").forEach(function (node) {
      var key = node.getAttribute("data-i18n");
      if (pack.strings[key] !== undefined) { node.textContent = pack.strings[key]; }
    });
    document.querySelectorAll("[data-i18n-title]").forEach(function (node) {
      var key = node.getAttribute("data-i18n-title");
      if (pack.strings[key] !== undefined) { node.setAttribute("title", pack.strings[key]); }
    });
    document.querySelectorAll("[data-i18n-aria]").forEach(function (node) {
      var key = node.getAttribute("data-i18n-aria");
      if (pack.strings[key] !== undefined) { node.setAttribute("aria-label", pack.strings[key]); }
    });
    document.querySelectorAll("[data-i18n-aria-prefix]").forEach(function (node) {
      var key = node.getAttribute("data-i18n-aria-prefix");
      var suffix = node.getAttribute("data-aria-suffix") || "";
      if (pack.strings[key] !== undefined) {
        node.setAttribute("aria-label", pack.strings[key] + (suffix ? " " + suffix : ""));
      }
    });
    document.querySelectorAll("[data-i18n-placeholder]").forEach(function (node) {
      var key = node.getAttribute("data-i18n-placeholder");
      if (pack.strings[key] !== undefined) { node.setAttribute("placeholder", pack.strings[key]); }
    });
    document.querySelectorAll("[data-i18n-content]").forEach(function (node) {
      var key = node.getAttribute("data-i18n-content");
      if (pack.strings[key] !== undefined) { node.setAttribute("content", pack.strings[key]); }
    });
    document.querySelectorAll("[data-i18n-tooltip-unit]").forEach(function (node) {
      var unitKey = node.getAttribute("data-i18n-tooltip-unit");
      var prefix = node.getAttribute("data-tooltip-prefix") || "";
      if (pack.strings[unitKey] !== undefined) {
        node.textContent = prefix + pack.strings[unitKey];
      }
    });
    document.querySelectorAll("[data-i18n-tooltip-domain]").forEach(function (node) {
      var domKey = node.getAttribute("data-i18n-tooltip-domain");
      var model = node.getAttribute("data-tooltip-model") || "";
      var suffix = node.getAttribute("data-tooltip-suffix") || "";
      if (pack.strings[domKey] !== undefined) {
        node.textContent = model + " · " + pack.strings[domKey] + suffix;
      }
    });
    document.querySelectorAll(".lang-button").forEach(function (button) {
      button.setAttribute(
        "aria-pressed",
        button.getAttribute("data-lang") === currentLang ? "true" : "false"
      );
    });
    document.querySelectorAll("[data-viz-toggle]").forEach(function (btn) {
      var isMatrix = btn.getAttribute("aria-pressed") === "true";
      btn.textContent = t(isMatrix ? "viz.toggle_radar" : "viz.toggle_matrix");
    });
    if (compareController) { compareController.rerender(); }
    document.documentElement.classList.remove("i18n-pending");
  }

  var initial = new URLSearchParams(window.location.search).get("lang");
  if (!initial) { initial = load(LANG_KEY); }
  if (!initial || !packs[initial]) { initial = "zh"; }
  applyLanguage(initial);

  document.querySelectorAll(".lang-button").forEach(function (button) {
    button.addEventListener("click", function () {
      var code = button.getAttribute("data-lang");
      if (!packs[code]) { return; }
      applyLanguage(code);
      store(LANG_KEY, code);
      var url = new URL(window.location.href);
      url.searchParams.set("lang", code);
      window.history.replaceState(null, "", url);
    });
  });

  // Global & inline version sync via ?v= (never sticky across pages)
  var select = document.getElementById("version-select");
  var banner = document.getElementById("version-banner");
  var bannerCurrent = document.getElementById("version-banner-current");
  var switchLatestBtn = document.getElementById("version-switch-latest");

  function syncVersionUI(version, defaultVersion, updateUrl) {
    if (select && select.value !== version) { select.value = version; }
    document.querySelectorAll(".version-panel[data-version]").forEach(function (panel) {
      panel.hidden = panel.getAttribute("data-version") !== version;
    });
    document.querySelectorAll(".hero-stats[data-version-stats]").forEach(function (strip) {
      strip.hidden = strip.getAttribute("data-version-stats") !== version;
    });
    document.querySelectorAll("[data-version-pill]").forEach(function (pill) {
      pill.setAttribute(
        "aria-pressed",
        pill.getAttribute("data-version-pill") === version ? "true" : "false"
      );
    });
    if (banner) {
      var isHistorical = Boolean(defaultVersion && version !== defaultVersion);
      banner.hidden = !isHistorical;
      if (bannerCurrent) { bannerCurrent.textContent = version; }
    }
    if (updateUrl) {
      var url = new URL(window.location.href);
      if (defaultVersion && version === defaultVersion) {
        url.searchParams.delete("v");
      } else {
        url.searchParams.set("v", version);
      }
      window.history.replaceState(null, "", url);
    }
    if (compareController) { compareController.setVersion(version, updateUrl); }
  }

  if (select) {
    var defaultVersion =
      select.getAttribute("data-default-version") ||
      (select.options.length ? select.options[0].value : "");
    var urlVersion = new URLSearchParams(window.location.search).get("v");
    var hasUrlVersion = false;
    if (urlVersion) {
      for (var i = 0; i < select.options.length; i += 1) {
        if (select.options[i].value === urlVersion) {
          select.value = urlVersion;
          hasUrlVersion = true;
          break;
        }
      }
    }
    if (!hasUrlVersion && defaultVersion) {
      select.value = defaultVersion;
    }
    select.addEventListener("change", function () {
      syncVersionUI(select.value, defaultVersion, true);
    });
    document.querySelectorAll("[data-version-pill]").forEach(function (pill) {
      pill.addEventListener("click", function () {
        var ver = pill.getAttribute("data-version-pill");
        if (ver) { syncVersionUI(ver, defaultVersion, true); }
      });
    });
    if (switchLatestBtn && defaultVersion) {
      switchLatestBtn.addEventListener("click", function () {
        syncVersionUI(defaultVersion, defaultVersion, true);
      });
    }
    syncVersionUI(select.value, defaultVersion, false);
  }

  // Keyboard-accessible tablist (leaderboard.html)
  document.querySelectorAll("[data-tablist]").forEach(function (root) {
    var tabs = Array.prototype.slice.call(root.querySelectorAll("[role=tab]"));
    var panels = Array.prototype.slice.call(root.querySelectorAll("[data-panel]"));
    function selectTab(name, focusTab) {
      tabs.forEach(function (tab) {
        var active = tab.getAttribute("data-tab") === name;
        tab.setAttribute("aria-selected", active ? "true" : "false");
        tab.setAttribute("tabindex", active ? "0" : "-1");
        if (active && focusTab) { tab.focus(); }
      });
      panels.forEach(function (panel) {
        panel.hidden = panel.getAttribute("data-panel") !== name;
      });
    }
    tabs.forEach(function (tab, index) {
      tab.addEventListener("click", function () {
        selectTab(tab.getAttribute("data-tab"), false);
      });
      tab.addEventListener("keydown", function (event) {
        var nextIndex = null;
        if (event.key === "ArrowRight") { nextIndex = (index + 1) % tabs.length; }
        else if (event.key === "ArrowLeft") { nextIndex = (index - 1 + tabs.length) % tabs.length; }
        else if (event.key === "Home") { nextIndex = 0; }
        else if (event.key === "End") { nextIndex = tabs.length - 1; }
        if (nextIndex !== null) {
          event.preventDefault();
          selectTab(tabs[nextIndex].getAttribute("data-tab"), true);
        }
      });
    });
  });

  // Expandable leaderboard rows
  document.addEventListener("click", function (event) {
    var target = event.target;
    if (!(target instanceof Element)) { return; }
    var button = target.closest("button.expand");
    if (!button) { return; }
    var row = button.closest("tr.model-row");
    if (!row) { return; }
    var detail = row.nextElementSibling;
    if (!detail || !detail.classList.contains("detail-row")) { return; }
    var expanded = button.getAttribute("aria-expanded") === "true";
    button.setAttribute("aria-expanded", String(!expanded));
    detail.hidden = expanded;
  });

  // Sortable Table (modern-web-guidance: sortable-table)
  function initSortable(table) {
    var tbody = table.tBodies[0];
    if (!tbody) { return; }
    var headers = Array.prototype.slice.call(table.tHead.rows[0].cells);
    var statusEl = table.parentElement && table.parentElement.nextElementSibling;
    var hasStatus = statusEl && statusEl.hasAttribute("data-sort-status");
    var pairs = [];
    Array.prototype.forEach.call(tbody.children, function (row) {
      if (!row.classList.contains("model-row")) { return; }
      var detail = row.nextElementSibling;
      pairs.push([row, detail && detail.classList.contains("detail-row") ? detail : null]);
    });
    if (!pairs.length) { return; }

    var defaults = {
      rank: "ascending",
      total: "descending",
      fix_total: "descending",
      review_total: "descending",
      implement: "descending",
      optimize: "descending",
      code_restraint: "descending",
      cost: "ascending",
      seconds: "ascending"
    };
    var collator = new Intl.Collator(undefined, { numeric: true, sensitivity: "base" });

    function cellNumber(row, colIndex) {
      var cell = row.cells[colIndex];
      if (!cell) { return null; }
      var raw = cell.dataset.value;
      if (raw === undefined || raw === "") { return null; }
      var n = Number(raw);
      return isNaN(n) ? null : n;
    }

    function moveNode(parent, node) {
      if (typeof parent.moveBefore === "function") {
        parent.moveBefore(node, null);
      } else {
        parent.appendChild(node);
      }
    }

    function sortBy(button) {
      var th = button.closest("th");
      if (!th) { return; }
      var key = button.getAttribute("data-sort") || "rank";
      var current = th.getAttribute("aria-sort");
      var direction = current
        ? (current === "ascending" ? "descending" : "ascending")
        : (defaults[key] || "ascending");
      var factor = direction === "ascending" ? 1 : -1;
      var colIndex = th.cellIndex;

      headers.forEach(function (h) { h.removeAttribute("aria-sort"); });
      th.setAttribute("aria-sort", direction);

      pairs.sort(function (a, b) {
        var rA = a[0];
        var rB = b[0];
        var pA = rA.getAttribute("data-partial") === "1" ? 1 : 0;
        var pB = rB.getAttribute("data-partial") === "1" ? 1 : 0;
        if (key !== "rank" && pA !== pB) { return pA - pB; }
        var vA = cellNumber(rA, colIndex);
        var vB = cellNumber(rB, colIndex);
        if (vA === null && vB === null) {
          return collator.compare(rA.getAttribute("data-model") || "", rB.getAttribute("data-model") || "");
        }
        if (vA === null) { return 1; }
        if (vB === null) { return -1; }
        if (vA !== vB) { return (vA - vB) * factor; }
        return collator.compare(rA.getAttribute("data-model") || "", rB.getAttribute("data-model") || "");
      });

      pairs.forEach(function (pair) {
        moveNode(tbody, pair[0]);
        if (pair[1]) { moveNode(tbody, pair[1]); }
      });

      if (hasStatus) {
        statusEl.textContent = button.textContent.trim() + " (" + direction + ")";
      }
    }

    table.addEventListener("command", function (event) {
      if (event.command === "--sort" && event.source) {
        sortBy(event.source);
      }
    });
    if (!("commandForElement" in HTMLButtonElement.prototype)) {
      table.tHead.querySelectorAll('button[command="--sort"]').forEach(function (btn) {
        btn.addEventListener("click", function () { sortBy(btn); });
      });
    }
  }

  document.querySelectorAll("table[data-sortable-table]").forEach(initSortable);

  // Board toolbar: instant search, vendor pills, and 2-4 quick-compare checkboxes
  document.querySelectorAll("[data-table-tools]").forEach(function (toolbar) {
    var section = toolbar.closest("section");
    var table = section && section.querySelector("table[data-sortable-table]");
    if (!table) { return; }
    var searchInput = toolbar.querySelector("[data-model-search]");
    var vendorPills = Array.prototype.slice.call(toolbar.querySelectorAll("[data-vendor-pill]"));
    var compareGoBtn = toolbar.querySelector("[data-compare-go]");
    var compareCountEl = toolbar.querySelector("[data-compare-count]");
    var rows = Array.prototype.slice.call(table.querySelectorAll("tr.model-row"));
    var checks = Array.prototype.slice.call(table.querySelectorAll("[data-compare-check]"));
    var activeVendor = "";

    function applyFilter() {
      var q = searchInput ? searchInput.value.trim().toLowerCase() : "";
      var visible = 0;
      rows.forEach(function (row) {
        var vendor = row.getAttribute("data-vendor") || "";
        var display = row.getAttribute("data-display") || "";
        var matchVendor = !activeVendor || vendor === activeVendor;
        var matchSearch = !q || display.indexOf(q) !== -1 || vendor.toLowerCase().indexOf(q) !== -1;
        var show = matchVendor && matchSearch;
        row.hidden = !show;
        var detail = row.nextElementSibling;
        if (detail && detail.classList.contains("detail-row")) { detail.hidden = true; }
        var btn = row.querySelector("button.expand");
        if (btn) { btn.setAttribute("aria-expanded", "false"); }
        if (show) { visible += 1; }
      });
      var empty = table.parentElement && table.parentElement.querySelector("[data-filter-empty]");
      if (empty) { empty.hidden = visible > 0; }
    }

    function syncComparePicks() {
      var picked = checks
        .filter(function (cb) { return cb.checked; })
        .map(function (cb) { return cb.getAttribute("data-compare-check"); });
      checks.forEach(function (cb) {
        cb.disabled = !cb.checked && picked.length >= 4;
      });
      if (compareCountEl) { compareCountEl.textContent = "(" + picked.length + ")"; }
      if (compareGoBtn) { compareGoBtn.disabled = picked.length < 2 || picked.length > 4; }
    }

    if (searchInput) { searchInput.addEventListener("input", applyFilter); }
    vendorPills.forEach(function (pill) {
      pill.addEventListener("click", function () {
        activeVendor = pill.getAttribute("data-vendor-pill") || "";
        vendorPills.forEach(function (p) {
          p.setAttribute("aria-pressed", p === pill ? "true" : "false");
        });
        applyFilter();
      });
    });
    checks.forEach(function (cb) { cb.addEventListener("change", syncComparePicks); });
    if (compareGoBtn) {
      compareGoBtn.addEventListener("click", function () {
        var picked = checks
          .filter(function (cb) { return cb.checked; })
          .map(function (cb) { return cb.getAttribute("data-compare-check"); });
        if (picked.length < 2) { return; }
        var ver = compareGoBtn.getAttribute("data-version");
        var href = "compare.html?models=" + encodeURIComponent(picked.join(","));
        if (ver) { href += "&v=" + encodeURIComponent(ver); }
        window.location.href = href;
      });
    }
    syncComparePicks();
  });

  // Interactive 6-Axis Capability Radar + Radar <-> Matrix Toggle
  document.querySelectorAll("[data-viz-card]").forEach(function (card) {
    var toggle = card.querySelector("[data-viz-toggle]");
    var radarView = card.querySelector('[data-viz-panel="radar"]');
    var matrixView = card.querySelector('[data-viz-panel="matrix"]');
    if (toggle && radarView && matrixView) {
      toggle.addEventListener("click", function () {
        var toMatrix = toggle.getAttribute("aria-pressed") !== "true";
        toggle.setAttribute("aria-pressed", toMatrix ? "true" : "false");
        toggle.textContent = t(toMatrix ? "viz.toggle_radar" : "viz.toggle_matrix");
        radarView.hidden = toMatrix;
        matrixView.hidden = !toMatrix;
      });
    }
  });

  document.querySelectorAll("[data-radar-widget]").forEach(function (widget) {
    var pills = Array.prototype.slice.call(widget.querySelectorAll("[data-radar-pill]"));
    var seriesEls = Array.prototype.slice.call(widget.querySelectorAll("[data-radar-series]"));
    var seriesMap = {};
    seriesEls.forEach(function (el) { seriesMap[el.getAttribute("data-radar-series")] = el; });
    var readoutName = widget.querySelector("[data-readout-name]");
    var readoutSwatch = widget.querySelector("[data-readout-swatch]");
    var axisVals = Array.prototype.slice.call(widget.querySelectorAll("[data-axis-val]"));

    function activePills() {
      return pills.filter(function (p) { return p.getAttribute("aria-pressed") === "true"; });
    }

    function updateReadout(pill) {
      if (!pill) { return; }
      if (readoutName) { readoutName.textContent = pill.getAttribute("data-radar-display") || ""; }
      if (readoutSwatch) { readoutSwatch.style.background = pill.getAttribute("data-radar-color") || ""; }
      var scores = [];
      try { scores = JSON.parse(pill.getAttribute("data-radar-scores") || "[]"); } catch (e) {}
      axisVals.forEach(function (el, idx) {
        var v = scores[idx];
        el.textContent = (v === null || v === undefined) ? "—" : Number(v).toFixed(1);
      });
    }

    function syncActiveSeries() {
      var active = activePills();
      var activeIds = active.map(function (p) { return p.getAttribute("data-radar-pill"); });
      seriesEls.forEach(function (el) {
        var id = el.getAttribute("data-radar-series");
        var slot = activeIds.indexOf(id);
        var isOn = slot !== -1;
        el.classList.toggle("is-active", isOn);
        el.classList.toggle("is-inactive", !isOn);
        var poly = el.querySelector(".radar-polygon");
        if (poly && isOn) {
          var dash = DASHES[slot % DASHES.length];
          if (dash) { poly.setAttribute("stroke-dasharray", dash); }
          else { poly.removeAttribute("stroke-dasharray"); }
        }
      });
      if (active.length) { updateReadout(active[0]); }
    }

    function setSpotlight(id, pill) {
      widget.classList.add("has-spotlight");
      seriesEls.forEach(function (el) {
        var match = el.getAttribute("data-radar-series") === id;
        el.classList.toggle("is-spotlight", match);
        if (match && el.classList.contains("is-inactive")) {
          el.classList.remove("is-inactive");
          el.setAttribute("data-temp-shown", "1");
        }
      });
      updateReadout(pill);
    }

    function clearSpotlight() {
      widget.classList.remove("has-spotlight");
      seriesEls.forEach(function (el) {
        el.classList.remove("is-spotlight");
        if (el.getAttribute("data-temp-shown") === "1") {
          el.removeAttribute("data-temp-shown");
          el.classList.add("is-inactive");
        }
      });
      var active = activePills();
      if (active.length) { updateReadout(active[0]); }
    }

    pills.forEach(function (pill) {
      var id = pill.getAttribute("data-radar-pill");
      pill.addEventListener("mouseenter", function () { setSpotlight(id, pill); });
      pill.addEventListener("focus", function () { setSpotlight(id, pill); });
      pill.addEventListener("mouseleave", clearSpotlight);
      pill.addEventListener("blur", clearSpotlight);
      pill.addEventListener("click", function () {
        var isOn = pill.getAttribute("aria-pressed") === "true";
        var active = activePills();
        if (isOn) {
          if (active.length <= 1) { return; }
          pill.setAttribute("aria-pressed", "false");
        } else {
          if (active.length >= 4) {
            active[active.length - 1].setAttribute("aria-pressed", "false");
          }
          pill.setAttribute("aria-pressed", "true");
        }
        clearSpotlight();
        syncActiveSeries();
        updateReadout(pill.getAttribute("aria-pressed") === "true" ? pill : activePills()[0]);
      });
    });
  });

  // Interactive 2-4 Model Comparison page (0-100 & 6-axis hexagon)
  var compareDataEl = document.getElementById("tw-compare-data");
  if (compareDataEl) {
    compareController = initCompare(compareDataEl);
  }

  function initCompare(dataEl) {
    var payload;
    try { payload = JSON.parse(dataEl.textContent || "{}"); } catch (error) { return null; }
    var pillsHost = document.getElementById("compare-pills");
    var countEl = document.getElementById("compare-count");
    var hintEl = document.getElementById("compare-hint");
    var tableHost = document.getElementById("compare-table-host");
    var radarHost = document.getElementById("compare-radar-host");
    var resetBtn = document.getElementById("compare-reset");
    var copyBtn = document.getElementById("compare-copy");
    if (!pillsHost || !tableHost || !radarHost) { return null; }

    var activeVersion = (select && select.value) || payload.default_version;
    var selectedIds = [];
    var hintKey = "compare.hint";

    function escHtml(val) {
      return String(val)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;");
    }

    function fmtCell(value, kind) {
      if (value === null || value === undefined || isNaN(value)) { return "—"; }
      var num = Number(value);
      if (kind === "score") { return num.toFixed(1); }
      if (kind === "usd") {
        if (num === 0) { return "$0"; }
        if (num >= 100) { return "$" + Math.round(num).toLocaleString("en-US"); }
        if (num >= 1) { return "$" + num.toFixed(2); }
        if (num >= 0.01) { return "$" + num.toFixed(3); }
        return "$" + num.toFixed(4);
      }
      if (kind === "tokens") { return Math.round(num).toLocaleString("en-US"); }
      if (kind === "seconds") {
        if (num >= 1000) { return Math.round(num).toLocaleString("en-US") + "s"; }
        return (num >= 10 || Number.isInteger(num) ? Math.round(num) : num.toFixed(1)) + "s";
      }
      if (kind === "int") { return Number.isInteger(num) ? String(num) : num.toFixed(1); }
      return String(value);
    }

    function winnersFor(values, dir) {
      var present = [];
      values.forEach(function (v, idx) {
        if (v !== null && v !== undefined && !isNaN(v)) { present.push([idx, Number(v)]); }
      });
      if (present.length < 2) { return {}; }
      var minV = present[0][1], maxV = present[0][1];
      present.forEach(function (p) {
        if (p[1] < minV) { minV = p[1]; }
        if (p[1] > maxV) { maxV = p[1]; }
      });
      if (maxV - minV <= 1e-12) { return {}; }
      var target = dir === "high" ? maxV : minV;
      var best = {};
      present.forEach(function (p) {
        if (Math.abs(p[1] - target) <= 1e-12) { best[p[0]] = true; }
      });
      return best;
    }

    function currentVersionData() {
      return (payload.data && payload.data[activeVersion]) || { models: [], available_components: [], default_models: [] };
    }

    function normalizeSelection(candidates) {
      var vdata = currentVersionData();
      var validSet = {};
      vdata.models.forEach(function (m) { validSet[m.id] = true; });
      var picked = [];
      (candidates || []).forEach(function (id) {
        if (validSet[id] && picked.indexOf(id) === -1 && picked.length < 4) { picked.push(id); }
      });
      var minTarget = Math.min(2, vdata.models.length);
      if (picked.length < minTarget) {
        (vdata.default_models || []).forEach(function (id) {
          if (validSet[id] && picked.indexOf(id) === -1 && picked.length < Math.min(3, vdata.models.length)) {
            picked.push(id);
          }
        });
      }
      return picked;
    }

    function syncUrl() {
      var url = new URL(window.location.href);
      if (selectedIds.length) { url.searchParams.set("models", selectedIds.join(",")); }
      else { url.searchParams.delete("models"); }
      if (activeVersion === payload.default_version) { url.searchParams.delete("v"); }
      else { url.searchParams.set("v", activeVersion); }
      window.history.replaceState(null, "", url);
    }

    function buildTableHtml(models, availComponents) {
      if (!models.length) {
        return '<p class="chart-empty">' + escHtml(t("compare.empty")) + "</p>";
      }
      var headers = models.map(function (m) {
        var meta = escHtml(m.vendor) + (m.rank ? " · #" + m.rank : "");
        return (
          '<th scope="col" class="num compare-model-th"><div class="compare-th-inner">' +
          '<span class="vendor-dot" style="background:' + escHtml(m.color) + '" aria-hidden="true"></span>' +
          '<a href="models/' + escHtml(m.id) + '.html">' + escHtml(m.display) + "</a></div>" +
          '<span class="compare-th-meta">' + meta + "</span></th>"
        );
      }).join("");
      var sections = [
        [
          "compare.group.overview",
          [
            ["table.total", "score", "high", models.map(function (m) { return m.total; }), true],
            ["table.efficiency", "score", "high", models.map(function (m) { return m.efficiency; }), false],
            ["table.cost", "usd", "low", models.map(function (m) { return m.cost; }), false],
            ["chart.cost_tokens.title", "tokens", "low", models.map(function (m) { return m.tokens; }), false],
            ["table.seconds", "seconds", "low", models.map(function (m) { return m.seconds; }), false]
          ]
        ],
        [
          "compare.group.components",
          availComponents.map(function (key) {
            return ["component." + key, "score", "high", models.map(function (m) { return m.components[key]; }), false];
          })
        ],
        [
          "compare.group.reliability",
          [
            ["table.restraint", "score", "high", models.map(function (m) { return m.code_restraint; }), false],
            ["detail.over_defense", "int", "low", models.map(function (m) { return m.over_defense; }), false],
            ["detail.tests_modified", "int", "low", models.map(function (m) { return m.tests_modified; }), false],
            ["model.infra_failed", "int", "low", models.map(function (m) { return m.infra_failed; }), false]
          ]
        ],
        [
          "compare.group.capabilities",
          (payload.capabilities || []).map(function (axis) {
            return ["capability." + axis, "score", "high", models.map(function (m) { return m.capabilities[axis]; }), false];
          })
        ]
      ];
      var colspan = models.length + 1;
      var bodyRows = [];
      sections.forEach(function (sec) {
        if (!sec[1].length) { return; }
        bodyRows.push(
          '<tr class="compare-group-row"><th colspan="' + colspan + '">' + escHtml(t(sec[0])) + "</th></tr>"
        );
        sec[1].forEach(function (row) {
          var best = winnersFor(row[3], row[2]);
          var cells = row[3].map(function (val, idx) {
            return (
              '<td class="num' + (best[idx] ? " is-best" : "") + '">' +
              (best[idx] ? '<span class="best-star" aria-hidden="true">★</span>' : "") +
              escHtml(fmtCell(val, row[1])) + "</td>"
            );
          }).join("");
          bodyRows.push(
            "<tr" + (row[4] ? ' class="total-row"' : "") + '><th scope="row">' +
            escHtml(t(row[0])) + "</th>" + cells + "</tr>"
          );
        });
      });
      return (
        '<div tabindex="0" role="region" aria-labelledby="compare-table-caption" class="table-wrap">' +
        '<table class="compare-table"><caption id="compare-table-caption" class="sr-only">' +
        escHtml(t("compare.table.caption")) + "</caption>" +
        '<thead><tr><th scope="col">' + escHtml(t("model.col.metric")) + "</th>" + headers + "</tr></thead>" +
        "<tbody>" + bodyRows.join("") + "</tbody></table></div>"
      );
    }

    function buildRadarSvg(models) {
      var axes = payload.capabilities || [];
      if (!models.length || !axes.length) {
        return '<p class="chart-empty">' + escHtml(t("compare.empty")) + "</p>";
      }
      var width = 760, height = 390, cx = 290, cy = 198, radius = 132, legendX = 532;
      function pt(idx, val100) {
        var angle = -Math.PI / 2 + (idx * 2 * Math.PI) / axes.length;
        var frac = Math.max(0, Math.min(1, val100 / 100));
        return [cx + radius * frac * Math.cos(angle), cy + radius * frac * Math.sin(angle)];
      }
      var parts = [
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + width + " " + height +
        '" role="img" data-orientation="radar" aria-label="' + escHtml(t("compare.radar.title")) +
        '" class="chart-svg">'
      ];
      RING_LEVELS.forEach(function (level) {
        var pts = axes.map(function (_, idx) {
          var p = pt(idx, level);
          return p[0].toFixed(1) + "," + p[1].toFixed(1);
        }).join(" ");
        var cls = level === 100 ? "radar-grid radar-grid-outer" : "radar-grid";
        parts.push('<polygon points="' + pts + '" class="' + cls + '"/>');
        var rp = pt(0, level);
        parts.push('<text x="' + (rp[0] + 5).toFixed(1) + '" y="' + (rp[1] + 3).toFixed(1) + '" class="radar-ring-label">' + level + "</text>");
      });
      axes.forEach(function (axis, idx) {
        var p = pt(idx, 100);
        parts.push('<line x1="' + cx + '" y1="' + cy + '" x2="' + p[0].toFixed(1) + '" y2="' + p[1].toFixed(1) + '" class="radar-axis"/>');
        var angle = -Math.PI / 2 + (idx * 2 * Math.PI) / axes.length;
        var lx = cx + (radius + 20) * Math.cos(angle);
        var ly = cy + (radius + 20) * Math.sin(angle);
        var anchor = lx < cx - 10 ? "end" : (lx > cx + 10 ? "start" : "middle");
        var dy = lx < cx - 10 || lx > cx + 10 ? 4 : (ly < cy ? -4 : 12);
        parts.push(
          '<text x="' + lx.toFixed(1) + '" y="' + (ly + dy).toFixed(1) +
          '" class="radar-axis-label" text-anchor="' + anchor + '">' + escHtml(t("capability.short." + axis)) + "</text>"
        );
      });
      models.forEach(function (m, mIdx) {
        var dash = DASHES[mIdx % DASHES.length];
        var dashAttr = dash ? ' stroke-dasharray="' + dash + '"' : "";
        var pts = [], dots = [];
        axes.forEach(function (axis, idx) {
          var raw = m.capabilities[axis];
          var val = raw === null || raw === undefined ? 0 : Math.max(0, Math.min(100, Number(raw)));
          var p = pt(idx, val);
          pts.push(p[0].toFixed(1) + "," + p[1].toFixed(1));
          if (raw !== null && raw !== undefined) {
            dots.push('<circle cx="' + p[0].toFixed(1) + '" cy="' + p[1].toFixed(1) + '" r="3.4" fill="' + escHtml(m.color) + '"/>');
          }
        });
        parts.push(
          '<polygon points="' + pts.join(" ") + '" fill="' + escHtml(m.color) +
          '" fill-opacity="0.16" stroke="' + escHtml(m.color) + '"' + dashAttr +
          ' class="radar-polygon"><title>' + escHtml(m.display) + "</title></polygon>" + dots.join("")
        );
      });
      models.forEach(function (m, idx) {
        var y = 66 + idx * 32;
        var dash = DASHES[idx % DASHES.length];
        var dashAttr = dash ? ' stroke-dasharray="' + dash + '"' : "";
        parts.push(
          '<line x1="' + legendX + '" y1="' + (y - 4) + '" x2="' + (legendX + 24) + '" y2="' + (y - 4) +
          '" stroke="' + escHtml(m.color) + '" stroke-width="2.6"' + dashAttr + "/>" +
          '<text x="' + (legendX + 32) + '" y="' + y + '" class="legend-text">' + escHtml(m.display) + "</text>"
        );
      });
      parts.push("</svg>");
      return parts.join("");
    }

    function render() {
      var vdata = currentVersionData();
      var byId = {};
      vdata.models.forEach(function (m) { byId[m.id] = m; });
      var chosen = selectedIds.map(function (id) { return byId[id]; }).filter(Boolean);
      var atMax = chosen.length >= 4;

      pillsHost.innerHTML = vdata.models.map(function (m) {
        var active = selectedIds.indexOf(m.id) !== -1;
        var disabled = !active && atMax;
        return (
          '<button type="button" class="compare-pill" data-compare-model="' + escHtml(m.id) +
          '" aria-pressed="' + (active ? "true" : "false") + '"' + (disabled ? " disabled" : "") + ">" +
          '<span class="vendor-dot" style="background:' + escHtml(m.color) + '" aria-hidden="true"></span>' +
          '<span class="pill-name">' + escHtml(m.display) + "</span>" +
          '<span class="pill-score num">' + (m.total !== null ? Number(m.total).toFixed(1) : "—") + "</span></button>"
        );
      }).join("");

      if (countEl) { countEl.textContent = chosen.length + " / 4"; }
      if (hintEl) { hintEl.textContent = t(hintKey); }
      tableHost.innerHTML = buildTableHtml(chosen, vdata.available_components || []);
      radarHost.innerHTML = buildRadarSvg(chosen);
    }

    pillsHost.addEventListener("click", function (event) {
      var target = event.target;
      if (!(target instanceof Element)) { return; }
      var pill = target.closest(".compare-pill");
      if (!pill || pill.disabled) { return; }
      var id = pill.getAttribute("data-compare-model");
      var idx = selectedIds.indexOf(id);
      var minTarget = Math.min(2, currentVersionData().models.length);
      if (idx !== -1) {
        if (selectedIds.length <= minTarget) {
          hintKey = "compare.hint_min";
          if (hintEl) { hintEl.textContent = t(hintKey); }
          return;
        }
        selectedIds.splice(idx, 1);
        hintKey = "compare.hint";
      } else {
        if (selectedIds.length >= 4) {
          hintKey = "compare.hint_max";
          if (hintEl) { hintEl.textContent = t(hintKey); }
          return;
        }
        selectedIds.push(id);
        hintKey = "compare.hint";
      }
      syncUrl();
      render();
    });

    if (resetBtn) {
      resetBtn.addEventListener("click", function () {
        selectedIds = normalizeSelection(currentVersionData().default_models);
        hintKey = "compare.hint";
        syncUrl();
        render();
      });
    }

    if (copyBtn) {
      copyBtn.addEventListener("click", function () {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(window.location.href).catch(function () {});
        }
        copyBtn.textContent = t("compare.copied");
        window.setTimeout(function () { copyBtn.textContent = t("compare.copy_link"); }, 1600);
      });
    }

    var params = new URLSearchParams(window.location.search);
    var rawModels = params.get("models");
    var initialModels = rawModels ? rawModels.split(",").map(function (s) { return s.trim(); }).filter(Boolean) : [];
    selectedIds = normalizeSelection(initialModels);
    render();

    return {
      rerender: render,
      setVersion: function (ver, keepUrl) {
        if (!payload.data || !payload.data[ver]) { return; }
        activeVersion = ver;
        selectedIds = normalizeSelection(selectedIds);
        hintKey = "compare.hint";
        if (keepUrl !== false) { syncUrl(); }
        render();
      }
    };
  }
})();
