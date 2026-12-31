/* ==========================================================================
   Teliksandi Advisor & Prodi — Admin & Editor Dashboard SPA (v1.0.0)
   Bilingual (EN / ID) — Admin+Editor Analytics & Anomalies — Admin-only CRUD
   ========================================================================== */
(function () {
  "use strict";

  var root = document.getElementById("ts-ap-root");
  if (!root) return;

  var API = root.getAttribute("data-api") || "/cgi/teliksandi_advisor_analytics_data";
  var PUBLIC_MAP = root.getAttribute("data-public-map") || "/cgi/teliksandi_advisor_map";
  var ROLE = root.getAttribute("data-role") || "editor";
  var IS_ADMIN = ROLE === "admin";
  var lang = (localStorage.getItem("ts_ap_lang") || root.getAttribute("data-eprints-lang") || "id").toLowerCase() === "en" ? "en" : "id";
  var tab = "analytics";
  var prodiList = [];
  var masterProdiCache = null;
  var adminPopup = null;

  function closeAdminPopup() {
    if (adminPopup && adminPopup.parentNode) {
      adminPopup.parentNode.removeChild(adminPopup);
    }
    adminPopup = null;
  }

  function loadMasterProdi(cb) {
    if (masterProdiCache) { cb(masterProdiCache); return; }
    getJson({ action: "list_prodi", q: "" }).then(function (data) {
      masterProdiCache = (data && data.items) ? data.items : [];
      cb(masterProdiCache);
    }).catch(function () { cb([]); });
  }

  function showAdminProdiPopup(input, items) {
    var q = (input.value || "").toLowerCase().trim();
    var filtered = (items || []).filter(function (it) {
      if (!q) return true;
      var hay = ((it.nama_prodi || "") + " " + (it.kode_prodi || "") + " " + (it.jenjang || "") + " " + (it.fakultas || "")).toLowerCase();
      return hay.indexOf(q) !== -1;
    }).slice(0, 35);

    closeAdminPopup();
    var pop = document.createElement("div");
    pop.className = "ts-ap-ac-popup";
    var rect = input.getBoundingClientRect();
    pop.style.left = (window.scrollX + rect.left) + "px";
    pop.style.top = (window.scrollY + rect.bottom + 2) + "px";
    pop.style.minWidth = Math.max(rect.width, 280) + "px";
    pop.style.maxWidth = "440px";

    filtered.forEach(function (it) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "ts-ap-ac-item";
      var labelVal = (it.nama_prodi || "") + (it.jenjang ? " (" + it.jenjang + ")" : "");
      var t = document.createElement("div");
      t.className = "ts-ap-ac-title";
      t.textContent = labelVal;
      var m = document.createElement("div");
      m.className = "ts-ap-ac-meta";
      m.textContent = (it.kode_prodi || "-") + " • " + (it.status_pddikti || (it.active_flag ? "Aktif" : "Nonaktif")) + (it.fakultas ? " • " + it.fakultas : "");
      btn.appendChild(t);
      btn.appendChild(m);
      btn.addEventListener("mousedown", function (e) {
        e.preventDefault();
        input.value = labelVal;
        closeAdminPopup();
      });
      pop.appendChild(btn);
    });

    var hint = document.createElement("div");
    hint.className = "ts-ap-ac-hint";
    hint.textContent = lang === "id"
      ? (filtered.length ? "Atau lanjut ketik manual untuk dosen luar/praktisi." : "Tidak ada di Master Prodi — lanjut ketik manual untuk dosen luar/praktisi.")
      : (filtered.length ? "Or keep typing manually for external lecturers/practitioners." : "Not in Master Programs — keep typing manually for external affiliation.");
    pop.appendChild(hint);

    document.body.appendChild(pop);
    adminPopup = pop;
  }

  document.addEventListener("click", function (e) {
    if (adminPopup && !adminPopup.contains(e.target) && e.target.id !== "ef-prodi") {
      closeAdminPopup();
    }
  });
  window.addEventListener("scroll", function (e) {
    if (adminPopup && e && e.target && (e.target === adminPopup || adminPopup.contains(e.target))) return;
    closeAdminPopup();
  }, true);
  window.addEventListener("resize", closeAdminPopup);

  var I18N = {
    id: {
      title: "Teliksandi Advisor & Prodi",
      subtitle: "Rasio Bimbingan, Spesialisasi Subjek, LKPS Akreditasi, Audit Anomali & Master Data",
      open_pub: "Buka Peta Publik (UU PDP)",
      tab_analytics: "Rasio & Spesialisasi",
      tab_anomalies: "Audit Anomali",
      tab_advisors: "Master Dosen",
      tab_prodi: "Master Prodi",
      tab_settings: "Pengaturan",
      year_from: "Dari Tahun",
      year_to: "Sampai Tahun",
      prodi: "Prodi",
      all_prodi: "Semua Prodi",
      level: "Jenjang",
      all_level: "Semua Jenjang",
      status: "Status ID",
      all_status: "Semua",
      search: "Cari nama / NIDN / subjek...",
      apply: "Terapkan",
      lkps_btn: "Preset LKPS (TS-2..TS)",
      export_csv: "Ekspor CSV Excel",
      kpi_adv: "Dosen Terdata",
      kpi_sup: "Total Bimbingan",
      kpi_ver: "NIDN Terverifikasi",
      kpi_nonidn: "Tanpa NIDN",
      kpi_high: "Beban Tinggi",
      col_advisor: "Nama Dosen",
      col_nidn: "NIDN / NIDK",
      col_prodi: "Prodi",
      col_total: "Total",
      col_p12: "P1 / P2",
      col_lvl: "D3 / S1 / S2 / S3",
      col_ratio: "Rasio (vs Rerata)",
      col_subj: "Spesialisasi Subjek",
      col_act: "Aksi",
      add_adv: "+ Tambah Dosen",
      add_prodi: "+ Tambah Prodi",
      import_csv: "Impor CSV",
      save: "Simpan",
      cancel: "Batal",
      edit: "Edit",
      del: "Hapus",
      rebuild_map: "Bangun Ulang Peta Publik",
      saved_ok: "Berhasil disimpan.",
      confirm_del: "Yakin ingin menghapus data ini?",
      role_note: "Mode Editor: Anda dapat melihat laporan analitik & audit anomali. Perubahan Master Data khusus Admin.",
      pdp_note: "Peta publik otomatis menyembunyikan NIDN/NIP (patuh UU PDP No. 27/2022).",
      conflict: "Konflik NIDN",
      verified: "Terverifikasi",
      no_nidn: "Tanpa NIDN",
      unreg: "Belum di Master",
      placeholder: "Placeholder / Kosong",
      invalid_len: "Panjang ID Salah",
    },
    en: {
      title: "Teliksandi Advisor & Prodi",
      subtitle: "Supervision Ratio, Subject Specialization, LKPS Export, Anomaly Audit & Master Data",
      open_pub: "Open Public Map (No PII)",
      tab_analytics: "Ratio & Specialization",
      tab_anomalies: "Anomaly Audit",
      tab_advisors: "Master Advisors",
      tab_prodi: "Master Programs",
      tab_settings: "Settings",
      year_from: "From Year",
      year_to: "To Year",
      prodi: "Program",
      all_prodi: "All Programs",
      level: "Level",
      all_level: "All Levels",
      status: "ID Status",
      all_status: "All",
      search: "Search name / NIDN / subject...",
      apply: "Apply",
      lkps_btn: "LKPS Preset (TS-2..TS)",
      export_csv: "Export Excel CSV",
      kpi_adv: "Advisors",
      kpi_sup: "Total Supervisions",
      kpi_ver: "Verified NIDN",
      kpi_nonidn: "No NIDN",
      kpi_high: "High Load",
      col_advisor: "Advisor Name",
      col_nidn: "NIDN / NIDK",
      col_prodi: "Program",
      col_total: "Total",
      col_p12: "P1 / P2",
      col_lvl: "D3 / S1 / S2 / S3",
      col_ratio: "Ratio (vs Avg)",
      col_subj: "Subject Specialization",
      col_act: "Actions",
      add_adv: "+ Add Advisor",
      add_prodi: "+ Add Program",
      import_csv: "Import CSV",
      save: "Save",
      cancel: "Cancel",
      edit: "Edit",
      del: "Delete",
      rebuild_map: "Rebuild Public Map Cache",
      saved_ok: "Saved successfully.",
      confirm_del: "Delete this record?",
      role_note: "Editor mode: you can view analytics & anomaly audits. Master Data CRUD is Admin-only.",
      pdp_note: "The public map strictly excludes NIDN/NIP (privacy-by-design).",
      conflict: "NIDN Conflict",
      verified: "Verified",
      no_nidn: "No NIDN",
      unreg: "Unregistered",
      placeholder: "Placeholder / Blank",
      invalid_len: "Invalid Length",
    }
  };

  function tr(k) { return (I18N[lang] && I18N[lang][k]) || I18N.en[k] || k; }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function postForm(action, params) {
    var fd = new URLSearchParams();
    fd.set("action", action);
    Object.keys(params || {}).forEach(function (k) {
      if (params[k] !== undefined && params[k] !== null) fd.set(k, String(params[k]));
    });
    return fetch(API, {
      method: "POST",
      credentials: "same-origin",
      headers: { "Content-Type": "application/x-www-form-urlencoded; charset=UTF-8" },
      body: fd.toString(),
    }).then(function (r) { return r.json(); });
  }

  function getJson(params) {
    var qs = new URLSearchParams(params).toString();
    return fetch(API + "?" + qs, { credentials: "same-origin" }).then(function (r) { return r.json(); });
  }

  function showToast(msg, isErr) {
    var old = root.querySelector(".ts-ap-toast");
    if (old) old.remove();
    var el = document.createElement("div");
    el.className = "ts-ap-toast" + (isErr ? " ts-ap-toast-err" : "");
    el.textContent = msg;
    root.insertBefore(el, root.firstChild);
    setTimeout(function () { if (el.parentNode) el.remove(); }, 4000);
  }

  function renderShell() {
    var tabs = [
      ["analytics", tr("tab_analytics")],
      ["anomalies", tr("tab_anomalies")],
    ];
    if (IS_ADMIN) {
      tabs.push(["advisors", tr("tab_advisors")]);
      tabs.push(["prodi", tr("tab_prodi")]);
      tabs.push(["settings", tr("tab_settings")]);
    }
    root.innerHTML =
      '<div class="ts-ap-header">' +
        '<div>' +
          '<h2 class="ts-ap-title">' + esc(tr("title")) + '</h2>' +
          '<p class="ts-ap-sub">' + esc(tr("subtitle")) + '</p>' +
        '</div>' +
        '<div class="ts-ap-header-actions">' +
          '<a class="ts-ap-btn ts-ap-btn-gold" href="' + esc(PUBLIC_MAP) + '" target="_blank" rel="noopener">' + esc(tr("open_pub")) + ' ↗</a>' +
          '<button type="button" class="ts-ap-btn ts-ap-btn-outline" id="ts-ap-lang-btn">' + (lang === "id" ? "EN" : "ID") + '</button>' +
        '</div>' +
      '</div>' +
      (!IS_ADMIN ? '<div class="ts-ap-banner">' + esc(tr("role_note")) + '</div>' : '') +
      '<div class="ts-ap-tabs">' +
        tabs.map(function (t) {
          return '<button type="button" class="ts-ap-tab' + (tab === t[0] ? ' active' : '') + '" data-tab="' + t[0] + '">' + esc(t[1]) + '</button>';
        }).join("") +
      '</div>' +
      '<div id="ts-ap-body" class="ts-ap-body"><div class="ts-ap-loading">Loading...</div></div>';

    document.getElementById("ts-ap-lang-btn").onclick = function () {
      lang = lang === "id" ? "en" : "id";
      localStorage.setItem("ts_ap_lang", lang);
      renderShell();
    };
    Array.prototype.forEach.call(root.querySelectorAll(".ts-ap-tab"), function (b) {
      b.onclick = function () {
        tab = b.getAttribute("data-tab");
        renderShell();
      };
    });

    if (tab === "analytics") renderAnalytics();
    else if (tab === "anomalies") renderAnomalies();
    else if (tab === "advisors" && IS_ADMIN) renderAdvisors();
    else if (tab === "prodi" && IS_ADMIN) renderProdi();
    else if (tab === "settings" && IS_ADMIN) renderSettings();
  }

  function renderAnalytics() {
    var body = document.getElementById("ts-ap-body");
    var cy = new Date().getFullYear();
    body.innerHTML =
      '<div class="ts-ap-filters">' +
        '<input type="number" id="f-yfrom" class="ts-ap-input ts-ap-w-sm" placeholder="' + esc(tr("year_from")) + '" />' +
        '<input type="number" id="f-yto" class="ts-ap-input ts-ap-w-sm" placeholder="' + esc(tr("year_to")) + '" />' +
        '<select id="f-prodi" class="ts-ap-select"><option value="all">' + esc(tr("all_prodi")) + '</option></select>' +
        '<select id="f-level" class="ts-ap-select">' +
          '<option value="all">' + esc(tr("all_level")) + '</option>' +
          '<option value="diploma">D3 / Diploma</option>' +
          '<option value="skripsi">S1 Skripsi</option>' +
          '<option value="masters">S2 Tesis</option>' +
          '<option value="doctoral">S3 Disertasi</option>' +
        '</select>' +
        '<select id="f-status" class="ts-ap-select">' +
          '<option value="all">' + esc(tr("all_status")) + '</option>' +
          '<option value="verified">' + esc(tr("verified")) + '</option>' +
          '<option value="no_nidn">' + esc(tr("no_nidn")) + '</option>' +
          '<option value="conflict">' + esc(tr("conflict")) + '</option>' +
          '<option value="unregistered">' + esc(tr("unreg")) + '</option>' +
        '</select>' +
        '<input type="text" id="f-q" class="ts-ap-input" placeholder="' + esc(tr("search")) + '" />' +
        '<button type="button" class="ts-ap-btn ts-ap-btn-primary" id="f-apply">' + esc(tr("apply")) + '</button>' +
        '<button type="button" class="ts-ap-btn ts-ap-btn-outline" id="f-lkps">' + esc(tr("lkps_btn")) + '</button>' +
        '<button type="button" class="ts-ap-btn ts-ap-btn-outline" id="f-export">' + esc(tr("export_csv")) + '</button>' +
      '</div>' +
      '<div id="ts-ap-kpis" class="ts-ap-kpis"></div>' +
      '<div id="ts-ap-table-wrap" class="ts-ap-table-wrap"></div>';

    function currentParams(act) {
      return {
        action: act,
        year_from: document.getElementById("f-yfrom").value || 0,
        year_to: document.getElementById("f-yto").value || 0,
        prodi: document.getElementById("f-prodi").value || "all",
        thesis_type: document.getElementById("f-level").value || "all",
        status: document.getElementById("f-status").value || "all",
        q: document.getElementById("f-q").value || "",
        limit: 250,
      };
    }

    function load() {
      var wrap = document.getElementById("ts-ap-table-wrap");
      wrap.innerHTML = '<div class="ts-ap-loading">Loading...</div>';
      getJson(currentParams("analytics")).then(function (data) {
        if (!prodiList.length && data.prodi_list) {
          prodiList = data.prodi_list;
          var sel = document.getElementById("f-prodi");
          prodiList.forEach(function (p) {
            var o = document.createElement("option");
            o.value = p;
            o.textContent = p.replace(/^KODEPRODI(\d+)#/i, "$1 — ");
            sel.appendChild(o);
          });
        }
        var s = data.summary || {};
        document.getElementById("ts-ap-kpis").innerHTML =
          '<div class="ts-ap-kpi"><span>' + esc(tr("kpi_adv")) + '</span><strong>' + (s.total_advisors || 0).toLocaleString() + '</strong></div>' +
          '<div class="ts-ap-kpi"><span>' + esc(tr("kpi_sup")) + '</span><strong>' + (s.total_supervision || 0).toLocaleString() + '</strong></div>' +
          '<div class="ts-ap-kpi"><span>' + esc(tr("kpi_ver")) + '</span><strong>' + (s.verified_advisors || 0).toLocaleString() + '</strong></div>' +
          '<div class="ts-ap-kpi"><span>' + esc(tr("kpi_nonidn")) + '</span><strong>' + (s.no_nidn_advisors || 0).toLocaleString() + '</strong></div>' +
          '<div class="ts-ap-kpi ts-ap-kpi-warn"><span>' + esc(tr("kpi_high")) + ' (&ge;' + esc(s.overload_ratio) + 'x)</span><strong>' + (s.high_load_count || 0).toLocaleString() + '</strong></div>';

        var rows = data.rows || [];
        var html = '<table class="ts-ap-table"><thead><tr>' +
          '<th>' + esc(tr("col_advisor")) + '</th>' +
          '<th>' + esc(tr("col_nidn")) + '</th>' +
          '<th>' + esc(tr("col_prodi")) + '</th>' +
          '<th>' + esc(tr("col_total")) + '</th>' +
          '<th>' + esc(tr("col_p12")) + '</th>' +
          '<th>' + esc(tr("col_lvl")) + '</th>' +
          '<th>' + esc(tr("col_ratio")) + '</th>' +
          '<th>' + esc(tr("col_subj")) + '</th>' +
        '</tr></thead><tbody>';
        rows.forEach(function (r) {
          var badge = r.load_level === "high" ? "ts-ap-badge-red" : (r.load_level === "low" ? "ts-ap-badge-gray" : "ts-ap-badge-green");
          var stBadge = r.status === "verified" ? "" : (' <span class="ts-ap-tag">' + esc(tr(r.status === "unregistered" ? "unreg" : r.status)) + '</span>');
          var subjs = (r.top_subjects || []).slice(0, 4).map(function (x) {
            return '<span class="ts-ap-chip">' + esc(x.label) + ' <em>(' + x.count + ')</em></span>';
          }).join(" ");
          html += '<tr>' +
            '<td><strong>' + esc(r.name) + '</strong>' + stBadge + '</td>' +
            '<td><code>' + esc(r.nidn || "-") + '</code></td>' +
            '<td>' + esc((r.prodi || "").replace(/^KODEPRODI(\d+)#/i, "$1 — ")) + '</td>' +
            '<td><strong>' + r.total + '</strong></td>' +
            '<td>' + r.p1 + ' / ' + r.p2 + '</td>' +
            '<td>' + r.d3 + ' / ' + r.s1 + ' / ' + r.s2 + ' / ' + r.s3 + '</td>' +
            '<td><span class="ts-ap-badge ' + badge + '">' + r.load_ratio + 'x</span> <small>(avg ' + r.prodi_avg + ')</small></td>' +
            '<td>' + subjs + (r.unique_subjects > 4 ? ' <small>+' + (r.unique_subjects - 4) + '</small>' : '') + '</td>' +
          '</tr>';
        });
        html += '</tbody></table>';
        wrap.innerHTML = html;
      });
    }

    document.getElementById("f-apply").onclick = load;
    document.getElementById("f-lkps").onclick = function () {
      document.getElementById("f-yfrom").value = cy - 2;
      document.getElementById("f-yto").value = cy;
      load();
    };
    document.getElementById("f-export").onclick = function () {
      var qs = new URLSearchParams(currentParams("export_analytics")).toString();
      window.location.href = API + "?" + qs;
    };
    load();
  }

  function renderAnomalies() {
    var body = document.getElementById("ts-ap-body");
    body.innerHTML =
      '<div class="ts-ap-filters">' +
        '<select id="an-type" class="ts-ap-select">' +
          '<option value="all">' + esc(tr("all_status")) + '</option>' +
          '<option value="conflict">' + esc(tr("conflict")) + '</option>' +
          '<option value="placeholder">' + esc(tr("placeholder")) + '</option>' +
          '<option value="invalid_len">' + esc(tr("invalid_len")) + '</option>' +
          '<option value="unregistered">' + esc(tr("unreg")) + '</option>' +
        '</select>' +
        '<button type="button" class="ts-ap-btn ts-ap-btn-primary" id="an-load">' + esc(tr("apply")) + '</button>' +
      '</div>' +
      '<div id="an-kpis" class="ts-ap-kpis"></div>' +
      '<div id="an-wrap" class="ts-ap-table-wrap"></div>';

    function load() {
      var t = document.getElementById("an-type").value;
      getJson({ action: "anomalies", type: t, limit: 150 }).then(function (data) {
        var c = data.counts || {};
        document.getElementById("an-kpis").innerHTML =
          '<div class="ts-ap-kpi ts-ap-kpi-warn"><span>' + esc(tr("conflict")) + '</span><strong>' + (c.conflict || 0).toLocaleString() + '</strong></div>' +
          '<div class="ts-ap-kpi"><span>' + esc(tr("placeholder")) + '</span><strong>' + (c.placeholder || 0).toLocaleString() + '</strong></div>' +
          '<div class="ts-ap-kpi"><span>' + esc(tr("invalid_len")) + '</span><strong>' + (c.invalid_len || 0).toLocaleString() + '</strong></div>' +
          '<div class="ts-ap-kpi"><span>' + esc(tr("unreg")) + '</span><strong>' + (c.unregistered || 0).toLocaleString() + '</strong></div>';

        var html = '<table class="ts-ap-table"><thead><tr><th>EPrint ID</th><th>Issue</th><th>Name</th><th>Raw ID</th><th>Department</th><th>' + esc(tr("col_act")) + '</th></tr></thead><tbody>';
        (data.rows || []).forEach(function (r) {
          html += '<tr><td>#' + r.eprintid + '</td><td><span class="ts-ap-tag">' + esc(r.issue) + '</span></td><td>' + esc(r.name) + '</td><td><code>' + esc(r.raw_id || "-") + '</code></td><td>' + esc(r.dept) + '</td><td><a class="ts-ap-btn ts-ap-btn-sm" href="' + esc(r.edit_url) + '" target="_blank">' + esc(tr("edit")) + ' ↗</a></td></tr>';
        });
        html += '</tbody></table>';
        document.getElementById("an-wrap").innerHTML = html;
      });
    }
    document.getElementById("an-load").onclick = load;
    load();
  }

  function renderAdvisors() {
    var body = document.getElementById("ts-ap-body");
    body.innerHTML =
      '<div class="ts-ap-filters">' +
        '<input type="text" id="ad-q" class="ts-ap-input" placeholder="' + esc(tr("search")) + '" />' +
        '<select id="ad-st" class="ts-ap-select">' +
          '<option value="all">' + esc(tr("all_status")) + '</option>' +
          '<option value="verified">' + esc(tr("verified")) + '</option>' +
          '<option value="conflict">' + esc(tr("conflict")) + '</option>' +
          '<option value="no_nidn">' + esc(tr("no_nidn")) + '</option>' +
        '</select>' +
        '<button type="button" class="ts-ap-btn ts-ap-btn-primary" id="ad-load">' + esc(tr("apply")) + '</button>' +
        '<button type="button" class="ts-ap-btn ts-ap-btn-gold" id="ad-add">' + esc(tr("add_adv")) + '</button>' +
        '<label class="ts-ap-btn ts-ap-btn-outline">' + esc(tr("import_csv")) + '<input type="file" id="ad-csv" accept=".csv,text/csv" style="display:none" /></label>' +
        '<a class="ts-ap-btn ts-ap-btn-outline" href="' + esc(API) + '?action=export_advisors">' + esc(tr("export_csv")) + '</a>' +
      '</div>' +
      '<div id="ad-editor"></div>' +
      '<div id="ad-wrap" class="ts-ap-table-wrap"></div>';

    function openForm(item) {
      item = item || { id: 0, nidn: "", full_name: "", family_name: "", given_name: "", prodi: "", status: "verified", note: "", active_flag: 1 };
      var ed = document.getElementById("ad-editor");
      ed.innerHTML =
        '<div class="ts-ap-card">' +
          '<div class="ts-ap-form-grid">' +
            '<input id="ef-nidn" class="ts-ap-input" placeholder="NIDN/NIDK/NUP (10 digits)" value="' + esc(item.nidn) + '" />' +
            '<input id="ef-fam" class="ts-ap-input" placeholder="Family Name" value="' + esc(item.family_name) + '" />' +
            '<input id="ef-giv" class="ts-ap-input" placeholder="Given Name" value="' + esc(item.given_name) + '" />' +
            '<input id="ef-prodi" class="ts-ap-input" autocomplete="off" placeholder="' + esc(lang === "id" ? "Ketik cari Prodi atau ketik instansi luar..." : "Search Study Program or type external affiliation...") + '" value="' + esc(item.prodi) + '" />' +
            '<select id="ef-st" class="ts-ap-select">' +
              '<option value="verified"' + (item.status === "verified" ? " selected" : "") + '>verified</option>' +
              '<option value="no_nidn"' + (item.status === "no_nidn" ? " selected" : "") + '>no_nidn</option>' +
              '<option value="conflict"' + (item.status === "conflict" ? " selected" : "") + '>conflict</option>' +
            '</select>' +
            '<select id="ef-act" class="ts-ap-select">' +
              '<option value="1"' + (item.active_flag ? " selected" : "") + '>Active</option>' +
              '<option value="0"' + (!item.active_flag ? " selected" : "") + '>Inactive</option>' +
            '</select>' +
            '<input id="ef-note" class="ts-ap-input" placeholder="Note" value="' + esc(item.note) + '" />' +
          '</div>' +
          '<div class="ts-ap-form-btns">' +
            '<button type="button" class="ts-ap-btn ts-ap-btn-primary" id="ef-save">' + esc(tr("save")) + '</button>' +
            '<button type="button" class="ts-ap-btn ts-ap-btn-outline" id="ef-cancel">' + esc(tr("cancel")) + '</button>' +
          '</div>' +
        '</div>';
      var prodiInput = document.getElementById("ef-prodi");
      if (prodiInput) {
        prodiInput.addEventListener("focus", function () {
          loadMasterProdi(function (items) { showAdminProdiPopup(prodiInput, items); });
        });
        prodiInput.addEventListener("input", function () {
          loadMasterProdi(function (items) { showAdminProdiPopup(prodiInput, items); });
        });
        prodiInput.addEventListener("blur", function () {
          setTimeout(closeAdminPopup, 160);
        });
      }
      document.getElementById("ef-cancel").onclick = function () { closeAdminPopup(); ed.innerHTML = ""; };
      document.getElementById("ef-save").onclick = function () {
        closeAdminPopup();
        postForm("save_advisor", {
          id: item.id,
          nidn: document.getElementById("ef-nidn").value,
          family_name: document.getElementById("ef-fam").value,
          given_name: document.getElementById("ef-giv").value,
          prodi: document.getElementById("ef-prodi").value,
          status: document.getElementById("ef-st").value,
          active_flag: document.getElementById("ef-act").value,
          note: document.getElementById("ef-note").value,
        }).then(function (res) {
          if (res.ok) { showToast(tr("saved_ok")); ed.innerHTML = ""; load(); }
          else showToast(res.error || "Error", true);
        });
      };
    }

    function load() {
      getJson({ action: "list_advisors", q: document.getElementById("ad-q").value, status: document.getElementById("ad-st").value, limit: 150 }).then(function (data) {
        var html = '<p class="ts-ap-meta">Showing ' + (data.items || []).length + ' of ' + (data.total || 0) + '</p>';
        html += '<table class="ts-ap-table"><thead><tr><th>NIDN/NIDK</th><th>Name</th><th>Prodi</th><th>Status</th><th>Active</th><th>' + esc(tr("col_act")) + '</th></tr></thead><tbody>';
        (data.items || []).forEach(function (r, idx) {
          html += '<tr><td><code>' + esc(r.formatted_id || r.nidn || "-") + '</code></td><td><strong>' + esc(r.family_name) + (r.given_name ? ", " + esc(r.given_name) : "") + '</strong></td><td>' + esc(r.prodi) + '</td><td><span class="ts-ap-tag">' + esc(r.status) + '</span></td><td>' + (r.active_flag ? "Yes" : "No") + '</td><td>' +
            '<button type="button" class="ts-ap-btn ts-ap-btn-sm ad-edit" data-idx="' + idx + '">' + esc(tr("edit")) + '</button> ' +
            '<button type="button" class="ts-ap-btn ts-ap-btn-sm ts-ap-btn-danger ad-del" data-id="' + r.id + '">' + esc(tr("del")) + '</button></td></tr>';
        });
        html += '</tbody></table>';
        var wrap = document.getElementById("ad-wrap");
        wrap.innerHTML = html;
        Array.prototype.forEach.call(wrap.querySelectorAll(".ad-edit"), function (b) {
          b.onclick = function () { openForm(data.items[parseInt(b.getAttribute("data-idx"), 10)]); };
        });
        Array.prototype.forEach.call(wrap.querySelectorAll(".ad-del"), function (b) {
          b.onclick = function () {
            if (!confirm(tr("confirm_del"))) return;
            postForm("delete_advisor", { id: b.getAttribute("data-id") }).then(function () { load(); });
          };
        });
      });
    }

    document.getElementById("ad-load").onclick = load;
    document.getElementById("ad-add").onclick = function () { openForm(null); };
    document.getElementById("ad-csv").onchange = function (e) {
      var f = e.target.files[0];
      if (!f) return;
      var rd = new FileReader();
      rd.onload = function () {
        postForm("import_advisors", { csv_text: rd.result }).then(function (res) {
          showToast("Imported: " + (res.imported || 0) + ", Updated: " + (res.updated || 0) + ", Conflicts: " + (res.conflicts || 0), !res.ok);
          load();
        });
      };
      rd.readAsText(f);
    };
    load();
  }

  function renderProdi() {
    var body = document.getElementById("ts-ap-body");
    body.innerHTML =
      '<div class="ts-ap-filters">' +
        '<input type="text" id="pr-q" class="ts-ap-input" placeholder="' + esc(tr("search")) + '" />' +
        '<button type="button" class="ts-ap-btn ts-ap-btn-primary" id="pr-load">' + esc(tr("apply")) + '</button>' +
        '<button type="button" class="ts-ap-btn ts-ap-btn-gold" id="pr-add">' + esc(tr("add_prodi")) + '</button>' +
        '<label class="ts-ap-btn ts-ap-btn-outline">' + esc(tr("import_csv")) + '<input type="file" id="pr-csv" accept=".csv,text/csv" style="display:none" /></label>' +
        '<a class="ts-ap-btn ts-ap-btn-outline" href="' + esc(API) + '?action=export_prodi">' + esc(tr("export_csv")) + '</a>' +
      '</div>' +
      '<div id="pr-editor"></div>' +
      '<div id="pr-wrap" class="ts-ap-table-wrap"></div>';

    function openForm(item) {
      item = item || { id: 0, kode_prodi: "", nama_prodi: "", jenjang: "S1", status_pddikti: "Aktif", akreditasi: "", fakultas: "", active_flag: 1 };
      var ed = document.getElementById("pr-editor");
      ed.innerHTML =
        '<div class="ts-ap-card">' +
          '<div class="ts-ap-form-grid">' +
            '<input id="pf-kode" class="ts-ap-input" placeholder="Kode Prodi (e.g. 11201)" value="' + esc(item.kode_prodi) + '" />' +
            '<input id="pf-nama" class="ts-ap-input" placeholder="Nama Prodi" value="' + esc(item.nama_prodi) + '" />' +
            '<input id="pf-jen" class="ts-ap-input" placeholder="Jenjang (S1/S2/S3/D3)" value="' + esc(item.jenjang) + '" />' +
            '<input id="pf-st" class="ts-ap-input" placeholder="Status (Aktif/Alih Bentuk/Tutup)" value="' + esc(item.status_pddikti) + '" />' +
            '<input id="pf-akr" class="ts-ap-input" placeholder="Akreditasi" value="' + esc(item.akreditasi) + '" />' +
            '<select id="pf-act" class="ts-ap-select">' +
              '<option value="1"' + (item.active_flag ? " selected" : "") + '>Active (show in dropdown)</option>' +
              '<option value="0"' + (!item.active_flag ? " selected" : "") + '>Inactive (history only)</option>' +
            '</select>' +
          '</div>' +
          '<div class="ts-ap-form-btns">' +
            '<button type="button" class="ts-ap-btn ts-ap-btn-primary" id="pf-save">' + esc(tr("save")) + '</button>' +
            '<button type="button" class="ts-ap-btn ts-ap-btn-outline" id="pf-cancel">' + esc(tr("cancel")) + '</button>' +
          '</div>' +
        '</div>';
      document.getElementById("pf-cancel").onclick = function () { ed.innerHTML = ""; };
      document.getElementById("pf-save").onclick = function () {
        postForm("save_prodi", {
          id: item.id,
          kode_prodi: document.getElementById("pf-kode").value,
          nama_prodi: document.getElementById("pf-nama").value,
          jenjang: document.getElementById("pf-jen").value,
          status_pddikti: document.getElementById("pf-st").value,
          akreditasi: document.getElementById("pf-akr").value,
          active_flag: document.getElementById("pf-act").value,
        }).then(function (res) {
          if (res.ok) { masterProdiCache = null; showToast(tr("saved_ok")); ed.innerHTML = ""; load(); }
          else showToast(res.error || "Error", true);
        });
      };
    }

    function load() {
      getJson({ action: "list_prodi", q: document.getElementById("pr-q").value }).then(function (data) {
        var html = '<table class="ts-ap-table"><thead><tr><th>Kode</th><th>Nama Prodi</th><th>Jenjang</th><th>Status</th><th>RAMA Value</th><th>' + esc(tr("col_act")) + '</th></tr></thead><tbody>';
        (data.items || []).forEach(function (r, idx) {
          html += '<tr><td><code>' + esc(r.kode_prodi) + '</code></td><td><strong>' + esc(r.nama_prodi) + '</strong></td><td>' + esc(r.jenjang) + '</td><td><span class="ts-ap-tag">' + esc(r.status_pddikti) + '</span></td><td><code>' + esc(r.value) + '</code></td><td>' +
            '<button type="button" class="ts-ap-btn ts-ap-btn-sm pr-edit" data-idx="' + idx + '">' + esc(tr("edit")) + '</button> ' +
            '<button type="button" class="ts-ap-btn ts-ap-btn-sm ts-ap-btn-danger pr-del" data-id="' + r.id + '">' + esc(tr("del")) + '</button></td></tr>';
        });
        html += '</tbody></table>';
        var wrap = document.getElementById("pr-wrap");
        wrap.innerHTML = html;
        Array.prototype.forEach.call(wrap.querySelectorAll(".pr-edit"), function (b) {
          b.onclick = function () { openForm(data.items[parseInt(b.getAttribute("data-idx"), 10)]); };
        });
        Array.prototype.forEach.call(wrap.querySelectorAll(".pr-del"), function (b) {
          b.onclick = function () {
            if (!confirm(tr("confirm_del"))) return;
            postForm("delete_prodi", { id: b.getAttribute("data-id") }).then(function () { masterProdiCache = null; load(); });
          };
        });
      });
    }

    document.getElementById("pr-load").onclick = load;
    document.getElementById("pr-add").onclick = function () { openForm(null); };
    document.getElementById("pr-csv").onchange = function (e) {
      var f = e.target.files[0];
      if (!f) return;
      var rd = new FileReader();
      rd.onload = function () {
        postForm("import_prodi", { csv_text: rd.result }).then(function (res) {
          if (res.ok) masterProdiCache = null;
          showToast("Imported: " + (res.imported || 0) + ", Skipped: " + (res.skipped || 0), !res.ok);
          load();
        });
      };
      rd.readAsText(f);
    };
    load();
  }

  function renderSettings() {
    var body = document.getElementById("ts-ap-body");
    getJson({ action: "get_settings" }).then(function (data) {
      var s = data.settings || {};
      body.innerHTML =
        '<div class="ts-ap-card">' +
          '<p class="ts-ap-meta">' + esc(tr("pdp_note")) + '</p>' +
          '<div class="ts-ap-form-grid">' +
            '<label>Public Map Enabled<select id="st-pub" class="ts-ap-select"><option value="1"' + (s.public_map_enabled ? " selected" : "") + '>Yes</option><option value="0"' + (!s.public_map_enabled ? " selected" : "") + '>No</option></select></label>' +
            '<label>ID Prefix Mode<select id="st-pfx" class="ts-ap-select"><option value="nidn_all"' + (s.id_prefix_mode === "nidn_all" ? " selected" : "") + '>nidn for all 10-digit IDs (UNSOED/RAMA)</option><option value="pddikti_auto"' + (s.id_prefix_mode === "pddikti_auto" ? " selected" : "") + '>Auto nidn / nidk (88*) / nup (99*)</option></select></label>' +
            '<label>Department Field Mode<select id="st-dep" class="ts-ap-select"><option value="flexible"' + (s.department_mode === "flexible" ? " selected" : "") + '>Flexible (allow manual fallback)</option><option value="strict"' + (s.department_mode === "strict" ? " selected" : "") + '>Strict (must pick from Master Prodi)</option></select></label>' +
            '<label>Overload Ratio Threshold<input type="number" step="0.1" id="st-ovr" class="ts-ap-input" value="' + esc(s.overload_ratio || 1.5) + '" /></label>' +
            '<label>Max Public Advisors<input type="number" id="st-mad" class="ts-ap-input" value="' + esc(s.max_public_advisors || 180) + '" /></label>' +
            '<label>Max Public Subjects<input type="number" id="st-msb" class="ts-ap-input" value="' + esc(s.max_public_subjects || 140) + '" /></label>' +
          '</div>' +
          '<div class="ts-ap-form-btns">' +
            '<button type="button" class="ts-ap-btn ts-ap-btn-primary" id="st-save">' + esc(tr("save")) + '</button>' +
            '<button type="button" class="ts-ap-btn ts-ap-btn-gold" id="st-rebuild">' + esc(tr("rebuild_map")) + '</button>' +
          '</div>' +
        '</div>';
      document.getElementById("st-save").onclick = function () {
        postForm("save_settings", {
          public_map_enabled: document.getElementById("st-pub").value,
          id_prefix_mode: document.getElementById("st-pfx").value,
          department_mode: document.getElementById("st-dep").value,
          overload_ratio: document.getElementById("st-ovr").value,
          max_public_advisors: document.getElementById("st-mad").value,
          max_public_subjects: document.getElementById("st-msb").value,
        }).then(function (res) { showToast(res.ok ? tr("saved_ok") : "Error", !res.ok); });
      };
      document.getElementById("st-rebuild").onclick = function () {
        showToast("Rebuilding public map cache...");
        postForm("rebuild_map", {}).then(function (res) {
          showToast(res.ok ? ("Rebuilt in " + res.seconds + "s (" + res.size + " bytes)") : "Error", !res.ok);
        });
      };
    });
  }

  renderShell();
})();
