(function () {
  "use strict";

  var packs = window.TRIPWIRE_I18N || {};
  var LANG_KEY = "tripwire-lang";
  var currentLang = "zh";
  var compareController = null;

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

  // Version switching via URL ?v= (defaults to latest; never sticky across pages)
  var select = document.getElementById("version-select");
  var banner = document.getElementById("version-banner");
  var bannerCurrent = document.getElementById("version-banner-current");
  var switchLatestBtn = document.getElementById("version-switch-latest");

  function syncVersionUI(version, defaultVersion, updateUrl) {
    document.querySelectorAll(".version-panel[data-version]").forEach(function (panel) {
      panel.hidden = panel.getAttribute("data-version") !== version;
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
    if (compareController) { compareController.setVersion(version, false); }
  }

  if (select) {
    var defaultVersion =
      select.getAttribute("data-default-version") ||
      (select.options.length ? select.options[select.options.length - 1].value : "");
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
    if (switchLatestBtn && defaultVersion) {
      switchLatestBtn.addEventListener("click", function () {
        select.value = defaultVersion;
        syncVersionUI(defaultVersion, defaultVersion, true);
      });
    }
    syncVersionUI(select.value, defaultVersion, false);
  }

  // Keyboard-accessible tablist (ArrowLeft, ArrowRight, Home, End + roving tabindex)
  document.querySelectorAll("[data-tablist]").forEach(function (root) {
    var tabs = Array.prototype.slice.call(root.querySelectorAll("[role=tab]"));
    var panels = Array.prototype.slice.call(root.querySelectorAll("[data-panel]"));
    function selectTab(name, focusTab) {
      tabs.forEach(function (tab) {
        var active = tab.getAttribute("data-tab") === name;
        tab.setAttribute("aria-selected", active ? "true" : "false");
        tab.setAttribute("tabindex", active ? "0" : "-1");
        if (active && focusTab) {
          tab.focus();
          if (tab.scrollIntoView) {
            tab.scrollIntoView({ block: "nearest", inline: "nearest" });
          }
        }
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
        if (event.key === "ArrowRight") {
          nextIndex = (index + 1) % tabs.length;
        } else if (event.key === "ArrowLeft") {
          nextIndex = (index - 1 + tabs.length) % tabs.length;
        } else if (event.key === "Home") {
          nextIndex = 0;
        } else if (event.key === "End") {
          nextIndex = tabs.length - 1;
        }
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

  function rowNumber(row, key) {
    var text = row.getAttribute("data-" + key);
    if (text === null || text === "") { return null; }
    var value = Number(text);
    return isNaN(value) ? null : value;
  }

  function initSortable(table) {
    var tbody = table.tBodies[0];
    if (!tbody) { return; }
    var headers = Array.prototype.slice.call(
      table.querySelectorAll("th[data-sort-column]")
    );
    var pairs = [];
    Array.prototype.forEach.call(tbody.children, function (row) {
      if (!row.classList.contains("model-row")) { return; }
      var detail = row.nextElementSibling;
      pairs.push([
        row,
        detail && detail.classList.contains("detail-row") ? detail : null
      ]);
    });
    if (!pairs.length) { return; }

    var defaults = { rank: 1, total: -1, value: -1, efficiency: -1, seconds: 1 };
    var sortKey = "rank";
    var direction = 1;

    function tie(a, b) {
      return a[0].getAttribute("data-model").localeCompare(
        b[0].getAttribute("data-model")
      );
    }

    function compare(a, b) {
      var rowA = a[0];
      var rowB = b[0];
      var partialA = rowA.getAttribute("data-partial") === "1" ? 1 : 0;
      var partialB = rowB.getAttribute("data-partial") === "1" ? 1 : 0;
      if (sortKey !== "rank" && partialA !== partialB) { return partialA - partialB; }
      var valueA = rowNumber(rowA, sortKey);
      var valueB = rowNumber(rowB, sortKey);
      if (valueA === null && valueB === null) { return tie(a, b); }
      if (valueA === null) { return 1; }
      if (valueB === null) { return -1; }
      if (valueA !== valueB) { return (valueA - valueB) * direction; }
      return tie(a, b);
    }

    function apply() {
      pairs.sort(compare);
      pairs.forEach(function (pair) {
        tbody.appendChild(pair[0]);
        if (pair[1]) { tbody.appendChild(pair[1]); }
      });
      headers.forEach(function (th) {
        var active = th.getAttribute("data-sort-column") === sortKey;
        th.setAttribute(
          "aria-sort",
          active ? (direction === 1 ? "ascending" : "descending") : "none"
        );
      });
    }

    headers.forEach(function (th) {
      var button = th.querySelector(".sort-button");
      if (!button) { return; }
      button.addEventListener("click", function () {
        var key = button.getAttribute("data-sort");
        if (key === sortKey) {
          direction = -direction;
        } else {
          sortKey = key;
          direction = defaults[key] || 1;
        }
        apply();
      });
    });
    apply();
  }

  document.querySelectorAll("table[data-sortable-table]").forEach(initSortable);

  document.querySelectorAll("[data-vendor-filter]").forEach(function (filter) {
    var section = filter.closest(".report-section");
    var table = section && section.querySelector("table[data-sortable-table]");
    if (!table) { return; }
    var rows = Array.prototype.slice.call(
      table.querySelectorAll("tr.model-row")
    );
    function applyFilter() {
      var vendor = filter.value;
      var visible = 0;
      rows.forEach(function (row) {
        var show = !vendor || row.getAttribute("data-vendor") === vendor;
        row.hidden = !show;
        var detail = row.nextElementSibling;
        if (detail && detail.classList.contains("detail-row")) {
          detail.hidden = true;
        }
        var button = row.querySelector("button.expand");
        if (button) { button.setAttribute("aria-expanded", "false"); }
        if (show) { visible += 1; }
      });
      var empty = table.parentElement.querySelector("[data-filter-empty]");
      if (empty) { empty.hidden = visible > 0; }
    }
    filter.addEventListener("change", applyFilter);
    applyFilter();
  });

  // Interactive 2-4 Model Comparison page
  var compareDataEl = document.getElementById("tw-compare-data");
  if (compareDataEl) {
    compareController = initCompare(compareDataEl);
  }

  function initCompare(dataEl) {
    var payload;
    try {
      payload = JSON.parse(dataEl.textContent || "{}");
    } catch (error) {
      return null;
    }
    var pillsHost = document.getElementById("compare-pills");
    var countEl = document.getElementById("compare-count");
    var hintEl = document.getElementById("compare-hint");
    var tableHost = document.getElementById("compare-table-host");
    var radarHost = document.getElementById("compare-radar-host");
    var resetBtn = document.getElementById("compare-reset");
    var copyBtn = document.getElementById("compare-copy");
    if (!pillsHost || !tableHost || !radarHost) { return null; }

    var DASHES = ["", "6 3", "2 2", "9 3 2 3"];
    var activeVersion =
      (select && select.value) || payload.default_version;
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
      if (kind === "score") { return Number(value).toFixed(3); }
      if (kind === "usd") {
        if (value === 0) { return "0"; }
        return value >= 1000 ? Math.round(value).toLocaleString("en-US") : Number(value).toPrecision(3);
      }
      if (kind === "value") { return Number(value).toFixed(2); }
      if (kind === "tokens") { return Math.round(value).toLocaleString("en-US"); }
      if (kind === "seconds") {
        return value >= 1000 ? Math.round(value).toLocaleString("en-US") : Number(value).toPrecision(3);
      }
      if (kind === "int") {
        return Number.isInteger(value) ? String(value) : Number(value).toFixed(2);
      }
      return String(value);
    }

    function winnersFor(values, dir) {
      var present = [];
      values.forEach(function (v, idx) {
        if (v !== null && v !== undefined && !isNaN(v)) { present.push([idx, Number(v)]); }
      });
      if (present.length < 2) { return {}; }
      var minV = present[0][1];
      var maxV = present[0][1];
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
        if (validSet[id] && picked.indexOf(id) === -1 && picked.length < 4) {
          picked.push(id);
        }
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
      if (selectedIds.length) {
        url.searchParams.set("models", selectedIds.join(","));
      } else {
        url.searchParams.delete("models");
      }
      if (activeVersion === payload.default_version) {
        url.searchParams.delete("v");
      } else {
        url.searchParams.set("v", activeVersion);
      }
      window.history.replaceState(null, "", url);
    }

    function buildTableHtml(models, availComponents) {
      if (!models.length) {
        return '<p class="chart-empty">' + escHtml(t("compare.empty")) + "</p>";
      }
      var headers = models.map(function (m) {
        var meta = escHtml(m.vendor) + (m.rank ? " · #" + m.rank : "");
        return (
          '<th class="num compare-model-th"><div class="compare-th-inner">' +
          '<span class="vendor-swatch" style="background:' + escHtml(m.color) + '" aria-hidden="true"></span>' +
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
            ["chart.cost_usd.title", "usd", "low", models.map(function (m) { return m.cost; }), false],
            ["table.value", "value", "high", models.map(function (m) { return m.value; }), false],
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
            ["detail.over_defense", "int", "low", models.map(function (m) { return m.over_defense; }), false],
            ["detail.tests_modified", "int", "low", models.map(function (m) { return m.tests_modified; }), false],
            ["model.infra_failed", "int", "low", models.map(function (m) { return m.infra_failed; }), false]
          ]
        ],
        [
          "compare.group.domains",
          (payload.domains || []).map(function (dom) {
            return ["domain." + dom, "score", "high", models.map(function (m) { return m.domains[dom]; }), false];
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
            return '<td class="num' + (best[idx] ? " is-best" : "") + '">' + escHtml(fmtCell(val, row[1])) + "</td>";
          }).join("");
          bodyRows.push(
            "<tr" + (row[4] ? ' class="total-row"' : "") + '><th scope="row">' +
            escHtml(t(row[0])) + "</th>" + cells + "</tr>"
          );
        });
      });
      return (
        '<div class="table-wrap" tabindex="0"><table class="compare-table">' +
        '<caption class="sr-only">' + escHtml(t("compare.table.caption")) + "</caption>" +
        '<thead><tr><th>' + escHtml(t("model.col.metric")) + "</th>" + headers + "</tr></thead>" +
        "<tbody>" + bodyRows.join("") + "</tbody></table></div>"
      );
    }

    function buildRadarSvg(models) {
      var domains = payload.domains || [];
      if (!models.length || !domains.length) {
        return '<p class="chart-empty">' + escHtml(t("compare.empty")) + "</p>";
      }
      var width = 860, height = 410, cx = 330, cy = 208, radius = 138, legendX = 636;
      function pt(idx, val) {
        var angle = -Math.PI / 2 + (idx * 2 * Math.PI) / domains.length;
        return [cx + radius * val * Math.cos(angle), cy + radius * val * Math.sin(angle)];
      }
      var parts = [
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + width + " " + height +
        '" role="img" data-orientation="radar" aria-label="' + escHtml(t("compare.radar.title")) +
        '" class="chart-svg">'
      ];
      [0.25, 0.5, 0.75, 1.0].forEach(function (level) {
        var pts = domains.map(function (_, idx) {
          var p = pt(idx, level);
          return p[0].toFixed(1) + "," + p[1].toFixed(1);
        }).join(" ");
        parts.push('<polygon points="' + pts + '" class="radar-grid"/>');
      });
      domains.forEach(function (dom, idx) {
        var p = pt(idx, 1.0);
        parts.push('<line x1="' + cx + '" y1="' + cy + '" x2="' + p[0].toFixed(1) + '" y2="' + p[1].toFixed(1) + '" class="radar-axis"/>');
        var lp = pt(idx, (radius + 16) / radius);
        var anchor = lp[0] < cx - 8 ? "end" : (lp[0] > cx + 8 ? "start" : "middle");
        parts.push(
          '<text x="' + lp[0].toFixed(1) + '" y="' + (lp[1] + 3.5).toFixed(1) +
          '" class="axis-text" text-anchor="' + anchor + '">' + escHtml(t("domain.short." + dom)) + "</text>"
        );
      });
      models.forEach(function (m, mIdx) {
        var dash = DASHES[mIdx % DASHES.length];
        var dashAttr = dash ? ' stroke-dasharray="' + dash + '"' : "";
        var pts = [];
        var dots = [];
        domains.forEach(function (dom, idx) {
          var raw = m.domains[dom];
          var val = raw === null || raw === undefined ? 0 : Math.max(0, Math.min(1, Number(raw)));
          var p = pt(idx, val);
          pts.push(p[0].toFixed(1) + "," + p[1].toFixed(1));
          if (raw !== null && raw !== undefined) {
            dots.push('<circle cx="' + p[0].toFixed(1) + '" cy="' + p[1].toFixed(1) + '" r="3.2" fill="' + escHtml(m.color) + '"/>');
          }
        });
        parts.push(
          '<polygon points="' + pts.join(" ") + '" fill="' + escHtml(m.color) +
          '" fill-opacity="0.14" stroke="' + escHtml(m.color) + '"' + dashAttr +
          ' class="radar-polygon"><title>' + escHtml(m.display) + "</title></polygon>"
        );
        parts.push(dots.join(""));
      });
      models.forEach(function (m, idx) {
        var y = 56 + idx * 28;
        var dash = DASHES[idx % DASHES.length];
        var dashAttr = dash ? ' stroke-dasharray="' + dash + '"' : "";
        parts.push(
          '<line x1="' + legendX + '" y1="' + (y - 4) + '" x2="' + (legendX + 24) + '" y2="' + (y - 4) +
          '" stroke="' + escHtml(m.color) + '" stroke-width="2.4"' + dashAttr + "/>" +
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
          '<span class="vendor-swatch" style="background:' + escHtml(m.color) + '" aria-hidden="true"></span>' +
          '<span class="pill-name">' + escHtml(m.display) + "</span>" +
          '<span class="pill-score">' + (m.total !== null ? Number(m.total).toFixed(3) : "—") + "</span></button>"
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
