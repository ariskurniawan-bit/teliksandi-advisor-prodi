/* ==========================================================================
   Teliksandi Advisor Expertise & Collaboration Map (v1.0.1)
   VOSviewer-Grade Interactive Visualization — Privacy-by-Design (UU PDP)
   - ZERO PII: public academic names, programs, subjects & live works only
     (zero NIDN, NIDK, NUP, NIP, email, or gender)
   - Mode 1 (Default): Advisor Clusters & Co-Supervision (Advisor <-> Advisor)
   - Mode 2: Expertise Network (Advisor <-> Subject)
   - Visual Styles: Network | Overlay (Year) | Density (Heatmap)
   - Retina HiDPI Canvas + Bezier Edges + Label Collision Detection +
     Tooltip + Inspector Drawer + Expert Directory Table + 6 Exports
   ========================================================================== */
(function () {
  "use strict";

  var CLUSTER_COLORS = [
    "#ef4444", // 1 Red
    "#22c55e", // 2 Green
    "#3b82f6", // 3 Blue
    "#eab308", // 4 Amber/Yellow
    "#a855f7", // 5 Purple
    "#06b6d4", // 6 Cyan
    "#f97316", // 7 Orange
    "#ec4899", // 8 Pink
    "#84cc16", // 9 Lime
    "#64748b"  // 10 Slate
  ];

  function vosGradientRGB(t) {
    t = Math.max(0, Math.min(1, t));
    var stops = [
      [37, 99, 235],   // 0.00 Blue
      [6, 182, 212],   // 0.25 Cyan
      [34, 197, 94],   // 0.50 Green
      [234, 179, 8],   // 0.75 Yellow
      [239, 68, 68]    // 1.00 Red
    ];
    var pos = t * (stops.length - 1);
    var idx = Math.min(stops.length - 2, Math.floor(pos));
    var f = pos - idx;
    var a = stops[idx], b = stops[idx + 1];
    return [
      Math.round(a[0] + (b[0] - a[0]) * f),
      Math.round(a[1] + (b[1] - a[1]) * f),
      Math.round(a[2] + (b[2] - a[2]) * f)
    ];
  }

  function rgbStr(rgb, alpha) {
    if (alpha === undefined) return "rgb(" + rgb[0] + "," + rgb[1] + "," + rgb[2] + ")";
    return "rgba(" + rgb[0] + "," + rgb[1] + "," + rgb[2] + "," + alpha + ")";
  }

  function escHtml(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function escCsv(val) {
    var s = String(val == null ? "" : val).replace(/"/g, '""');
    return /[",\r\n]/.test(s) ? '"' + s + '"' : s;
  }

  function escTsv(val) {
    return String(val == null ? "" : val).replace(/[\t\r\n]+/g, " ");
  }

  function escXml(val) {
    return String(val == null ? "" : val)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&apos;");
  }

  function fmtProdi(p) {
    return String(p || "").replace(/^KODEPRODI(\d+)#/i, "$1 — ");
  }

  function triggerDownload(filename, content, mimeType) {
    var blob = new Blob([content], { type: mimeType || "text/plain;charset=utf-8" });
    var url = URL.createObjectURL(blob);
    var link = document.createElement("a");
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(function () { URL.revokeObjectURL(url); }, 1500);
  }

  function roundRect(c, x, y, w, h, r) {
    c.moveTo(x + r, y);
    c.lineTo(x + w - r, y);
    c.quadraticCurveTo(x + w, y, x + w, y + r);
    c.lineTo(x + w, y + h - r);
    c.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    c.lineTo(x + r, y + h);
    c.quadraticCurveTo(x, y + h, x, y + h - r);
    c.lineTo(x, y + r);
    c.quadraticCurveTo(x, y, x + r, y);
  }

  function drawDiamond(c, x, y, r) {
    c.beginPath();
    c.moveTo(x, y - r * 1.12);
    c.lineTo(x + r * 1.12, y);
    c.lineTo(x, y + r * 1.12);
    c.lineTo(x - r * 1.12, y);
    c.closePath();
  }

  var I18N = {
    id: {
      badge: "Peta Kepakaran Dosen",
      pdp_pill: "Patuh UU PDP • Tanpa NIDN/NIP",
      subtitle: function (w, a, s, e) {
        return w.toLocaleString() + " karya publik · " + a.toLocaleString() + " dosen terpetakan · " + s.toLocaleString() + " topik kepakaran · " + e.toLocaleString() + " tautan";
      },
      view_map: "Map View",
      view_tbl: "Direktori Pakar",
      gmode_collab: "Klaster Dosen",
      gmode_exp: "Dosen ↔ Subjek",
      style_net: "Network",
      style_ovl: "Overlay (Tahun)",
      style_den: "Density",
      lbl_color: "Warna:",
      col_cluster: "Klaster Otomatis",
      col_prodi: "Program Studi",
      lbl_prodi: "Prodi:",
      all_prodi: "Semua Prodi",
      lbl_year: "Tahun:",
      all_year: "Semua",
      lbl_top: "Top:",
      lbl_minlink: "Min Link:",
      search_ph: "Cari nama dosen, prodi, atau topik...",
      btn_pause: "Pause",
      btn_play: "Play",
      btn_reset: "Reset",
      btn_dark: "Dark",
      btn_light: "Light",
      btn_full: "Full",
      btn_exit_full: "Exit",
      btn_export: "Export",
      exp_head: "Export Data Publik (Bebas PII)",
      exp_png: "PNG High-Res (2×)",
      exp_png_d: "Gambar peta + judul, legenda & catatan UU PDP",
      exp_csv: "CSV (Excel / SPSS)",
      exp_csv_d: "Daftar dosen/topik, TLS & kepakaran utama",
      exp_vosjson: "VOSviewer JSON (.json)",
      exp_vosjson_d: "Buka langsung di VOSviewer Online/Desktop",
      exp_vosmap: "VOSviewer Map (map.txt)",
      exp_vosmap_d: "Koordinat, klaster & bobot (TSV)",
      exp_vosnet: "VOSviewer Network (network.txt)",
      exp_vosnet_d: "Pasangan tautan kolaborasi / kepakaran",
      exp_gexf: "Gephi Graph (.gexf)",
      exp_gexf_d: "Analisis jaringan & sentralitas",
      status_msg: function (a, s, l, yr, running) {
        var base = a + " dosen" + (s ? " · " + s + " subjek" : "") + " · " + l + " tautan aktif";
        if (yr) base += " · Tahun " + yr;
        if (running) base += " · menyusun jaringan...";
        return base;
      },
      leg_cluster: "Klaster Kepakaran",
      leg_prodi: "Program Studi",
      leg_year: "Rata-rata Tahun Bimbingan",
      leg_density: "Kepadatan Kepakaran / Kolaborasi",
      leg_low: "Rendah",
      leg_mid: "Sedang",
      leg_high: "Tinggi",
      leg_shape_adv: "Lingkaran = Dosen",
      leg_shape_sub: "Belah ketupat = Subjek",
      insp_title: "Petunjuk Interaksi",
      insp_tips: [
        "<strong>Mode Klaster Dosen</strong> menampilkan jaringan kolaborasi membimbing (seperti Co-authorship VOSviewer).",
        "<strong>Mode Dosen ↔ Subjek</strong> memetakan dosen pakar berdasarkan topik keilmuan.",
        "<strong>Hover</strong> node untuk menyorot jaringan terkait; <strong>Klik</strong> untuk melihat profil kepakaran & karya terbaru.",
        "<strong>Direktori Pakar</strong> memudahkan pencarian dosen berdasarkan kata kunci topik."
      ],
      pdp_box: "Seluruh data yang ditampilkan bersifat publik dan <strong>patuh UU PDP No. 27/2022</strong> (tanpa NIDN, NIDK, NUP, NIP, atau email).",
      kpi_works: "Karya Publik",
      kpi_p12: "P1 / P2",
      kpi_tls: "Links / TLS",
      kpi_avg_yr: "Rata-rata Tahun",
      sec_subj: "Subjek Kepakaran Utama",
      sec_subj_hint: "Klik topik untuk memetakan dosen pakar",
      sec_partners: "Mitra Pembimbing",
      sec_recent: "Karya Terbimbing Terbaru",
      sec_top_adv: "Dosen Pembimbing Terkait",
      no_data: "Tidak ada data yang cocok dengan filter saat ini.",
      tbl_summary: function (n, yr) {
        return "Menampilkan <strong>" + n + "</strong> entri" + (yr ? " (Tahun " + yr + ")" : "") + " · Klik <strong>Fokus</strong> untuk menyorot di peta.";
      },
      th_name: "Nama Dosen / Topik",
      th_kind: "Tipe",
      th_prodi: "Program Studi",
      th_works: "Karya",
      th_links: "Links",
      th_tls: "TLS",
      th_year: "Rerata Thn",
      th_expertise: "Kepakaran Utama",
      th_act: "Peta",
      btn_focus: "Fokus",
      kind_advisor: "Dosen",
      kind_subject: "Subjek",
      load_err: "Gagal memuat peta kepakaran dosen",
      cluster_lbl: "Klaster ",
      unspec: "Tidak Diketahui"
    },
    en: {
      badge: "Advisor Expertise Map",
      pdp_pill: "Privacy-by-Design • No NIDN/NIP",
      subtitle: function (w, a, s, e) {
        return w.toLocaleString() + " public works · " + a.toLocaleString() + " mapped advisors · " + s.toLocaleString() + " expertise topics · " + e.toLocaleString() + " links";
      },
      view_map: "Map View",
      view_tbl: "Expert Directory",
      gmode_collab: "Advisor Clusters",
      gmode_exp: "Advisor ↔ Subject",
      style_net: "Network",
      style_ovl: "Overlay (Year)",
      style_den: "Density",
      lbl_color: "Color:",
      col_cluster: "Auto Clusters",
      col_prodi: "Study Program",
      lbl_prodi: "Program:",
      all_prodi: "All Programs",
      lbl_year: "Year:",
      all_year: "All",
      lbl_top: "Top:",
      lbl_minlink: "Min Link:",
      search_ph: "Search advisor name, program, or topic...",
      btn_pause: "Pause",
      btn_play: "Play",
      btn_reset: "Reset",
      btn_dark: "Dark",
      btn_light: "Light",
      btn_full: "Full",
      btn_exit_full: "Exit",
      btn_export: "Export",
      exp_head: "Export Public Data (PII-Free)",
      exp_png: "PNG High-Res (2×)",
      exp_png_d: "Map image + title, legend & privacy note",
      exp_csv: "CSV (Excel / SPSS)",
      exp_csv_d: "Advisor/topic list, TLS & top subjects",
      exp_vosjson: "VOSviewer JSON (.json)",
      exp_vosjson_d: "Open directly in VOSviewer Online/Desktop",
      exp_vosmap: "VOSviewer Map (map.txt)",
      exp_vosmap_d: "Coordinates, clusters & weights (TSV)",
      exp_vosnet: "VOSviewer Network (network.txt)",
      exp_vosnet_d: "Collaboration / expertise link pairs",
      exp_gexf: "Gephi Graph (.gexf)",
      exp_gexf_d: "Network analysis & centrality",
      status_msg: function (a, s, l, yr, running) {
        var base = a + " advisors" + (s ? " · " + s + " subjects" : "") + " · " + l + " active links";
        if (yr) base += " · Years " + yr;
        if (running) base += " · laying out network...";
        return base;
      },
      leg_cluster: "Expertise Clusters",
      leg_prodi: "Study Programs",
      leg_year: "Average Supervision Year",
      leg_density: "Expertise / Collaboration Density",
      leg_low: "Low",
      leg_mid: "Medium",
      leg_high: "High",
      leg_shape_adv: "Circle = Advisor",
      leg_shape_sub: "Diamond = Subject",
      insp_title: "Interaction Guide",
      insp_tips: [
        "<strong>Advisor Clusters</strong> shows the co-supervision network (VOSviewer co-authorship style).",
        "<strong>Advisor ↔ Subject</strong> maps subject-matter experts to research topics.",
        "<strong>Hover</strong> a node to spotlight its network; <strong>Click</strong> to view expertise profile & recent works.",
        "Use <strong>Expert Directory</strong> to search advisors by topic keyword."
      ],
      pdp_box: "All displayed data is public and <strong>privacy-by-design</strong> (zero NIDN, NIDK, NUP, NIP, or email exposed).",
      kpi_works: "Public Works",
      kpi_p12: "P1 / P2",
      kpi_tls: "Links / TLS",
      kpi_avg_yr: "Avg Year",
      sec_subj: "Top Expertise Subjects",
      sec_subj_hint: "Click a topic to map matching advisors",
      sec_partners: "Co-Supervision Partners",
      sec_recent: "Recent Supervised Works",
      sec_top_adv: "Related Advisors",
      no_data: "No data matches the current filters.",
      tbl_summary: function (n, yr) {
        return "Showing <strong>" + n + "</strong> entries" + (yr ? " (Years " + yr + ")" : "") + " · Click <strong>Focus</strong> to locate on map.";
      },
      th_name: "Advisor / Topic",
      th_kind: "Type",
      th_prodi: "Study Program",
      th_works: "Works",
      th_links: "Links",
      th_tls: "TLS",
      th_year: "Avg Year",
      th_expertise: "Top Expertise",
      th_act: "Map",
      btn_focus: "Focus",
      kind_advisor: "Advisor",
      kind_subject: "Subject",
      load_err: "Failed to load advisor expertise map",
      cluster_lbl: "Cluster ",
      unspec: "Unspecified"
    }
  };

  function init() {
    var root = document.getElementById("ts-am-app");
    if (!root) return;

    var DATA_URL = root.getAttribute("data-data-url") || "/cgi/teliksandi_advisor_map_data";
    var RELPATH = (root.getAttribute("data-relpath") || "").replace(/\/+$/, "");
    var rawLang = (localStorage.getItem("ts_am_lang") || "").toLowerCase();
    var lang = "id";
    if (rawLang === "en" || rawLang === "id") {
      lang = rawLang;
    } else {
      var nav = document.querySelector(".repo-navbar");
      var isIdSite = nav && /petunjuk|beranda/i.test(nav.textContent || "");
      lang = isIdSite ? "id" : ((root.getAttribute("data-eprints-lang") || "en").toLowerCase() === "id" ? "id" : "en");
    }

    root.innerHTML = '<div class="ts-am-loading">Loading Advisor Expertise Map...</div>';

    fetch(DATA_URL, { credentials: "same-origin" })
      .then(function (r) {
        if (!r.ok) throw new Error("HTTP " + r.status);
        return r.json();
      })
      .then(function (payload) {
        bootMap(root, payload, RELPATH, lang);
      })
      .catch(function (err) {
        var msg = (I18N[lang] && I18N[lang].load_err) || I18N.en.load_err;
        root.innerHTML = '<div class="ts-ap-toast ts-ap-toast-err">' + escHtml(msg + " (" + err.message + ").") + '</div>';
      });
  }

  function computeYearStats(yearsObj, yf, yt) {
    if (!yearsObj) return { count: 0, avgYear: null, minYear: null, maxYear: null };
    var cnt = 0, sum = 0, yMin = null, yMax = null;
    var keys = Object.keys(yearsObj);
    for (var i = 0; i < keys.length; i++) {
      var y = parseInt(keys[i], 10);
      if (isNaN(y)) continue;
      if (yf !== null && y < yf) continue;
      if (yt !== null && y > yt) continue;
      var c = Number(yearsObj[keys[i]] || 0);
      if (c <= 0) continue;
      cnt += c;
      sum += y * c;
      if (yMin === null || y < yMin) yMin = y;
      if (yMax === null || y > yMax) yMax = y;
    }
    return {
      count: cnt,
      avgYear: cnt > 0 ? Math.round((sum / cnt) * 100) / 100 : null,
      minYear: yMin,
      maxYear: yMax
    };
  }

  // Lightweight weighted label-propagation clustering (0..9) for VOSviewer cluster palette
  function assignClusters(nodes, adjMap) {
    if (!nodes.length) return;
    var label = {};
    var nodeMap = {};
    nodes.forEach(function (n, idx) {
      nodeMap[n.id] = n;
      label[n.id] = idx;
    });
    var order = nodes.slice().sort(function (a, b) { return b.weight - a.weight; });
    for (var iter = 0; iter < 12; iter++) {
      var changed = 0;
      for (var i = 0; i < order.length; i++) {
        var u = order[i];
        var nbrs = adjMap[u.id] || [];
        if (!nbrs.length) continue;
        var scores = {};
        for (var j = 0; j < nbrs.length; j++) {
          var lb = label[nbrs[j].node.id];
          scores[lb] = (scores[lb] || 0) + nbrs[j].weight;
        }
        var best = label[u.id];
        var bestScore = scores[best] || -1;
        var skeys = Object.keys(scores);
        for (var k = 0; k < skeys.length; k++) {
          var cand = Number(skeys[k]);
          if (scores[skeys[k]] > bestScore) {
            bestScore = scores[skeys[k]];
            best = cand;
          }
        }
        if (best !== label[u.id]) {
          label[u.id] = best;
          changed++;
        }
      }
      if (changed === 0) break;
    }
    // Remap top communities to dense indices 0..9 ordered by total weight
    var commW = {};
    nodes.forEach(function (n) {
      var c = label[n.id];
      commW[c] = (commW[c] || 0) + n.weight;
    });
    var ranked = Object.keys(commW).sort(function (a, b) { return commW[b] - commW[a]; });
    var remap = {};
    ranked.forEach(function (cid, idx) { remap[cid] = idx % CLUSTER_COLORS.length; });
    nodes.forEach(function (n) { n.cluster = remap[label[n.id]] || 0; });
  }

  function bootMap(root, raw, RELPATH, initialLang) {
    var meta = raw.meta || {};
    var advisorsRaw = raw.advisors || [];
    var subjectsRaw = raw.subjects || [];
    var asEdgesRaw = raw.advisor_subject_edges || [];
    var coEdgesRaw = raw.co_supervision_edges || [];
    var prodiList = meta.prodi_list || [];
    var advisorById = {};
    var subjectById = {};
    advisorsRaw.forEach(function (a) { advisorById[a.id] = a; });
    subjectsRaw.forEach(function (s) { subjectById[s.id] = s; });

    var state = {
      lang: initialLang || "id",
      view: "map",         // map | table
      graphMode: "collab", // collab (default) | expertise
      styleMode: "network",// network | overlay | density
      colorBy: "cluster",  // cluster | prodi
      prodi: "all",
      yearFrom: null,
      yearTo: null,
      topN: Math.min(90, Math.max(20, advisorsRaw.length || 90)),
      minLink: 2,
      searchQuery: "",
      sortKey: "weight",
      sortDir: "desc",
      dark: false,
      physicsRunning: true,
      alpha: 1.0,
      hasFitOnce: false,
      camX: 0,
      camY: 0,
      camScale: 1.0,
      viewW: 900,
      viewH: 600,
      hoveredNode: null,
      selectedNode: null,
      draggingNode: null,
      panning: false,
      movedDuringDrag: false,
      panStartX: 0,
      panStartY: 0,
      camStartX: 0,
      camStartY: 0,
      nodes: [],
      links: [],
      adjMap: {},
      maxEdgeW: 1,
      prodiColorMap: {},
      densityDirty: true,
      densityCanvas: null,
      rafId: null
    };

    prodiList.forEach(function (p, i) {
      state.prodiColorMap[p] = CLUSTER_COLORS[i % CLUSTER_COLORS.length];
    });

    function tr(k) {
      return (I18N[state.lang] && I18N[state.lang][k]) || I18N.en[k] || k;
    }

    function formatYearSuffix() {
      if (state.yearFrom === null && state.yearTo === null) return "";
      var f = state.yearFrom !== null ? String(state.yearFrom) : String(meta.year_min || "");
      var t = state.yearTo !== null ? String(state.yearTo) : String(meta.year_max || "");
      return f + "–" + t;
    }

    function renderShell() {
      var pubMin = Number(meta.year_min || 2004);
      var pubMax = Number(meta.year_max || new Date().getFullYear());
      var edgeTotal = state.graphMode === "collab" ? coEdgesRaw.length : asEdgesRaw.length;
      var maxTop = Math.max(20, Math.min(180, state.graphMode === "collab" ? (advisorsRaw.length || 120) : (advisorsRaw.length + subjectsRaw.length)));
      if (state.topN > maxTop) state.topN = maxTop;

      var yearOpts = '<option value="">' + escHtml(tr("all_year")) + '</option>';
      for (var y = pubMax; y >= pubMin; y--) {
        yearOpts += '<option value="' + y + '">' + y + '</option>';
      }

      var prodiOpts = '<option value="all">' + escHtml(tr("all_prodi")) + '</option>';
      prodiList.forEach(function (p) {
        prodiOpts += '<option value="' + escHtml(p) + '"' + (state.prodi === p ? ' selected' : '') + '>' + escHtml(fmtProdi(p)) + '</option>';
      });

      root.innerHTML =
        '<div class="ts-am-shell" id="ts-am-shell">' +
          '<div class="ts-am-header">' +
            '<div class="ts-am-header-left">' +
              '<div class="ts-am-title-row">' +
                '<span class="ts-am-badge">' + escHtml(tr("badge")) + '</span>' +
                '<span class="ts-am-pdp-pill">' + escHtml(tr("pdp_pill")) + '</span>' +
              '</div>' +
              '<p class="ts-am-subtitle" id="ts-am-subtitle">' + escHtml(tr("subtitle")(meta.total_works || 0, advisorsRaw.length, subjectsRaw.length, edgeTotal)) + '</p>' +
            '</div>' +
            '<div class="ts-am-header-right">' +
              '<div class="ts-am-segmented" role="tablist">' +
                '<button type="button" class="ts-am-view-btn' + (state.view === "map" ? " is-active" : "") + '" data-view="map">' + escHtml(tr("view_map")) + '</button>' +
                '<button type="button" class="ts-am-view-btn' + (state.view === "table" ? " is-active" : "") + '" data-view="table">' + escHtml(tr("view_tbl")) + '</button>' +
              '</div>' +
              '<button type="button" class="ts-am-btn ts-am-btn-lang" id="ts-am-lang">' + (state.lang === "id" ? "EN" : "ID") + '</button>' +
            '</div>' +
          '</div>' +

          '<div class="ts-am-toolbar">' +
            '<div class="ts-am-segmented" role="tablist">' +
              '<button type="button" class="ts-am-gmode-btn' + (state.graphMode === "collab" ? " is-active" : "") + '" data-gmode="collab">' + escHtml(tr("gmode_collab")) + '</button>' +
              '<button type="button" class="ts-am-gmode-btn' + (state.graphMode === "expertise" ? " is-active" : "") + '" data-gmode="expertise">' + escHtml(tr("gmode_exp")) + '</button>' +
            '</div>' +

            '<div class="ts-am-segmented" role="tablist">' +
              '<button type="button" class="ts-am-style-btn' + (state.styleMode === "network" ? " is-active" : "") + '" data-style="network">' + escHtml(tr("style_net")) + '</button>' +
              '<button type="button" class="ts-am-style-btn' + (state.styleMode === "overlay" ? " is-active" : "") + '" data-style="overlay">' + escHtml(tr("style_ovl")) + '</button>' +
              '<button type="button" class="ts-am-style-btn' + (state.styleMode === "density" ? " is-active" : "") + '" data-style="density">' + escHtml(tr("style_den")) + '</button>' +
            '</div>' +

            '<div class="ts-am-ctrl" id="ts-am-color-wrap">' +
              '<label for="ts-am-color">' + escHtml(tr("lbl_color")) + '</label>' +
              '<select id="ts-am-color" class="ts-am-select">' +
                '<option value="cluster"' + (state.colorBy === "cluster" ? " selected" : "") + '>' + escHtml(tr("col_cluster")) + '</option>' +
                '<option value="prodi"' + (state.colorBy === "prodi" ? " selected" : "") + '>' + escHtml(tr("col_prodi")) + '</option>' +
              '</select>' +
            '</div>' +

            '<div class="ts-am-ctrl">' +
              '<label for="ts-am-prodi">' + escHtml(tr("lbl_prodi")) + '</label>' +
              '<select id="ts-am-prodi" class="ts-am-select ts-am-select-prodi">' + prodiOpts + '</select>' +
            '</div>' +

            '<div class="ts-am-ctrl">' +
              '<label for="ts-am-yfrom">' + escHtml(tr("lbl_year")) + '</label>' +
              '<select id="ts-am-yfrom" class="ts-am-select ts-am-select-yr">' + yearOpts + '</select>' +
              '<span class="ts-am-sep">–</span>' +
              '<select id="ts-am-yto" class="ts-am-select ts-am-select-yr">' + yearOpts + '</select>' +
            '</div>' +

            '<div class="ts-am-ctrl">' +
              '<label for="ts-am-top">' + escHtml(tr("lbl_top")) + ' <strong id="ts-am-top-val">' + state.topN + '</strong></label>' +
              '<input type="range" id="ts-am-top" class="ts-am-range" min="20" max="' + maxTop + '" step="5" value="' + state.topN + '" />' +
            '</div>' +

            '<div class="ts-am-ctrl">' +
              '<label for="ts-am-minlink">' + escHtml(tr("lbl_minlink")) + ' <strong id="ts-am-minlink-val">' + state.minLink + '</strong></label>' +
              '<input type="range" id="ts-am-minlink" class="ts-am-range" min="1" max="15" step="1" value="' + state.minLink + '" />' +
            '</div>' +

            '<div class="ts-am-ctrl ts-am-search-wrap">' +
              '<input type="search" id="ts-am-search" list="ts-am-datalist" class="ts-am-input" value="' + escHtml(state.searchQuery) + '" placeholder="' + escHtml(tr("search_ph")) + '" />' +
              '<datalist id="ts-am-datalist"></datalist>' +
            '</div>' +

            '<div class="ts-am-toolbar-actions">' +
              '<button type="button" class="ts-am-btn ts-am-btn-icon" id="ts-am-btn-physics">' + escHtml(state.physicsRunning ? tr("btn_pause") : tr("btn_play")) + '</button>' +
              '<button type="button" class="ts-am-btn ts-am-btn-icon" id="ts-am-btn-reset">' + escHtml(tr("btn_reset")) + '</button>' +
              '<button type="button" class="ts-am-btn ts-am-btn-icon" id="ts-am-btn-dark">' + escHtml(state.dark ? tr("btn_light") : tr("btn_dark")) + '</button>' +
              '<button type="button" class="ts-am-btn ts-am-btn-icon" id="ts-am-btn-full">' + escHtml(tr("btn_full")) + '</button>' +
              '<div class="ts-am-export-wrap">' +
                '<button type="button" class="ts-am-btn ts-am-btn-primary" id="ts-am-btn-export" aria-haspopup="true" aria-expanded="false">' + escHtml(tr("btn_export")) + ' &#9662;</button>' +
                '<div class="ts-am-export-menu" id="ts-am-export-menu" hidden>' +
                  '<div class="ts-am-export-head">' + escHtml(tr("exp_head")) + '</div>' +
                  '<button type="button" class="ts-am-export-item" data-export="png"><strong>' + escHtml(tr("exp_png")) + '</strong><span>' + escHtml(tr("exp_png_d")) + '</span></button>' +
                  '<button type="button" class="ts-am-export-item" data-export="csv"><strong>' + escHtml(tr("exp_csv")) + '</strong><span>' + escHtml(tr("exp_csv_d")) + '</span></button>' +
                  '<button type="button" class="ts-am-export-item" data-export="vosjson"><strong>' + escHtml(tr("exp_vosjson")) + '</strong><span>' + escHtml(tr("exp_vosjson_d")) + '</span></button>' +
                  '<button type="button" class="ts-am-export-item" data-export="vosmap"><strong>' + escHtml(tr("exp_vosmap")) + '</strong><span>' + escHtml(tr("exp_vosmap_d")) + '</span></button>' +
                  '<button type="button" class="ts-am-export-item" data-export="vosnet"><strong>' + escHtml(tr("exp_vosnet")) + '</strong><span>' + escHtml(tr("exp_vosnet_d")) + '</span></button>' +
                  '<button type="button" class="ts-am-export-item" data-export="gexf"><strong>' + escHtml(tr("exp_gexf")) + '</strong><span>' + escHtml(tr("exp_gexf_d")) + '</span></button>' +
                '</div>' +
              '</div>' +
            '</div>' +
          '</div>' +

          '<div class="ts-am-workspace" id="ts-am-workspace"' + (state.view === "table" ? " hidden" : "") + '>' +
            '<div class="ts-am-canvas-wrap' + (state.dark ? " is-dark" : "") + '" id="ts-am-canvas-wrap">' +
              '<canvas id="ts-am-canvas"></canvas>' +
              '<div class="ts-am-status-bar" id="ts-am-status"></div>' +
              '<div class="ts-am-legend" id="ts-am-legend"></div>' +
              '<div class="ts-am-tooltip" id="ts-am-tooltip" hidden></div>' +
            '</div>' +
            '<aside class="ts-am-inspector" id="ts-am-inspector">' +
              '<div id="ts-am-insp-empty" class="ts-am-insp-empty">' +
                '<h3>' + escHtml(tr("insp_title")) + '</h3>' +
                '<ul>' + tr("insp_tips").map(function (t) { return '<li>' + t + '</li>'; }).join("") + '</ul>' +
                '<div class="ts-am-pdp-note">' + tr("pdp_box") + '</div>' +
              '</div>' +
              '<div id="ts-am-insp-detail" class="ts-am-insp-detail" hidden></div>' +
            '</aside>' +
          '</div>' +

          '<div class="ts-am-table-view" id="ts-am-table-view"' + (state.view === "map" ? " hidden" : "") + '></div>' +
        '</div>';

      // Restore year selections
      if (state.yearFrom !== null) document.getElementById("ts-am-yfrom").value = String(state.yearFrom);
      if (state.yearTo !== null) document.getElementById("ts-am-yto").value = String(state.yearTo);

      bindShellEvents();
      rebuildSubgraph(true);
      if (state.view === "map") {
        resizeCanvas();
        startLoop();
      } else {
        renderTableView();
      }
    }

    var canvas, ctx, wrap, tooltip;

    function resizeCanvas() {
      canvas = document.getElementById("ts-am-canvas");
      wrap = document.getElementById("ts-am-canvas-wrap");
      tooltip = document.getElementById("ts-am-tooltip");
      if (!canvas || !wrap) return;
      ctx = canvas.getContext("2d");
      var rect = wrap.getBoundingClientRect();
      if (rect.width < 20 || rect.height < 20) return;
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(320, Math.floor(rect.width * dpr));
      canvas.height = Math.max(400, Math.floor(rect.height * dpr));
      canvas.style.width = rect.width + "px";
      canvas.style.height = rect.height + "px";
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      state.viewW = rect.width;
      state.viewH = rect.height;
      state.densityDirty = true;
    }

    function worldToScreen(wx, wy) {
      return {
        x: state.viewW * 0.5 + (wx - state.camX) * state.camScale,
        y: state.viewH * 0.5 + (wy - state.camY) * state.camScale
      };
    }

    function screenToWorld(sx, sy) {
      return {
        x: (sx - state.viewW * 0.5) / state.camScale + state.camX,
        y: (sy - state.viewH * 0.5) / state.camScale + state.camY
      };
    }

    function getNodeColor(n) {
      if (state.styleMode === "overlay") {
        var minY = state.yearFrom !== null ? state.yearFrom : (meta.year_min || 2008);
        var maxY = state.yearTo !== null ? state.yearTo : (meta.year_max || 2026);
        if (maxY <= minY) maxY = minY + 1;
        var y = n.avgYear || minY;
        return rgbStr(vosGradientRGB((y - minY) / (maxY - minY)));
      }
      if (state.graphMode === "expertise" && n.kind === "subject") {
        return "#dfa600";
      }
      if (state.colorBy === "prodi") {
        return state.prodiColorMap[n.prodi] || "#64748b";
      }
      return CLUSTER_COLORS[(n.cluster || 0) % CLUSTER_COLORS.length];
    }

    function rebuildSubgraph(resetLayout) {
      var pf = state.prodi;
      var yf = state.yearFrom;
      var yt = state.yearTo;
      var q = (state.searchQuery || "").toLowerCase().trim();

      var advCandidates = {};
      var subjCandidates = {};

      advisorsRaw.forEach(function (a) {
        if (pf !== "all" && a.prodi !== pf) return;
        var ys = computeYearStats(a.years, yf, yt);
        if (ys.count <= 0) return;
        var subjLabels = (a.top_subjects || []).map(function (x) { return (x.label || "").toLowerCase(); }).join(" ");
        advCandidates[a.id] = {
          id: a.id,
          kind: "advisor",
          label: a.name,
          prodi: a.prodi || tr("unspec"),
          weight: ys.count,
          avgYear: ys.avgYear,
          minYear: ys.minYear,
          maxYear: ys.maxYear,
          searchHay: ((a.name || "") + " " + (a.prodi || "") + " " + subjLabels).toLowerCase(),
          raw: a
        };
      });

      if (state.graphMode === "expertise") {
        subjectsRaw.forEach(function (s) {
          var ys = computeYearStats(s.years, yf, yt);
          if (ys.count <= 0) return;
          subjCandidates[s.id] = {
            id: "s:" + s.id,
            rawId: s.id,
            kind: "subject",
            label: s.label,
            prodi: "",
            weight: ys.count,
            avgYear: ys.avgYear,
            minYear: ys.minYear,
            maxYear: ys.maxYear,
            searchHay: (s.label || "").toLowerCase(),
            raw: s
          };
        });
      }

      var rawEdgesFiltered = [];
      var touched = {};

      if (state.graphMode === "collab") {
        coEdgesRaw.forEach(function (e) {
          var s = advCandidates[e.source];
          var t = advCandidates[e.target];
          if (!s || !t) return;
          var w = computeYearStats(e.years, yf, yt).count;
          if (w < state.minLink) return;
          if (q && s.searchHay.indexOf(q) === -1 && t.searchHay.indexOf(q) === -1) return;
          rawEdgesFiltered.push({ sId: s.id, tId: t.id, weight: w, cross: !!e.cross_prodi, shared: e.shared_subjects || [] });
          touched[s.id] = s;
          touched[t.id] = t;
        });
        // If user filtered by Prodi/Search and edges are sparse at minLink>1, keep matching advisors as nodes
        if (q && Object.keys(touched).length === 0) {
          Object.keys(advCandidates).forEach(function (id) {
            if (advCandidates[id].searchHay.indexOf(q) !== -1) touched[id] = advCandidates[id];
          });
        }
      } else {
        asEdgesRaw.forEach(function (e) {
          var a = advCandidates[e.advisor];
          var s = subjCandidates[e.subject];
          if (!a || !s) return;
          var w = computeYearStats(e.years, yf, yt).count;
          if (w < state.minLink) return;
          if (q && a.searchHay.indexOf(q) === -1 && s.searchHay.indexOf(q) === -1) return;
          rawEdgesFiltered.push({ sId: a.id, tId: s.id, weight: w, cross: false, shared: [] });
          touched[a.id] = a;
          touched[s.id] = s;
        });
      }

      var nodeArr = Object.keys(touched).map(function (k) { return touched[k]; });
      nodeArr.sort(function (a, b) { return b.weight - a.weight || a.label.localeCompare(b.label); });
      if (nodeArr.length > state.topN) nodeArr = nodeArr.slice(0, state.topN);

      var maxW = 1;
      nodeArr.forEach(function (n) { if (n.weight > maxW) maxW = n.weight; });

      var prevPos = {};
      if (!resetLayout) {
        state.nodes.forEach(function (n) { prevPos[n.id] = { x: n.x, y: n.y }; });
      }

      var spread = Math.max(240, Math.sqrt(Math.max(1, nodeArr.length)) * 46);
      var nodeById = {};
      state.nodes = nodeArr.map(function (n, idx) {
        var ratio = Math.sqrt(n.weight / maxW);
        var radius = n.kind === "advisor" ? (8 + ratio * 22) : (6 + ratio * 15);
        var ang = idx * 2.399963229728653; // Golden angle spiral avoids overlap on frame 0
        var dist = (0.18 + Math.sqrt((idx + 1) / Math.max(1, nodeArr.length)) * 0.85) * spread;
        var prev = prevPos[n.id];
        var obj = {
          id: n.id,
          rawId: n.rawId || n.id,
          kind: n.kind,
          label: n.label,
          prodi: n.prodi,
          weight: n.weight,
          avgYear: n.avgYear,
          minYear: n.minYear,
          maxYear: n.maxYear,
          raw: n.raw,
          cluster: 0,
          linksCount: 0,
          totalLinkStrength: 0,
          radius: radius,
          x: prev ? prev.x : Math.cos(ang) * dist,
          y: prev ? prev.y : Math.sin(ang) * dist,
          vx: 0,
          vy: 0
        };
        nodeById[obj.id] = obj;
        return obj;
      });

      state.links = [];
      state.adjMap = {};
      var maxEdgeW = 1;
      rawEdgesFiltered.forEach(function (re) {
        var s = nodeById[re.sId];
        var t = nodeById[re.tId];
        if (!s || !t) return;
        if (re.weight > maxEdgeW) maxEdgeW = re.weight;
        var assoc = (s.weight > 0 && t.weight > 0) ? (re.weight / Math.sqrt(s.weight * t.weight)) : 0.1;
        state.links.push({ source: s, target: t, weight: re.weight, strength: assoc, cross: re.cross, shared: re.shared });
        state.adjMap[s.id] = state.adjMap[s.id] || [];
        state.adjMap[t.id] = state.adjMap[t.id] || [];
        state.adjMap[s.id].push({ node: t, weight: re.weight, shared: re.shared });
        state.adjMap[t.id].push({ node: s, weight: re.weight, shared: re.shared });
      });

      state.maxEdgeW = maxEdgeW;
      state.nodes.forEach(function (n) {
        var nbrs = state.adjMap[n.id] || [];
        nbrs.sort(function (a, b) { return b.weight - a.weight; });
        n.linksCount = nbrs.length;
        var tls = 0;
        for (var i = 0; i < nbrs.length; i++) tls += nbrs[i].weight;
        n.totalLinkStrength = tls;
      });

      assignClusters(state.nodes, state.adjMap);

      // Populate datalist with advisors + subjects
      var dl = document.getElementById("ts-am-datalist");
      if (dl) {
        var seen = {};
        var opts = [];
        advisorsRaw.forEach(function (a) {
          if (!seen[a.name]) { seen[a.name] = 1; opts.push(a.name); }
        });
        subjectsRaw.forEach(function (s) {
          if (!seen[s.label]) { seen[s.label] = 1; opts.push(s.label); }
        });
        dl.innerHTML = opts.slice(0, 320).map(function (t) { return '<option value="' + escHtml(t) + '"></option>'; }).join("");
      }

      if (state.selectedNode && nodeById[state.selectedNode.id]) {
        state.selectedNode = nodeById[state.selectedNode.id];
        renderInspector(state.selectedNode);
      } else if (state.selectedNode && !nodeById[state.selectedNode.id]) {
        state.selectedNode = null;
        renderInspector(null);
      }

      state.alpha = 1.0;
      state.hasFitOnce = false;
      state.densityDirty = true;
      updateStatus();
      updateLegend();
      if (state.view === "table") renderTableView();
      if (!state.physicsRunning && state.view === "map") draw();
    }

    function updateStatus() {
      var el = document.getElementById("ts-am-status");
      if (!el) return;
      var aCnt = 0, sCnt = 0;
      state.nodes.forEach(function (n) { if (n.kind === "advisor") aCnt++; else sCnt++; });
      el.textContent = tr("status_msg")(aCnt, sCnt, state.links.length, formatYearSuffix(), state.alpha > 0.04 && state.physicsRunning);
    }

    function updateLegend() {
      var leg = document.getElementById("ts-am-legend");
      if (!leg) return;
      if (state.styleMode === "overlay") {
        var y0 = state.yearFrom !== null ? state.yearFrom : Math.round(meta.year_min || 2008);
        var y1 = state.yearTo !== null ? state.yearTo : Math.round(meta.year_max || 2026);
        var ym = Math.round((y0 + y1) * 0.5);
        leg.innerHTML =
          '<div class="ts-am-legend-title">' + escHtml(tr("leg_year")) + '</div>' +
          '<div class="ts-am-colorbar"></div>' +
          '<div class="ts-am-colorbar-labels"><span>' + y0 + '</span><span>' + ym + '</span><span>' + y1 + '</span></div>';
        return;
      }
      if (state.styleMode === "density") {
        leg.innerHTML =
          '<div class="ts-am-legend-title">' + escHtml(tr("leg_density")) + '</div>' +
          '<div class="ts-am-colorbar"></div>' +
          '<div class="ts-am-colorbar-labels"><span>' + escHtml(tr("leg_low")) + '</span><span>' + escHtml(tr("leg_mid")) + '</span><span>' + escHtml(tr("leg_high")) + '</span></div>';
        return;
      }

      var groups = {};
      state.nodes.forEach(function (n) {
        if (state.graphMode === "expertise" && n.kind === "subject") return;
        var key = state.colorBy === "prodi" ? (n.prodi || tr("unspec")) : ("c" + n.cluster);
        var lbl = state.colorBy === "prodi" ? fmtProdi(n.prodi || tr("unspec")) : (tr("cluster_lbl") + (n.cluster + 1));
        if (!groups[key]) groups[key] = { label: lbl, color: getNodeColor(n), count: 0 };
        groups[key].count++;
      });
      var topG = Object.keys(groups).map(function (k) { return groups[k]; }).sort(function (a, b) { return b.count - a.count; }).slice(0, 8);
      var html = '<div class="ts-am-legend-title">' + escHtml(state.colorBy === "prodi" ? tr("leg_prodi") : tr("leg_cluster")) + '</div><div class="ts-am-legend-items">';
      topG.forEach(function (g) {
        var shortL = g.label.length > 26 ? g.label.slice(0, 24) + "…" : g.label;
        html += '<span class="ts-am-legend-item"><i style="background:' + escHtml(g.color) + '"></i>' + escHtml(shortL) + '</span>';
      });
      html += '</div>';
      if (state.graphMode === "expertise") {
        html += '<div class="ts-am-legend-shapes"><span>● ' + escHtml(tr("leg_shape_adv")) + '</span><span>◆ ' + escHtml(tr("leg_shape_sub")) + '</span></div>';
      }
      leg.innerHTML = html;
    }

    function stepPhysics() {
      var nodes = state.nodes;
      var links = state.links;
      var N = nodes.length;
      if (!N) return;

      var alpha = state.alpha;
      var repulseK = 3200 + N * 16;

      for (var i = 0; i < N; i++) {
        var a = nodes[i];
        a.vx -= a.x * 0.014 * alpha;
        a.vy -= a.y * 0.014 * alpha;

        for (var j = i + 1; j < N; j++) {
          var b = nodes[j];
          var dx = b.x - a.x;
          var dy = b.y - a.y;
          var d2 = dx * dx + dy * dy + 1;
          var d = Math.sqrt(d2);

          var f = (repulseK / d2) * alpha;
          if (a.cluster === b.cluster && a.kind === b.kind) f *= 0.68;

          var minDist = a.radius + b.radius + 16;
          if (d < minDist) f += (minDist - d) * 0.48;

          var fx = (dx / d) * f;
          var fy = (dy / d) * f;
          a.vx -= fx; a.vy -= fy;
          b.vx += fx; b.vy += fy;
        }
      }

      for (var k = 0; k < links.length; k++) {
        var e = links[k];
        var ldx = e.target.x - e.source.x;
        var ldy = e.target.y - e.source.y;
        var ld = Math.sqrt(ldx * ldx + ldy * ldy) || 1;
        var targetLen = Math.max(52, 175 - Math.log(1 + e.weight) * 28);
        var pull = (ld - targetLen) * (0.024 + Math.min(e.strength, 0.45) * 0.1) * alpha;
        var lfx = (ldx / ld) * pull;
        var lfy = (ldy / ld) * pull;
        e.source.vx += lfx; e.source.vy += lfy;
        e.target.vx -= lfx; e.target.vy -= lfy;
      }

      for (var m = 0; m < N; m++) {
        var n = nodes[m];
        if (n === state.draggingNode) { n.vx = 0; n.vy = 0; continue; }
        n.vx *= 0.80; n.vy *= 0.80;
        var sp = Math.sqrt(n.vx * n.vx + n.vy * n.vy);
        if (sp > 20) { n.vx = (n.vx / sp) * 20; n.vy = (n.vy / sp) * 20; }
        n.x += n.vx; n.y += n.vy;
      }

      state.alpha = Math.max(0, state.alpha * 0.978 - 0.0012);
      state.densityDirty = true;
      if (!state.hasFitOnce && state.alpha < 0.45) {
        state.hasFitOnce = true;
        fitView(true);
      }
      if (state.alpha < 0.02) updateStatus();
    }

    function fitView(skipDraw) {
      if (!state.nodes.length || !state.viewW || !state.viewH) return;
      var minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
      state.nodes.forEach(function (n) {
        var pad = n.radius + 32;
        if (n.x - pad < minX) minX = n.x - pad;
        if (n.x + pad > maxX) maxX = n.x + pad;
        if (n.y - pad < minY) minY = n.y - pad;
        if (n.y + pad > maxY) maxY = n.y + pad;
      });
      var spanX = Math.max(120, maxX - minX);
      var spanY = Math.max(120, maxY - minY);
      state.camX = (minX + maxX) * 0.5;
      state.camY = (minY + maxY) * 0.5;
      state.camScale = Math.max(0.25, Math.min(2.0, 0.84 * Math.min(state.viewW / spanX, state.viewH / spanY)));
      state.densityDirty = true;
      if (!skipDraw) draw();
    }

    function drawDensityLayer(targetCtx) {
      var w = Math.max(120, Math.floor(state.viewW / 3));
      var h = Math.max(90, Math.floor(state.viewH / 3));
      if (!state.densityCanvas || state.densityCanvas.width !== w || state.densityCanvas.height !== h || state.densityDirty) {
        var off = state.densityCanvas || document.createElement("canvas");
        off.width = w; off.height = h;
        var octx = off.getContext("2d");
        octx.clearRect(0, 0, w, h);

        var maxC = 1;
        state.nodes.forEach(function (n) { if (n.weight > maxC) maxC = n.weight; });
        var sxR = w / state.viewW;
        var syR = h / state.viewH;
        state.nodes.forEach(function (n) {
          var sp = worldToScreen(n.x, n.y);
          var cx = sp.x * sxR, cy = sp.y * syR;
          var rad = Math.max(18, (n.radius * 3.3 * state.camScale) * sxR);
          if (cx + rad < 0 || cy + rad < 0 || cx - rad > w || cy - rad > h) return;
          var inten = Math.min(0.68, 0.16 + 0.48 * Math.sqrt(n.weight / maxC));
          var g = octx.createRadialGradient(cx, cy, 0, cx, cy, rad);
          g.addColorStop(0, "rgba(0,0,0," + inten + ")");
          g.addColorStop(0.55, "rgba(0,0,0," + (inten * 0.42) + ")");
          g.addColorStop(1, "rgba(0,0,0,0)");
          octx.fillStyle = g;
          octx.beginPath();
          octx.arc(cx, cy, rad, 0, Math.PI * 2);
          octx.fill();
        });
        var img = octx.getImageData(0, 0, w, h);
        var px = img.data;
        for (var i = 0; i < px.length; i += 4) {
          var val = px[i + 3] / 255;
          if (val < 0.03) { px[i + 3] = 0; continue; }
          var rgb = vosGradientRGB(Math.min(1, val * 1.15));
          px[i] = rgb[0]; px[i + 1] = rgb[1]; px[i + 2] = rgb[2];
          px[i + 3] = Math.round(Math.min(235, val * 255));
        }
        octx.putImageData(img, 0, 0);
        state.densityCanvas = off;
        state.densityDirty = false;
      }
      targetCtx.save();
      targetCtx.imageSmoothingEnabled = true;
      targetCtx.drawImage(state.densityCanvas, 0, 0, state.viewW, state.viewH);
      targetCtx.restore();
    }

    function draw(customCtx) {
      var c = customCtx || ctx;
      if (!c) return;
      var w = state.viewW, h = state.viewH;
      if (!w || !h) return;

      c.clearRect(0, 0, w, h);
      c.fillStyle = state.dark ? "#0f172a" : "#f8fafc";
      c.fillRect(0, 0, w, h);

      if (!state.nodes.length) {
        c.fillStyle = state.dark ? "#cbd5e1" : "#64748b";
        c.font = "600 14px 'Plus Jakarta Sans', system-ui, sans-serif";
        c.textAlign = "center";
        c.textBaseline = "middle";
        c.fillText(tr("no_data"), w * 0.5, h * 0.5);
        return;
      }

      var focusNode = state.hoveredNode || state.selectedNode;
      var neighborSet = null;
      if (focusNode) {
        neighborSet = {};
        neighborSet[focusNode.id] = true;
        (state.adjMap[focusNode.id] || []).forEach(function (nbr) { neighborSet[nbr.node.id] = true; });
      }

      if (state.styleMode === "density") {
        drawDensityLayer(c);
      } else {
        // Curved quadratic Bezier edges
        for (var i = 0; i < state.links.length; i++) {
          var e = state.links[i];
          var isHi = focusNode && (e.source.id === focusNode.id || e.target.id === focusNode.id);
          if (focusNode && !isHi) c.globalAlpha = 0.05;
          else if (isHi) c.globalAlpha = 0.80;
          else c.globalAlpha = 0.14 + Math.min(0.32, (e.weight / (state.maxEdgeW || 1)) * 0.38);

          var p1 = worldToScreen(e.source.x, e.source.y);
          var p2 = worldToScreen(e.target.x, e.target.y);
          var mx = (p1.x + p2.x) * 0.5 - (p2.y - p1.y) * 0.08;
          var my = (p1.y + p2.y) * 0.5 + (p2.x - p1.x) * 0.08;
          c.strokeStyle = isHi ? getNodeColor(focusNode) : (e.cross ? "#dfa600" : getNodeColor(e.source));
          c.lineWidth = Math.max(0.7, Math.min(5.2, (0.7 + Math.log(1 + e.weight) * 0.85) * Math.sqrt(state.camScale)));
          c.beginPath();
          c.moveTo(p1.x, p1.y);
          c.quadraticCurveTo(mx, my, p2.x, p2.y);
          c.stroke();
        }
        c.globalAlpha = 1;

        var sortedDraw = state.nodes.slice().sort(function (a, b) { return a.radius - b.radius; });
        for (var j = 0; j < sortedDraw.length; j++) {
          var n = sortedDraw[j];
          var sp = worldToScreen(n.x, n.y);
          var r = Math.max(3.5, n.radius * state.camScale);
          if (sp.x + r < -24 || sp.y + r < -24 || sp.x - r > w + 24 || sp.y - r > h + 24) continue;

          var active = !neighborSet || neighborSet[n.id];
          var isFocus = focusNode && focusNode.id === n.id;
          c.save();
          c.globalAlpha = active ? 0.94 : 0.15;
          c.fillStyle = getNodeColor(n);
          if (n.kind === "subject") {
            drawDiamond(c, sp.x, sp.y, r);
          } else {
            c.beginPath();
            c.arc(sp.x, sp.y, r, 0, Math.PI * 2);
          }
          c.fill();
          c.lineWidth = isFocus ? 3.2 : 1.4;
          c.strokeStyle = isFocus ? (state.dark ? "#ffffff" : "#0b2e59") : (state.dark ? "rgba(255,255,255,0.45)" : "rgba(255,255,255,0.92)");
          c.stroke();
          c.restore();
        }
      }

      // Collision-free label rendering
      var labelQueue = state.nodes.slice().sort(function (a, b) {
        var pa = (focusNode && a.id === focusNode.id) ? 1e7 : ((neighborSet && neighborSet[a.id]) ? 1e5 : a.weight);
        var pb = (focusNode && b.id === focusNode.id) ? 1e7 : ((neighborSet && neighborSet[b.id]) ? 1e5 : b.weight);
        return pb - pa;
      });

      var placedBoxes = [];
      c.textAlign = "center";
      c.textBaseline = "middle";

      for (var k = 0; k < labelQueue.length; k++) {
        var ln = labelQueue[k];
        var lsp = worldToScreen(ln.x, ln.y);
        if (lsp.x < -50 || lsp.y < -24 || lsp.x > w + 50 || lsp.y > h + 24) continue;

        var isMain = focusNode && ln.id === focusNode.id;
        var isNbr = neighborSet && neighborSet[ln.id];
        if (focusNode && !isMain && !isNbr) continue;

        var fontSize = Math.max(10, Math.min(16, Math.round((8.8 + ln.radius * 0.24) * Math.pow(state.camScale, 0.35))));
        c.font = (isMain || ln.radius > 17 ? "600 " : "500 ") + fontSize + "px 'Plus Jakarta Sans', system-ui, sans-serif";
        var txt = ln.label.length > 30 && !isMain ? ln.label.slice(0, 28) + "…" : ln.label;
        var tw = c.measureText(txt).width + 8;
        var th = fontSize + 4;
        var ly = lsp.y + (state.styleMode === "density" ? 0 : (ln.radius * state.camScale + fontSize * 0.72));
        var box = { x1: lsp.x - tw * 0.5, y1: ly - th * 0.5, x2: lsp.x + tw * 0.5, y2: ly + th * 0.5 };

        if (!isMain) {
          var overlaps = false;
          for (var p = 0; p < placedBoxes.length; p++) {
            var pb = placedBoxes[p];
            if (!(box.x2 < pb.x1 || box.x1 > pb.x2 || box.y2 < pb.y1 || box.y1 > pb.y2)) { overlaps = true; break; }
          }
          if (overlaps) continue;
        }
        placedBoxes.push(box);

        c.save();
        if (state.styleMode === "density") {
          c.fillStyle = "rgba(11, 46, 89, 0.80)";
          c.beginPath();
          roundRect(c, box.x1, box.y1, tw, th, 4);
          c.fill();
          c.fillStyle = "#ffffff";
          c.fillText(txt, lsp.x, ly);
        } else {
          c.lineWidth = 3.2;
          c.strokeStyle = state.dark ? "rgba(15,23,42,0.9)" : "rgba(248,250,252,0.94)";
          c.strokeText(txt, lsp.x, ly);
          c.fillStyle = state.dark ? "#f1f5f9" : "#0f172a";
          c.fillText(txt, lsp.x, ly);
        }
        c.restore();
      }
    }

    function startLoop() {
      if (state.rafId) cancelAnimationFrame(state.rafId);
      function tick() {
        if (state.view === "map") {
          if (state.physicsRunning && state.alpha > 0.01) {
            stepPhysics();
          }
          draw();
        }
        state.rafId = requestAnimationFrame(tick);
      }
      state.rafId = requestAnimationFrame(tick);
    }

    function findNodeAt(sx, sy) {
      var wp = screenToWorld(sx, sy);
      for (var i = state.nodes.length - 1; i >= 0; i--) {
        var n = state.nodes[i];
        var dx = wp.x - n.x, dy = wp.y - n.y;
        var hitR = Math.max(n.radius + 3, 12 / state.camScale);
        if (dx * dx + dy * dy <= hitR * hitR) return n;
      }
      return null;
    }

    function focusNodeById(id) {
      var target = null;
      for (var i = 0; i < state.nodes.length; i++) {
        if (state.nodes[i].id === id) { target = state.nodes[i]; break; }
      }
      if (!target) return false;
      state.selectedNode = target;
      state.camX = target.x;
      state.camY = target.y;
      state.camScale = Math.max(state.camScale, 1.15);
      renderInspector(target);
      if (state.view === "table") switchView("map");
      else draw();
      return true;
    }

    function renderInspector(node) {
      var emptyEl = document.getElementById("ts-am-insp-empty");
      var detEl = document.getElementById("ts-am-insp-detail");
      if (!emptyEl || !detEl) return;
      if (!node) {
        emptyEl.hidden = false;
        detEl.hidden = true;
        return;
      }
      emptyEl.hidden = true;
      detEl.hidden = false;

      if (node.kind === "advisor") {
        var a = node.raw;
        var yrText = node.avgYear ? (node.avgYear + (node.minYear && node.maxYear ? " (" + node.minYear + "–" + node.maxYear + ")" : "")) : "—";
        var subjChips = (a.top_subjects || []).map(function (s) {
          return '<button type="button" class="ts-am-chip-btn" data-topic="' + escHtml(s.label) + '">' + escHtml(s.label) + ' <em>(' + s.count + ')</em></button>';
        }).join(" ");

        var partners = [];
        coEdgesRaw.forEach(function (e) {
          if (e.source === a.id || e.target === a.id) {
            var oid = e.source === a.id ? e.target : e.source;
            var other = advisorById[oid];
            if (other) partners.push({ id: oid, name: other.name, w: e.weight });
          }
        });
        partners.sort(function (x, y) { return y.w - x.w; });

        var worksHtml = (a.recent_works || []).slice(0, 8).map(function (w) {
          return '<li><a href="' + escHtml(RELPATH) + '/' + w.eprintid + '/" target="_blank" rel="noopener">' + escHtml(w.title || ("#" + w.eprintid)) + '</a> <small>(' + (w.year || "-") + ')</small></li>';
        }).join("");

        detEl.innerHTML =
          '<div class="ts-am-insp-head">' +
            '<span class="ts-am-insp-dot" style="background:' + escHtml(getNodeColor(node)) + '"></span>' +
            '<div><h3>' + escHtml(a.name) + '</h3><span class="ts-am-insp-prodi">' + escHtml(fmtProdi(node.prodi)) + '</span></div>' +
          '</div>' +
          '<div class="ts-am-insp-stats">' +
            '<div><span>' + escHtml(tr("kpi_works")) + '</span><strong>' + node.weight.toLocaleString() + '</strong></div>' +
            '<div><span>' + escHtml(tr("kpi_p12")) + '</span><strong>' + (a.p1 || 0) + ' / ' + (a.p2 || 0) + '</strong></div>' +
            '<div><span>' + escHtml(tr("kpi_tls")) + '</span><strong>' + (node.linksCount || 0) + ' / ' + (node.totalLinkStrength || 0) + '</strong></div>' +
            '<div><span>' + escHtml(tr("kpi_avg_yr")) + '</span><strong>' + escHtml(yrText) + '</strong></div>' +
          '</div>' +
          '<h4>' + escHtml(tr("sec_subj")) + '</h4>' +
          '<p class="ts-am-hint-sm">' + escHtml(tr("sec_subj_hint")) + '</p>' +
          '<div class="ts-am-chips">' + (subjChips || "<span>-</span>") + '</div>' +
          '<h4>' + escHtml(tr("sec_partners")) + '</h4>' +
          '<ul class="ts-am-rel-list">' + (partners.slice(0, 6).map(function (p) {
            return '<li><button type="button" class="ts-am-rel-btn" data-nid="' + escHtml(p.id) + '"><span>' + escHtml(p.name) + '</span><strong>' + p.w + ' link</strong></button></li>';
          }).join("") || '<li class="ts-am-muted">-</li>') + '</ul>' +
          '<h4>' + escHtml(tr("sec_recent")) + '</h4>' +
          '<ul class="ts-am-works-list">' + (worksHtml || '<li class="ts-am-muted">-</li>') + '</ul>';

        Array.prototype.forEach.call(detEl.querySelectorAll(".ts-am-chip-btn"), function (b) {
          b.onclick = function () {
            state.graphMode = "expertise";
            state.minLink = 1;
            state.searchQuery = b.getAttribute("data-topic") || "";
            renderShell();
          };
        });
        Array.prototype.forEach.call(detEl.querySelectorAll(".ts-am-rel-btn"), function (b) {
          b.onclick = function () { focusNodeById(b.getAttribute("data-nid")); };
        });
      } else {
        // Subject node detail (expertise mode)
        var nbrs = (state.adjMap[node.id] || []).slice(0, 15);
        var syr = node.avgYear ? (node.avgYear + (node.minYear && node.maxYear ? " (" + node.minYear + "–" + node.maxYear + ")" : "")) : "—";
        detEl.innerHTML =
          '<div class="ts-am-insp-head">' +
            '<span class="ts-am-insp-dot ts-am-insp-diamond" style="background:' + escHtml(getNodeColor(node)) + '"></span>' +
            '<div><h3>' + escHtml(node.label) + '</h3><span class="ts-am-insp-prodi">' + escHtml(tr("kind_subject")) + '</span></div>' +
          '</div>' +
          '<div class="ts-am-insp-stats">' +
            '<div><span>' + escHtml(tr("kpi_works")) + '</span><strong>' + node.weight.toLocaleString() + '</strong></div>' +
            '<div><span>' + escHtml(tr("kpi_tls")) + '</span><strong>' + (node.linksCount || 0) + ' / ' + (node.totalLinkStrength || 0) + '</strong></div>' +
            '<div style="grid-column:1 / -1"><span>' + escHtml(tr("kpi_avg_yr")) + '</span><strong>' + escHtml(syr) + '</strong></div>' +
          '</div>' +
          '<h4>' + escHtml(tr("sec_top_adv")) + '</h4>' +
          '<ul class="ts-am-rel-list">' + (nbrs.map(function (nb) {
            return '<li><button type="button" class="ts-am-rel-btn" data-nid="' + escHtml(nb.node.id) + '"><span>' + escHtml(nb.node.label) + '</span><strong>' + nb.weight + '</strong></button></li>';
          }).join("") || '<li class="ts-am-muted">-</li>') + '</ul>';
        Array.prototype.forEach.call(detEl.querySelectorAll(".ts-am-rel-btn"), function (b) {
          b.onclick = function () { focusNodeById(b.getAttribute("data-nid")); };
        });
      }
    }

    function switchView(v) {
      state.view = v;
      var ws = document.getElementById("ts-am-workspace");
      var tv = document.getElementById("ts-am-table-view");
      Array.prototype.forEach.call(root.querySelectorAll(".ts-am-view-btn"), function (b) {
        b.classList.toggle("is-active", b.getAttribute("data-view") === v);
      });
      if (v === "table") {
        if (ws) ws.hidden = true;
        if (tv) tv.hidden = false;
        renderTableView();
      } else {
        if (tv) tv.hidden = true;
        if (ws) ws.hidden = false;
        resizeCanvas();
        draw();
      }
    }

    function renderTableView() {
      var tv = document.getElementById("ts-am-table-view");
      if (!tv) return;
      var q = (state.searchQuery || "").toLowerCase().trim();
      var pf = state.prodi;
      var yf = state.yearFrom;
      var yt = state.yearTo;

      // In Directory view, search across ALL advisors (180) by name, prodi, or top_subjects!
      var nodeIdx = {};
      state.nodes.forEach(function (n) { nodeIdx[n.id] = n; });

      var rows = [];
      advisorsRaw.forEach(function (a) {
        if (pf !== "all" && a.prodi !== pf) return;
        var ys = computeYearStats(a.years, yf, yt);
        if (ys.count <= 0) return;
        var subjStr = (a.top_subjects || []).map(function (s) { return s.label; }).join(", ");
        if (q) {
          var hay = ((a.name || "") + " " + (a.prodi || "") + " " + subjStr).toLowerCase();
          if (hay.indexOf(q) === -1) return;
        }
        var activeNode = nodeIdx[a.id];
        rows.push({
          id: a.id,
          label: a.name,
          kind: "advisor",
          prodi: a.prodi || tr("unspec"),
          weight: ys.count,
          linksCount: activeNode ? activeNode.linksCount : 0,
          totalLinkStrength: activeNode ? activeNode.totalLinkStrength : 0,
          avgYear: ys.avgYear || 0,
          topSubjects: a.top_subjects || [],
          onMap: !!activeNode
        });
      });

      var sk = state.sortKey, mul = state.sortDir === "asc" ? 1 : -1;
      rows.sort(function (a, b) {
        if (sk === "label" || sk === "prodi") return String(a[sk]).localeCompare(String(b[sk])) * mul;
        return ((Number(a[sk]) || 0) - (Number(b[sk]) || 0)) * mul;
      });
      function ind(k) { return state.sortKey === k ? (state.sortDir === "asc" ? " ▲" : " ▼") : ""; }

      var html =
        '<div class="ts-am-tbl-bar">' + tr("tbl_summary")(rows.length, formatYearSuffix()) + '</div>' +
        '<div class="ts-am-tbl-wrap"><table class="ts-ap-table">' +
          '<thead><tr>' +
            '<th>#</th>' +
            '<th><button type="button" class="ts-am-th-sort" data-sort="label">' + escHtml(tr("th_name")) + ind("label") + '</button></th>' +
            '<th><button type="button" class="ts-am-th-sort" data-sort="prodi">' + escHtml(tr("th_prodi")) + ind("prodi") + '</button></th>' +
            '<th><button type="button" class="ts-am-th-sort" data-sort="weight">' + escHtml(tr("th_works")) + ind("weight") + '</button></th>' +
            '<th><button type="button" class="ts-am-th-sort" data-sort="linksCount">' + escHtml(tr("th_links")) + ind("linksCount") + '</button></th>' +
            '<th><button type="button" class="ts-am-th-sort" data-sort="totalLinkStrength">' + escHtml(tr("th_tls")) + ind("totalLinkStrength") + '</button></th>' +
            '<th><button type="button" class="ts-am-th-sort" data-sort="avgYear">' + escHtml(tr("th_year")) + ind("avgYear") + '</button></th>' +
            '<th>' + escHtml(tr("th_expertise")) + '</th>' +
            '<th>' + escHtml(tr("th_act")) + '</th>' +
          '</tr></thead><tbody>';

      rows.forEach(function (r, idx) {
        var chips = r.topSubjects.slice(0, 4).map(function (s) {
          return '<span class="ts-ap-chip">' + escHtml(s.label) + ' <em>(' + s.count + ')</em></span>';
        }).join(" ");
        html += '<tr>' +
          '<td>' + (idx + 1) + '</td>' +
          '<td><strong>' + escHtml(r.label) + '</strong></td>' +
          '<td>' + escHtml(fmtProdi(r.prodi)) + '</td>' +
          '<td><strong>' + r.weight + '</strong></td>' +
          '<td>' + r.linksCount + '</td>' +
          '<td>' + r.totalLinkStrength + '</td>' +
          '<td>' + (r.avgYear ? r.avgYear.toFixed(1) : "—") + '</td>' +
          '<td>' + (chips || "-") + '</td>' +
          '<td><button type="button" class="ts-ap-btn ts-ap-btn-sm ts-ap-btn-primary ts-am-focus-btn" data-id="' + escHtml(r.id) + '">' + escHtml(tr("btn_focus")) + '</button></td>' +
        '</tr>';
      });
      html += '</tbody></table></div>';
      tv.innerHTML = html;

      Array.prototype.forEach.call(tv.querySelectorAll(".ts-am-th-sort"), function (b) {
        b.onclick = function () {
          var k = b.getAttribute("data-sort");
          if (state.sortKey === k) state.sortDir = state.sortDir === "asc" ? "desc" : "asc";
          else { state.sortKey = k; state.sortDir = (k === "label" || k === "prodi") ? "asc" : "desc"; }
          renderTableView();
        };
      });
      Array.prototype.forEach.call(tv.querySelectorAll(".ts-am-focus-btn"), function (b) {
        b.onclick = function () {
          var id = b.getAttribute("data-id");
          if (!focusNodeById(id)) {
            state.searchQuery = (advisorById[id] && advisorById[id].name) || "";
            state.minLink = 1;
            state.view = "map";
            renderShell();
            setTimeout(function () { focusNodeById(id); }, 120);
          }
        };
      });
    }

    function runExport(fmt) {
      var menu = document.getElementById("ts-am-export-menu");
      if (menu) menu.hidden = true;
      var suffix = state.graphMode + (formatYearSuffix() ? "_" + formatYearSuffix().replace(/[^0-9]/g, "-") : "");

      if (fmt === "png") {
        if (!state.nodes.length || state.view !== "map") switchView("map");
        var W = 1840, H = 1200;
        var off = document.createElement("canvas");
        off.width = W; off.height = H;
        var octx = off.getContext("2d");
        octx.fillStyle = state.dark ? "#0f172a" : "#ffffff";
        octx.fillRect(0, 0, W, H);
        // Header strip
        octx.fillStyle = "#0b2e59";
        octx.fillRect(0, 0, W, 92);
        octx.fillStyle = "#f5b800";
        octx.fillRect(0, 88, W, 4);
        octx.fillStyle = "#ffffff";
        octx.font = "bold 30px 'Plus Jakarta Sans', system-ui, sans-serif";
        octx.fillText(tr("badge") + " — " + (state.graphMode === "collab" ? tr("gmode_collab") : tr("gmode_exp")), 36, 42);
        octx.fillStyle = "#dbeafe";
        octx.font = "500 17px 'Plus Jakarta Sans', system-ui, sans-serif";
        octx.fillText(tr("pdp_pill") + "  |  " + state.nodes.length + " nodes • " + state.links.length + " links" + (formatYearSuffix() ? " • " + formatYearSuffix() : ""), 36, 72);
        if (canvas && canvas.width > 0 && canvas.height > 0) {
          var availW = W - 48, availH = H - 160;
          var scale = Math.min(availW / canvas.width, availH / canvas.height);
          var dw = canvas.width * scale, dh = canvas.height * scale;
          octx.drawImage(canvas, (W - dw) * 0.5, 106 + (availH - dh) * 0.5, dw, dh);
        }
        octx.fillStyle = state.dark ? "#cbd5e1" : "#475569";
        octx.font = "500 15px 'Plus Jakarta Sans', system-ui, sans-serif";
        octx.fillText("Generated by Teliksandi Advisor & Prodi (PII-Free Public Export — No NIDN/NIP)", 36, H - 18);
        var link = document.createElement("a");
        link.download = "teliksandi_advisor_map_" + suffix + ".png";
        link.href = off.toDataURL("image/png");
        link.click();
        return;
      }

      if (fmt === "csv") {
        var csv = ["id,label,kind,prodi_no_pii,works,links,total_link_strength,avg_year,cluster,top_subjects"];
        state.nodes.forEach(function (n) {
          var subjs = n.kind === "advisor" ? (n.raw.top_subjects || []).slice(0, 5).map(function (s) { return s.label + " (" + s.count + ")"; }).join("; ") : "";
          csv.push([n.id, escCsv(n.label), n.kind, escCsv(fmtProdi(n.prodi)), n.weight, n.linksCount, n.totalLinkStrength, n.avgYear || "", n.cluster + 1, escCsv(subjs)].join(","));
        });
        triggerDownload("teliksandi_advisor_map_" + suffix + ".csv", "\uFEFF" + csv.join("\n"), "text/csv;charset=utf-8");
        return;
      }

      if (fmt === "vosjson") {
        var out = {
          network: {
            items: state.nodes.map(function (n, idx) {
              return {
                id: idx + 1,
                label: n.label,
                x: Math.round(n.x * 100) / 10000,
                y: Math.round(n.y * 100) / 10000,
                cluster: (n.cluster || 0) + 1,
                weights: { Works: n.weight, Links: n.linksCount, "Total link strength": n.totalLinkStrength },
                scores: { "Avg. pub. year": n.avgYear || 0 }
              };
            }),
            links: (function () {
              var idMap = {};
              state.nodes.forEach(function (n, i) { idMap[n.id] = i + 1; });
              return state.links.map(function (e) {
                return { source_id: idMap[e.source.id], target_id: idMap[e.target.id], strength: e.weight };
              });
            })()
          }
        };
        triggerDownload("teliksandi_advisor_vosviewer_" + suffix + ".json", JSON.stringify(out, null, 2), "application/json;charset=utf-8");
        return;
      }

      if (fmt === "vosmap") {
        var lines = ["id\tlabel\tx\ty\tcluster\tweight<Links>\tweight<Total link strength>\tweight<Works>\tscore<Avg. pub. year>"];
        state.nodes.forEach(function (n, i) {
          lines.push([i + 1, escTsv(n.label), (n.x / 100).toFixed(4), (n.y / 100).toFixed(4), (n.cluster || 0) + 1, n.linksCount, n.totalLinkStrength, n.weight, n.avgYear || ""].join("\t"));
        });
        triggerDownload("teliksandi_advisor_map_" + suffix + ".txt", lines.join("\n"), "text/tab-separated-values;charset=utf-8");
        return;
      }

      if (fmt === "vosnet") {
        var nm = {};
        state.nodes.forEach(function (n, i) { nm[n.id] = i + 1; });
        var nlines = state.links.map(function (e) { return [nm[e.source.id], nm[e.target.id], e.weight].join("\t"); });
        triggerDownload("teliksandi_advisor_network_" + suffix + ".txt", nlines.join("\n"), "text/tab-separated-values;charset=utf-8");
        return;
      }

      if (fmt === "gexf") {
        var g = [
          '<?xml version="1.0" encoding="UTF-8"?>',
          '<gexf xmlns="http://www.gexf.net/1.2draft" version="1.2">',
          '  <meta><creator>Teliksandi Advisor &amp; Prodi (UU PDP Public Export)</creator></meta>',
          '  <graph mode="static" defaultedgetype="undirected">',
          '    <attributes class="node">',
          '      <attribute id="0" title="kind" type="string"/>',
          '      <attribute id="1" title="prodi" type="string"/>',
          '      <attribute id="2" title="works" type="integer"/>',
          '      <attribute id="3" title="cluster" type="integer"/>',
          '      <attribute id="4" title="avg_year" type="float"/>',
          '    </attributes>',
          '    <nodes>'
        ];
        state.nodes.forEach(function (n) {
          g.push('      <node id="' + escXml(n.id) + '" label="' + escXml(n.label) + '"><attvalues>' +
            '<attvalue for="0" value="' + escXml(n.kind) + '"/>' +
            '<attvalue for="1" value="' + escXml(fmtProdi(n.prodi)) + '"/>' +
            '<attvalue for="2" value="' + n.weight + '"/>' +
            '<attvalue for="3" value="' + ((n.cluster || 0) + 1) + '"/>' +
            '<attvalue for="4" value="' + (n.avgYear || 0) + '"/>' +
          '</attvalues></node>');
        });
        g.push('    </nodes><edges>');
        state.links.forEach(function (e, idx) {
          g.push('      <edge id="' + idx + '" source="' + escXml(e.source.id) + '" target="' + escXml(e.target.id) + '" weight="' + e.weight + '"/>');
        });
        g.push('    </edges></graph></gexf>');
        triggerDownload("teliksandi_advisor_map_" + suffix + ".gexf", g.join("\n"), "application/xml;charset=utf-8");
      }
    }

    function bindShellEvents() {
      document.getElementById("ts-am-lang").onclick = function () {
        state.lang = state.lang === "id" ? "en" : "id";
        localStorage.setItem("ts_am_lang", state.lang);
        renderShell();
      };
      Array.prototype.forEach.call(root.querySelectorAll(".ts-am-view-btn"), function (b) {
        b.onclick = function () { switchView(b.getAttribute("data-view")); };
      });
      Array.prototype.forEach.call(root.querySelectorAll(".ts-am-gmode-btn"), function (b) {
        b.onclick = function () {
          var gm = b.getAttribute("data-gmode");
          if (gm === state.graphMode) return;
          state.graphMode = gm;
          state.selectedNode = null;
          state.minLink = gm === "expertise" ? 1 : 2;
          renderShell();
        };
      });
      Array.prototype.forEach.call(root.querySelectorAll(".ts-am-style-btn"), function (b) {
        b.onclick = function () {
          state.styleMode = b.getAttribute("data-style");
          Array.prototype.forEach.call(root.querySelectorAll(".ts-am-style-btn"), function (x) {
            x.classList.toggle("is-active", x.getAttribute("data-style") === state.styleMode);
          });
          document.getElementById("ts-am-color-wrap").style.display = state.styleMode === "network" ? "" : "none";
          state.densityDirty = true;
          updateLegend();
          draw();
        };
      });
      document.getElementById("ts-am-color-wrap").style.display = state.styleMode === "network" ? "" : "none";
      document.getElementById("ts-am-color").onchange = function () { state.colorBy = this.value; updateLegend(); draw(); };
      document.getElementById("ts-am-prodi").onchange = function () {
        state.prodi = this.value;
        if (state.prodi !== "all" && state.minLink > 1) { state.minLink = 1; document.getElementById("ts-am-minlink").value = "1"; document.getElementById("ts-am-minlink-val").textContent = "1"; }
        rebuildSubgraph(true);
      };
      document.getElementById("ts-am-yfrom").onchange = function () { state.yearFrom = this.value ? parseInt(this.value, 10) : null; rebuildSubgraph(false); };
      document.getElementById("ts-am-yto").onchange = function () { state.yearTo = this.value ? parseInt(this.value, 10) : null; rebuildSubgraph(false); };
      document.getElementById("ts-am-top").oninput = function () {
        state.topN = parseInt(this.value, 10);
        document.getElementById("ts-am-top-val").textContent = String(state.topN);
        rebuildSubgraph(false);
      };
      document.getElementById("ts-am-minlink").oninput = function () {
        state.minLink = parseInt(this.value, 10);
        document.getElementById("ts-am-minlink-val").textContent = String(state.minLink);
        rebuildSubgraph(false);
      };
      var searchTimer = null;
      document.getElementById("ts-am-search").addEventListener("input", function () {
        var val = this.value;
        clearTimeout(searchTimer);
        searchTimer = setTimeout(function () {
          state.searchQuery = val;
          rebuildSubgraph(false);
        }, 180);
      });
      document.getElementById("ts-am-btn-physics").onclick = function () {
        state.physicsRunning = !state.physicsRunning;
        if (state.physicsRunning && state.alpha < 0.05) state.alpha = 0.35;
        this.textContent = state.physicsRunning ? tr("btn_pause") : tr("btn_play");
        updateStatus();
      };
      document.getElementById("ts-am-btn-reset").onclick = function () { fitView(false); };
      document.getElementById("ts-am-btn-dark").onclick = function () {
        state.dark = !state.dark;
        var cw = document.getElementById("ts-am-canvas-wrap");
        if (cw) cw.classList.toggle("is-dark", state.dark);
        this.textContent = state.dark ? tr("btn_light") : tr("btn_dark");
        draw();
      };
      document.getElementById("ts-am-btn-full").onclick = function () {
        var sh = document.getElementById("ts-am-shell");
        if (!document.fullscreenElement) {
          if (sh && sh.requestFullscreen) sh.requestFullscreen();
          this.textContent = tr("btn_exit_full");
        } else if (document.exitFullscreen) {
          document.exitFullscreen();
          this.textContent = tr("btn_full");
        }
        setTimeout(function () { resizeCanvas(); fitView(false); }, 180);
      };

      var expBtn = document.getElementById("ts-am-btn-export");
      var expMenu = document.getElementById("ts-am-export-menu");
      expBtn.onclick = function (e) {
        e.stopPropagation();
        expMenu.hidden = !expMenu.hidden;
        expBtn.setAttribute("aria-expanded", expMenu.hidden ? "false" : "true");
      };
      Array.prototype.forEach.call(expMenu.querySelectorAll(".ts-am-export-item"), function (it) {
        it.onclick = function () { runExport(it.getAttribute("data-export")); };
      });

      // Canvas element listeners (re-bound per renderShell on fresh <canvas>)
      canvas = document.getElementById("ts-am-canvas");
      wrap = document.getElementById("ts-am-canvas-wrap");
      tooltip = document.getElementById("ts-am-tooltip");
      if (canvas) {
        canvas.addEventListener("wheel", function (e) {
          e.preventDefault();
          var rect = canvas.getBoundingClientRect();
          var sx = e.clientX - rect.left, sy = e.clientY - rect.top;
          var before = screenToWorld(sx, sy);
          state.camScale = Math.max(0.25, Math.min(3.8, state.camScale * (e.deltaY < 0 ? 1.12 : 0.89)));
          var after = screenToWorld(sx, sy);
          state.camX += before.x - after.x;
          state.camY += before.y - after.y;
          state.densityDirty = true;
          draw();
        }, { passive: false });

        canvas.addEventListener("mousedown", function (e) {
          var rect = canvas.getBoundingClientRect();
          var sx = e.clientX - rect.left, sy = e.clientY - rect.top;
          var hit = findNodeAt(sx, sy);
          state.movedDuringDrag = false;
          state.panStartX = e.clientX; state.panStartY = e.clientY;
          if (hit) {
            state.draggingNode = hit;
            if (state.alpha < 0.08) state.alpha = 0.25;
          } else {
            state.panning = true;
            state.camStartX = state.camX;
            state.camStartY = state.camY;
          }
        });
      }
    }

    // Bind global listeners ONCE to avoid leaks across renderShell() calls
    document.addEventListener("click", function (e) {
      var expMenu = document.getElementById("ts-am-export-menu");
      var expBtn = document.getElementById("ts-am-btn-export");
      if (expMenu && !expMenu.hidden && !expMenu.contains(e.target) && e.target !== expBtn) {
        expMenu.hidden = true;
        if (expBtn) expBtn.setAttribute("aria-expanded", "false");
      }
    });

    window.addEventListener("mousemove", function (e) {
      if (!canvas || state.view !== "map") return;
      var rect = canvas.getBoundingClientRect();
      var sx = e.clientX - rect.left, sy = e.clientY - rect.top;
      if (state.draggingNode) {
        if (Math.abs(e.clientX - state.panStartX) > 3 || Math.abs(e.clientY - state.panStartY) > 3) state.movedDuringDrag = true;
        var wp = screenToWorld(sx, sy);
        state.draggingNode.x = wp.x; state.draggingNode.y = wp.y;
        state.densityDirty = true;
        draw();
        return;
      }
      if (state.panning) {
        var dx = e.clientX - state.panStartX, dy = e.clientY - state.panStartY;
        if (Math.abs(dx) > 3 || Math.abs(dy) > 3) state.movedDuringDrag = true;
        state.camX = state.camStartX - dx / state.camScale;
        state.camY = state.camStartY - dy / state.camScale;
        state.densityDirty = true;
        draw();
        return;
      }
      if (sx >= 0 && sy >= 0 && sx <= rect.width && sy <= rect.height) {
        var hNode = findNodeAt(sx, sy);
        if (hNode !== state.hoveredNode) {
          state.hoveredNode = hNode;
          canvas.style.cursor = hNode ? "pointer" : "grab";
          draw();
        }
        if (hNode && tooltip) {
          var extra = hNode.kind === "advisor"
            ? ('<div>' + escHtml(fmtProdi(hNode.prodi)) + '</div>' +
               '<div>' + hNode.weight + ' works • ' + hNode.linksCount + ' links • TLS ' + hNode.totalLinkStrength + '</div>' +
               (hNode.avgYear ? '<div>Avg year: ' + hNode.avgYear + '</div>' : '') +
               (((hNode.raw.top_subjects || []).length) ? '<div class="ts-am-tt-subj">' + escHtml(hNode.raw.top_subjects.slice(0, 3).map(function (s) { return s.label; }).join(" · ")) + '</div>' : ''))
            : ('<div>' + escHtml(tr("kind_subject")) + ' • ' + hNode.weight + ' works • ' + hNode.linksCount + ' advisors</div>');
          tooltip.innerHTML = '<strong>' + escHtml(hNode.label) + '</strong>' + extra;
          tooltip.hidden = false;
          tooltip.style.left = Math.min(rect.width - 255, Math.max(8, sx + 14)) + "px";
          tooltip.style.top = Math.min(rect.height - 110, Math.max(8, sy + 14)) + "px";
        } else if (tooltip) {
          tooltip.hidden = true;
        }
      }
    });

    window.addEventListener("mouseup", function (e) {
      if (state.draggingNode || state.panning) {
        if (!state.movedDuringDrag && canvas) {
          var rect = canvas.getBoundingClientRect();
          var hit = findNodeAt(e.clientX - rect.left, e.clientY - rect.top);
          state.selectedNode = hit || null;
          renderInspector(state.selectedNode);
          draw();
        }
        state.draggingNode = null;
        state.panning = false;
      }
    });

    window.addEventListener("resize", function () {
      if (state.view === "map") { resizeCanvas(); draw(); }
    });

    renderShell();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
