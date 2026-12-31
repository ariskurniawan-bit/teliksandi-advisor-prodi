/* ==========================================================================
   Teliksandi Advisor & Prodi — Form Live Search Autocomplete (v1.0.0)
   - Contributors: live search on Family Name, Given Name, or NIDN/NIDK
     -> auto-fills all 3 fields on click; 100% flexible manual typing!
   - Department: searchable combobox with KODEPRODI{code}#{name} format!
   - Works on EPrints 3.3.x & 3.4.x deposit/review forms (incl. new rows)
   ========================================================================== */
(function () {
  "use strict";

  var LOOKUP_URL = null;
  var prodiCache = null;
  var prodiMode = "flexible";
  var idPrefixMode = "nidn_all";
  var activePopup = null;
  var debounceTimers = {};

  function detectCgiPath() {
    var path = window.location.pathname || "";
    var m = path.match(/^(.*?)\/cgi\/users\//);
    if (m) return m[1] + "/cgi";
    return "/cgi";
  }

  function closePopup() {
    if (activePopup && activePopup.parentNode) {
      activePopup.parentNode.removeChild(activePopup);
    }
    activePopup = null;
  }

  function ensurePopup(anchor) {
    closePopup();
    var pop = document.createElement("div");
    pop.className = "ts-ap-ac-popup";
    var rect = anchor.getBoundingClientRect();
    pop.style.left = (window.scrollX + rect.left) + "px";
    pop.style.top = (window.scrollY + rect.bottom + 2) + "px";
    pop.style.minWidth = Math.max(rect.width, 290) + "px";
    pop.style.maxWidth = "460px";
    document.body.appendChild(pop);
    activePopup = pop;
    return pop;
  }

  function isDepositForm() {
    var p = (window.location.pathname || "").toLowerCase();
    var s = (window.location.search || "").toLowerCase();
    if (p.indexOf("/cgi/users/") === -1) return false;
    return s.indexOf("eprint::edit") !== -1 || s.indexOf("workflow") !== -1 || s.indexOf("stage=core") !== -1 || !!document.querySelector('input[name$="_department"], input[name*="_contributors_"]');
  }

  function findRowInputs(input) {
    var nm = input.getAttribute("name") || "";
    var m = nm.match(/^(.*_contributors)_(\d+)_(?:name_family|name_given|id)$/);
    if (!m) return null;
    var base = m[1] + "_" + m[2];
    return {
      family: document.querySelector('input[name="' + base + '_name_family"]'),
      given: document.querySelector('input[name="' + base + '_name_given"]'),
      id: document.querySelector('input[name="' + base + '_id"]'),
    };
  }

  function formatIdOnBlur(val) {
    var v = (val || "").trim();
    if (/^\d{10}$/.test(v)) {
      if (idPrefixMode === "pddikti_auto") {
        if (v.indexOf("88") === 0) return "nidk" + v;
        if (v.indexOf("99") === 0) return "nup" + v;
      }
      return "nidn" + v;
    }
    var m = v.match(/^nidn\s+(\d{10})$/i);
    if (m) return "nidn" + m[1];
    return v;
  }

  function renderAdvisorItems(anchor, row, items) {
    if (!items || !items.length) {
      closePopup();
      return;
    }
    var pop = ensurePopup(anchor);
    items.forEach(function (it) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "ts-ap-ac-item";
      var main = document.createElement("div");
      main.className = "ts-ap-ac-title";
      main.textContent = it.family_name + (it.given_name ? ", " + it.given_name : "");
      var sub = document.createElement("div");
      sub.className = "ts-ap-ac-meta";
      var idTxt = it.formatted_id ? it.formatted_id : "No NIDN";
      sub.textContent = idTxt + (it.prodi ? " • " + it.prodi : "");
      btn.appendChild(main);
      btn.appendChild(sub);
      btn.addEventListener("mousedown", function (e) {
        e.preventDefault();
        if (row.family) row.family.value = it.family_name || "";
        if (row.given) row.given.value = it.given_name || "";
        if (row.id) row.id.value = it.formatted_id || "";
        closePopup();
      });
      pop.appendChild(btn);
    });
  }

  function bindAdvisorInput(input) {
    if (input.getAttribute("data-ts-ap-bound") === "1") return;
    var row = findRowInputs(input);
    if (!row) return;
    input.setAttribute("data-ts-ap-bound", "1");
    input.setAttribute("autocomplete", "off");
    if (!input.getAttribute("placeholder")) {
      var nm = input.getAttribute("name") || "";
      if (/_id$/.test(nm)) input.setAttribute("placeholder", "Ketik NIDN / nama...");
      else input.setAttribute("placeholder", "Ketik cari dosen...");
    }

    input.addEventListener("input", function () {
      var q = (input.value || "").trim();
      var key = input.getAttribute("name") || "adv";
      clearTimeout(debounceTimers[key]);
      if (q.length < 2) {
        closePopup();
        return;
      }
      debounceTimers[key] = setTimeout(function () {
        var url = LOOKUP_URL + "?type=advisor&q=" + encodeURIComponent(q);
        fetch(url, { credentials: "same-origin" })
          .then(function (res) { return res.ok ? res.json() : null; })
          .then(function (data) {
            if (!data) return;
            if (data.id_prefix_mode) idPrefixMode = data.id_prefix_mode;
            renderAdvisorItems(input, row, data.items || []);
          })
          .catch(function () {});
      }, 220);
    });

    if (/_id$/.test(input.getAttribute("name") || "")) {
      input.addEventListener("blur", function () {
        input.value = formatIdOnBlur(input.value);
        setTimeout(closePopup, 150);
      });
    } else {
      input.addEventListener("blur", function () {
        setTimeout(closePopup, 150);
      });
    }
  }

  function loadProdiList(cb) {
    if (prodiCache) { cb(prodiCache); return; }
    fetch(LOOKUP_URL + "?type=prodi", { credentials: "same-origin" })
      .then(function (res) { return res.ok ? res.json() : null; })
      .then(function (data) {
        if (!data) return;
        prodiMode = data.mode || "flexible";
        prodiCache = data.items || [];
        cb(prodiCache);
      })
      .catch(function () {});
  }

  function renderProdiPopup(input, items) {
    var q = (input.value || "").toLowerCase().trim();
    var filtered = items.filter(function (it) {
      if (!q) return true;
      return (it.label || "").toLowerCase().indexOf(q) !== -1 ||
             (it.kode_prodi || "").toLowerCase().indexOf(q) !== -1 ||
             (it.nama_prodi || "").toLowerCase().indexOf(q) !== -1 ||
             (it.jenjang || "").toLowerCase().indexOf(q) !== -1;
    }).slice(0, 40);

    if (!filtered.length) {
      closePopup();
      return;
    }
    var pop = ensurePopup(input);
    filtered.forEach(function (it) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "ts-ap-ac-item";
      var main = document.createElement("div");
      main.className = "ts-ap-ac-title";
      main.textContent = it.nama_prodi + (it.jenjang ? " (" + it.jenjang + ")" : "");
      var sub = document.createElement("div");
      sub.className = "ts-ap-ac-meta";
      sub.textContent = it.value + (it.fakultas ? " • " + it.fakultas : "");
      btn.appendChild(main);
      btn.appendChild(sub);
      btn.addEventListener("mousedown", function (e) {
        e.preventDefault();
        input.value = it.value;
        input.setAttribute("data-ts-ap-picked", it.value);
        closePopup();
      });
      pop.appendChild(btn);
    });
  }

  function bindDepartmentInput(input) {
    if (input.getAttribute("data-ts-ap-dept") === "1") return;
    input.setAttribute("data-ts-ap-dept", "1");
    input.setAttribute("autocomplete", "off");
    if (!input.getAttribute("placeholder")) {
      input.setAttribute("placeholder", "Klik atau ketik kode/nama prodi...");
    }

    input.addEventListener("focus", function () {
      loadProdiList(function (items) {
        renderProdiPopup(input, items);
      });
    });

    input.addEventListener("input", function () {
      loadProdiList(function (items) {
        renderProdiPopup(input, items);
      });
    });

    input.addEventListener("blur", function () {
      setTimeout(function () {
        if (prodiMode === "strict" && prodiCache && prodiCache.length) {
          var v = (input.value || "").trim();
          if (v && !prodiCache.some(function (it) { return it.value === v; })) {
            var prev = input.getAttribute("data-ts-ap-picked") || "";
            input.value = prev;
          }
        }
        closePopup();
      }, 180);
    });
  }

  function scanAndBind() {
    var advInputs = document.querySelectorAll('input[name*="_contributors_"][name$="_name_family"], input[name*="_contributors_"][name$="_name_given"], input[name*="_contributors_"][name$="_id"]');
    for (var i = 0; i < advInputs.length; i++) {
      bindAdvisorInput(advInputs[i]);
    }
    var deptInputs = document.querySelectorAll('input[name$="_department"]');
    for (var j = 0; j < deptInputs.length; j++) {
      bindDepartmentInput(deptInputs[j]);
    }
  }

  function detectRelPath() {
    var subj = document.querySelector("a[href*='/view/subjects']");
    if (subj) {
      var href = subj.getAttribute("href") || "";
      var ms = href.match(/^(.*?)\/view\/subjects/);
      if (ms) return ms[1].replace(/\/+$/, "");
    }
    var p = window.location.pathname || "";
    var mp = p.match(/^(.*?)\/(?:cgi|view)\//);
    if (mp) return mp[1].replace(/\/+$/, "");
    return "";
  }

  function detectNavLabel() {
    var stored = "";
    try { stored = (localStorage.getItem("ts_am_lang") || localStorage.getItem("ts_ap_lang") || "").toLowerCase(); } catch (e) {}
    if (stored === "en") return "Advisor Expertise Map";
    if (stored === "id") return "Peta Kepakaran Dosen";
    var htmlLang = (document.documentElement && document.documentElement.getAttribute("lang") || "").toLowerCase();
    if (htmlLang.indexOf("id") === 0) return "Peta Kepakaran Dosen";
    // Default UNSOED / Indonesian navbar check
    var navTxt = "";
    var nav = document.querySelector(".repo-navbar");
    if (nav) navTxt = (nav.textContent || "").toLowerCase();
    if (navTxt.indexOf("petunjuk") !== -1 || navTxt.indexOf("beranda") !== -1) return "Peta Kepakaran Dosen";
    return "Advisor Expertise Map";
  }

  function injectPublicNavLinks() {
    var relPath = detectRelPath();
    var targetHref = relPath + "/cgi/teliksandi_advisor_map";
    var label = detectNavLabel();
    var isActive = (window.location.pathname || "").indexOf("/cgi/teliksandi_advisor_map") !== -1;

    // 1. Bootstrap / UNSOED Public Navbar (.repo-navbar .dropdown-menu)
    var menus = document.querySelectorAll(".repo-navbar .dropdown-menu");
    for (var i = 0; i < menus.length; i++) {
      var menu = menus[i];
      if (menu.querySelector("#ts-browse-advisor-map, a[href*='teliksandi_advisor_map']")) continue;
      var anchor = menu.querySelector("#ts-browse-subject-map") || menu.querySelector("a[href*='/view/subjects']");
      if (!anchor || !anchor.parentNode) continue;

      var li = document.createElement("li");
      var a = document.createElement("a");
      a.id = "ts-browse-advisor-map";
      a.className = "dropdown-item" + (isActive ? " active" : "");
      a.href = targetHref;
      a.textContent = label;
      li.appendChild(a);

      var refLi = anchor.parentNode;
      if (refLi.nextSibling) menu.insertBefore(li, refLi.nextSibling);
      else menu.appendChild(li);
    }

    // 2. Generic EPrints 3.3 / 3.4 navbar fallback (.ep_tm_menu)
    if (!menus.length) {
      var epMenu = document.querySelector(".ep_tm_menu");
      if (epMenu && !epMenu.querySelector("#ts-browse-advisor-map, a[href*='teliksandi_advisor_map']")) {
        var epSub = epMenu.querySelector("a[href*='/view/subjects']");
        var hostList = (epSub && epSub.parentNode && epSub.parentNode.parentNode) ? epSub.parentNode.parentNode : epMenu;
        var li2 = document.createElement("li");
        var a2 = document.createElement("a");
        a2.id = "ts-browse-advisor-map";
        a2.href = targetHref;
        a2.textContent = label;
        li2.appendChild(a2);
        if (epSub && epSub.parentNode && epSub.parentNode.parentNode === hostList && epSub.parentNode.nextSibling) {
          hostList.insertBefore(li2, epSub.parentNode.nextSibling);
        } else {
          hostList.appendChild(li2);
        }
      }
    }

    // 3. Teliksandi Theme Workspace Sidebar (.ts-sidebar)
    var sidebar = document.querySelector(".ts-sidebar");
    if (sidebar && !sidebar.querySelector("a[href*='teliksandi_advisor_map']")) {
      var refSb = sidebar.querySelector("a[href*='teliksandi_subject_map']") || sidebar.querySelector("a[href*='/cgi/stats']");
      if (refSb && refSb.parentNode) {
        var link = document.createElement("a");
        link.className = "ts-nav-item" + (isActive ? " ts-nav-active" : "");
        link.href = targetHref + "?ts_ws=1";
        link.innerHTML =
          '<span class="ts-nav-icon" aria-hidden="true">' +
            '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' +
              '<circle cx="12" cy="5" r="3"/><circle cx="5" cy="19" r="3"/><circle cx="19" cy="19" r="3"/>' +
              '<line x1="10.4" y1="7.5" x2="6.6" y2="16.5"/><line x1="13.6" y1="7.5" x2="17.4" y2="16.5"/><line x1="8" y1="19" x2="16" y2="19"/>' +
            '</svg>' +
          '</span>' +
          '<span class="ts-nav-label">' + (label === "Peta Kepakaran Dosen" ? "Peta Kepakaran" : "Expertise Map") + '</span>';
        if (refSb.nextSibling) refSb.parentNode.insertBefore(link, refSb.nextSibling);
        else refSb.parentNode.appendChild(link);
      }
    }
  }

  function init() {
    injectPublicNavLinks();
    if (window.MutationObserver && document.body) {
      var navRuns = 0;
      var navObs = new MutationObserver(function () {
        injectPublicNavLinks();
        navRuns++;
        if (navRuns > 20) navObs.disconnect();
      });
      navObs.observe(document.body, { childList: true, subtree: true });
      setTimeout(function () { navObs.disconnect(); }, 4000);
    }

    if (!isDepositForm()) return;
    LOOKUP_URL = detectCgiPath() + "/teliksandi_advisor_lookup";
    scanAndBind();

    if (window.MutationObserver) {
      var obs = new MutationObserver(function () { scanAndBind(); });
      obs.observe(document.body, { childList: true, subtree: true });
    }
    document.addEventListener("click", function (e) {
      if (activePopup && !activePopup.contains(e.target) && !e.target.getAttribute("data-ts-ap-bound") && !e.target.getAttribute("data-ts-ap-dept")) {
        closePopup();
      }
    });
    window.addEventListener("scroll", function (e) {
      if (activePopup && e && e.target && (e.target === activePopup || activePopup.contains(e.target))) return;
      closePopup();
    }, true);
    window.addEventListener("resize", closePopup);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
