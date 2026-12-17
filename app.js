/* منصة تقييم الابتكارات — تعمل كلها داخل المتصفح، دون خادم أو قاعدة بيانات أو تخزين */
(function () {
  "use strict";

  var CFG = window.CONFIG || {};
  var INV = (window.INNOVATIONS || []).filter(function (x) { return x && x.id && x.title; });

  /* ---------- بنود التقييم ---------- */
  var G = { t: "المحور التقني", p: "محور قوة الحماية", m: "محور السوق والتسويق", n: "محور الأولوية الوطنية" };
  var C = [
    ["c1", "التفرّد والتميّز التقني", "إلى أي حد يتفوق الابتكار على الحلول القائمة؟", "t"],
    ["c2", "عدم التشابه مع الحلول والبراءات السابقة", "مدى اختلافه عن المنتجات والبراءات المنشورة", "t"],
    ["c3", "جاهزية التقنية للسوق", "1 فكرة على الورق · 3 نموذج أولي مجرَّب · 5 جاهز للتصنيع", "t"],
    ["c4", "سهولة التصنيع والتطبيق وتكلفته", "هل يمكن إنتاجه بمكونات متاحة وتكلفة معقولة؟", "t"],
    ["c5", "قوة عناصر الحماية واتساعها", "هل يصعب على المنافس الالتفاف على البراءة بتعديل بسيط؟", "p"],
    ["c6", "سهولة اكتشاف التعدي وإثباته", "هل يمكن معرفة أن منتجاً في السوق يستخدم البراءة؟", "p"],
    ["c7", "حرية الاستخدام", "هل يمكن تسويقه دون التعدي على براءات الآخرين؟", "p"],
    ["c8", "الجدوى التجارية", "هل يوجد مشترٍ أو مستفيد مستعد للدفع مقابله؟", "m"],
    ["c9", "حجم السوق ونموه", "حجم السوق المستهدف محلياً وعالمياً واتجاه نموه", "m"],
    ["c10", "الموقع أمام المنافسين والبدائل", "هل يملك ميزة واضحة على البدائل المتاحة؟", "m"],
    ["c11", "وضوح مسار التسويق", "ترخيص لشركة قائمة أو شركة ناشئة: هل الطريق واضح وفيه شركاء محتملون؟", "m"],
    ["c12", "وجود حاجة وطنية", "هل يعالج مشكلة أو حاجة قائمة في المملكة؟", "n"],
    ["c13", "المواءمة مع الأولويات الوطنية", "اتساقه مع رؤية 2030 وأولويات البحث والتطوير والابتكار", "n"]
  ];
  var RT = { 1: "المسار الأول: تتحمّل الجامعة الرسوم", 2: "المسار الثاني: يتحمّل المبتكر الرسوم", 0: "لا أوصي بقبول التنازل" };
  var RS = { 1: "الأول", 2: "الثاني", 0: "لا يُقبل" };
  var MAX = 5, TOTAL = C.length * MAX;

  /* ---------- أدوات ---------- */
  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function ar(n) { return Number(n).toLocaleString("ar-SA"); }
  function fmt(n) { return (Math.round(n * 10) / 10).toLocaleString("ar-SA"); }
  function full(s) { return !!s && C.every(function (c) { return s[c[0]] >= 1 && s[c[0]] <= MAX; }); }
  function sum(s) { return C.reduce(function (a, c) { return a + ((s && s[c[0]]) || 0); }, 0); }
  var toastT;
  function toast(t) { var e = $("toast"); e.textContent = t; e.classList.add("on"); clearTimeout(toastT); toastT = setTimeout(function () { e.classList.remove("on"); }, 2800); }

  /* ---------- الإعدادات ---------- */
  if (CFG.COMMITTEE) $("committee").textContent = CFG.COMMITTEE;
  var SHEET_URL = String(CFG.SHEET_URL || "");
  var FU = String(CFG.FORMS_URL || "");
  if (/^https:\/\//.test(FU) && !/ضع-رابط|XXXX/.test(FU)) {
    $("forms").href = FU;
    $("forms").textContent = CFG.FORMS_LABEL || "فتح النموذج";
    $("formscard").hidden = false;
  }
  if (INV.some(function (x) { return x.sample; })) $("samplenote").hidden = false;

  /* ---------- التنقل بين الصفحتين ---------- */
  function route() {
    var adm = location.hash === "#lajna";
    $("v-eval").hidden = adm;
    $("v-results").hidden = !adm;
    $("tolink").hidden = !adm;
  }
  window.addEventListener("hashchange", route);
  route();

  /* ---------- صفحة الغلاف (لصفحة التقييم فقط) ---------- */
  if (location.hash !== "#lajna") $("cover").hidden = false;
  $("start").addEventListener("click", function () { $("cover").hidden = true; window.scrollTo(0, 0); });

  /* ---------- صفحة العضو ---------- */
  var sent = {}, draft = {}, openId = null;
  function cur(id) { return draft[id] || sent[id] || {}; }

  function cardHTML(it) {
    var link = /^https:\/\//.test(it.link || "") ? '<p><a href="' + esc(it.link) + '" target="_blank" rel="noopener" style="color:var(--blue);font-weight:700">فتح ملف الابتكار</a></p>' : "";
    if (/^[\w.-]+\.pdf$/i.test(it.pdf || "")) {
      var p = "files/" + encodeURIComponent(it.pdf);
      link += '<div class="docs"><a class="btn" href="' + p + '" target="_blank" rel="noopener">عرض وثيقة البراءة كاملة</a><a class="btn" href="' + p + '" download>تحميل الوثيقة (PDF)</a></div>';
    }
    var meta = [it.inventor ? "المخترع: " + esc(it.inventor) : "", it.no ? esc(it.no) : ""].filter(Boolean).join(" · ");
    var crit = C.map(function (c, i) {
      var head = (i === 0 || C[i - 1][3] !== c[3]) ? '<h3 class="grp">' + G[c[3]] + "</h3>" : "";
      var pills = "";
      for (var v = 1; v <= MAX; v++) pills += '<button type="button" data-v="' + v + '" aria-label="' + c[1] + " " + v + '">' + v + "</button>";
      return head + '<div class="crit"><b>' + c[1] + "</b><small>" + c[2] + '</small><div class="pills" data-c="' + c[0] + '">' + pills + "</div></div>";
    }).join("");
    var routes = [1, 2, 0].map(function (v) { return '<button type="button" data-v="' + v + '">' + RT[v] + "</button>"; }).join("");
    return '<button class="hd" type="button" aria-expanded="false"><div style="flex:1;min-width:0"><h2>' + esc(it.title) + "</h2>" +
      (meta ? '<div class="meta">' + meta + "</div>" : "") +
      '</div><span class="side"><span class="badge"></span><span class="chev" aria-hidden="true">‹</span></span></button>' +
      '<div class="bd">' + (it.desc ? '<p class="desc">' + esc(it.desc) + "</p>" : "") + link + crit +
      '<h3 class="grp">المسار المقترح للحماية</h3><div class="crit" style="border:0;padding-top:0"><small>اختر المسار الذي توصي أن يُعامل به الابتكار وفق دليل حوكمة مسارات حماية الملكية الفكرية. هذا البند منفصل عن المجموع.</small>' +
      '<div class="pills routes" data-c="route">' + routes + "</div>" +
      '<p class="gov">للاطلاع على دليل حوكمة مسارات حماية الملكية الفكرية: <a href="files/ip-protection-paths-governance.pdf?v=2" target="_blank" rel="noopener">عرض الدليل</a> · <a href="files/ip-protection-paths-governance.pdf?v=2" download>تحميل (PDF)</a></p></div>' +
      '<div class="crit"><b>ملاحظات (اختياري)</b><textarea class="nt"></textarea></div>' +
      '<div class="foot"><div class="tot"></div><div><span class="st"></span> <button class="pri sv" type="button">موافق وإرسال</button></div></div></div>';
  }

  function paint(id) {
    var el = document.querySelector('.card[data-id="' + CSS.escape(id) + '"]'); if (!el) return;
    var s = cur(id), done = full(sent[id]), dirty = !!draft[id];
    el.classList.toggle("open", openId === id);
    el.querySelector(".hd").setAttribute("aria-expanded", String(openId === id));
    el.querySelectorAll(".pills").forEach(function (p) {
      p.querySelectorAll("button").forEach(function (b) { b.classList.toggle("on", Number(b.dataset.v) === s[p.dataset.c]); });
    });
    el.querySelector(".tot").innerHTML = "المجموع " + ar(sum(s)) + " <span>من " + ar(TOTAL) + "</span>";
    var bd = el.querySelector(".badge");
    bd.className = "badge" + (done ? " ok" : "");
    bd.textContent = done ? "أُرسل ✓ " + sum(sent[id]) + "/" + TOTAL : "لم يُقيَّم";
    el.querySelector(".sv").textContent = done ? "تحديث التقييم وإرساله" : "موافق وإرسال";
    el.querySelector(".st").textContent = dirty && done ? "عدّلت التقييم ولم ترسله بعد" : "";
  }

  function renderEval() {
    var box = $("evlist");
    if (!INV.length) { box.innerHTML = '<p class="muted">لا توجد ابتكارات للتقييم حالياً.</p>'; return; }
    box.innerHTML = "";
    INV.forEach(function (it) {
      var el = document.createElement("div");
      el.className = "card"; el.dataset.id = it.id; el.innerHTML = cardHTML(it);
      box.appendChild(el); paint(it.id);
    });
  }

  function sendEval(card, it, s, nm, em) {
    var btn = card.querySelector(".sv"), st = card.querySelector(".st");
    if (!/^https:\/\//.test(SHEET_URL)) { st.textContent = "رابط الإرسال غير مضبوط في config.js"; return; }
    btn.disabled = true; btn.textContent = "جارٍ الإرسال…";
    var body = JSON.stringify({ n: nm, e: em, i: it.id, ti: it.title, s: s, tot: sum(s), r: RT[s.route], t: Date.now() });
    function done() {
      sent[it.id] = s; delete draft[it.id]; openId = null;
      btn.disabled = false; paint(it.id);
      var left = INV.filter(function (x) { return !full(sent[x.id]); }).length;
      toast(left ? "تم إرسال تقييمك ✓ اختر البراءة التالية" : "تم إرسال تقييمك ✓ أكملت تقييم جميع البراءات، شكراً لك");
      $("evlist").scrollIntoView({ block: "start", behavior: "smooth" });
    }
    function fail() {
      btn.disabled = false; paint(it.id); st.textContent = "تعذّر الإرسال، تحقق من الاتصال وحاول مرة أخرى";
    }
    var queued = false;
    try { queued = !!(navigator.sendBeacon && navigator.sendBeacon(SHEET_URL, new Blob([body], { type: "text/plain;charset=utf-8" }))); } catch (e) {}
    if (queued) { done(); return; }
    var finished = false, timer = setTimeout(function () { if (!finished) { finished = true; done(); } }, 8000);
    fetch(SHEET_URL, { method: "POST", mode: "no-cors", keepalive: true, headers: { "Content-Type": "text/plain;charset=utf-8" }, body: body })
      .then(function () { if (!finished) { finished = true; clearTimeout(timer); done(); } },
            function () { if (!finished) { finished = true; clearTimeout(timer); fail(); } });
  }

  $("evlist").addEventListener("click", function (e) {
    var card = e.target.closest(".card"); if (!card) return;
    var id = card.dataset.id, it = INV.find(function (x) { return x.id === id; });
    if (e.target.closest(".hd")) {
      var prev = openId; openId = openId === id ? null : id;
      if (prev) paint(prev); paint(id);
      if (openId) card.scrollIntoView({ block: "start", behavior: "smooth" });
      return;
    }
    var pb = e.target.closest(".pills button");
    if (pb) { var s0 = Object.assign({}, cur(id)); s0[pb.parentElement.dataset.c] = Number(pb.dataset.v); draft[id] = s0; paint(id); return; }
    if (e.target.closest(".sv")) {
      var s = Object.assign({}, cur(id)); s.note = card.querySelector(".nt").value.trim();
      var st = card.querySelector(".st");
      if (!full(s)) { st.textContent = "اختر درجة لكل البنود"; return; }
      if (!(s.route >= 0)) { st.textContent = "اختر المسار المقترح"; return; }
      var nm = $("ev-name").value.trim(), em = $("ev-email").value.trim();
      if (!nm || !/^\S+@\S+\.\S+$/.test(em)) { toast("اكتب اسمك وبريدك الإلكتروني في الأعلى أولاً"); $("ev-name").focus(); return; }
      sendEval(card, it, s, nm, em);
    }
  });
  $("evlist").addEventListener("input", function (e) {
    if (!e.target.classList.contains("nt")) return;
    var id = e.target.closest(".card").dataset.id, s = Object.assign({}, cur(id)); s.note = e.target.value; draft[id] = s; paint(id);
  });

  renderEval();

  /* ---------- صفحة النتائج ---------- */
  var rows = [], raters = [];
  function ingest(objs) {
    var by = {}, ok = 0;
    objs.forEach(function (d) {
      try {
        if (!d || !d.i || !d.e || !full(d.s)) throw 0;
        var key = String(d.e).toLowerCase();
        var r = by[key] || (by[key] = { name: String(d.n || ""), email: String(d.e), scores: {}, titles: {} });
        var old = r.scores[d.i];
        if (!old || (d.t || 0) >= (old.t || 0)) {
          var sc = { note: String(d.s.note || ""), route: [0, 1, 2].indexOf(d.s.route) > -1 ? d.s.route : null, t: Number(d.t) || 0 };
          C.forEach(function (cc) { sc[cc[0]] = Number(d.s[cc[0]]); });
          r.scores[d.i] = sc; r.titles[d.i] = String(d.ti || "");
          if (d.n) r.name = String(d.n);
        }
        ok++;
      } catch (err) {}
    });
    raters = Object.keys(by).map(function (k) { return by[k]; });
    return ok;
  }

  $("calc").addEventListener("click", function () {
    var k = $("key").value.trim(), st = $("impst"), b = $("calc");
    if (!k) { st.textContent = "اكتب كلمة السر أولاً"; return; }
    if (!/^https:\/\//.test(SHEET_URL)) { st.textContent = "رابط الجدول غير مضبوط في config.js"; return; }
    st.textContent = "جارٍ جلب التقييمات…"; b.disabled = true;
    fetch(SHEET_URL + "?k=" + encodeURIComponent(k)).then(function (r) { return r.json(); }).then(function (arr) {
      b.disabled = false;
      if (!Array.isArray(arr)) { st.textContent = "كلمة السر غير صحيحة"; return; }
      var objs = arr.map(function (x) { try { return JSON.parse(x); } catch (e) { return null; } });
      var n = ingest(objs);
      st.textContent = "آخر تحديث " + new Date().toLocaleTimeString("ar-SA", { hour: "numeric", minute: "2-digit" }) + " · " + ar(n) + " تقييم";
      renderResults();
    }, function () { b.disabled = false; st.textContent = "تعذّر الاتصال بالجدول، حاول مرة أخرى"; });
  });

  function renderResults() {
    var ids = INV.map(function (x) { return x.id; }), titles = {};
    INV.forEach(function (x) { titles[x.id] = x.title; });
    raters.forEach(function (r) { Object.keys(r.scores).forEach(function (i) { if (ids.indexOf(i) < 0) { ids.push(i); titles[i] = r.titles[i] || i; } }); });
    rows = ids.map(function (i) {
      var rs = raters.filter(function (r) { return r.scores[i]; }).map(function (r) { return { who: r.name, email: r.email, s: r.scores[i] }; });
      var per = {}; C.forEach(function (c) { per[c[0]] = rs.length ? rs.reduce(function (a, x) { return a + x.s[c[0]]; }, 0) / rs.length : 0; });
      return { id: i, title: titles[i], rs: rs, per: per, tot: rs.length ? rs.reduce(function (a, x) { return a + sum(x.s); }, 0) / rs.length : 0 };
    }).sort(function (a, b) { return b.tot - a.tot || b.rs.length - a.rs.length; });

    var count = raters.reduce(function (a, r) { return a + Object.keys(r.scores).length; }, 0);
    $("kpis").innerHTML = [[ar(INV.length), "ابتكارات معروضة"], [ar(raters.length), "مقيِّمون"], [ar(count), "تقييمات"], [rows[0] && rows[0].rs.length ? fmt(rows[0].tot) : "—", "أعلى متوسط من " + TOTAL]]
      .map(function (k) { return "<div><b>" + esc(k[0]) + '</b><span class="muted">' + k[1] + "</span></div>"; }).join("");

    $("rlist").innerHTML = rows.map(function (r, i) {
      var routes = [1, 2, 0].map(function (v) { return [v, r.rs.filter(function (x) { return x.s.route === v; }).length]; }).filter(function (a) { return a[1]; })
        .map(function (a) { return RS[a[0]] + " (" + ar(a[1]) + ")"; }).join(" · ");
      var body = r.rs.map(function (x) {
        return "<tr><td>" + esc(x.who) + '<div class="meta" dir="ltr">' + esc(x.email) + "</div></td>" + C.map(function (c) { return "<td>" + x.s[c[0]] + "</td>"; }).join("") +
          "<td><b>" + sum(x.s) + "</b></td><td>" + (RS[x.s.route] || "—") + "</td><td>" + esc(x.s.note) + "</td></tr>";
      }).join("");
      var avg = r.rs.length ? "<tr><td><b>المتوسط</b></td>" + C.map(function (c) { return "<td><b>" + fmt(r.per[c[0]]) + "</b></td>"; }).join("") + "<td><b>" + fmt(r.tot) + "</b></td><td></td><td></td></tr>"
        : '<tr><td colspan="' + (C.length + 4) + '" class="muted">لا تقييمات بعد</td></tr>';
      return '<div class="rank"><span class="n">' + ar(i + 1) + "</span><div><b>" + esc(r.title) + "</b>" +
        (routes ? '<div class="meta">المسار المقترح: ' + routes + "</div>" : "") +
        '<div class="bar"><i style="width:' + (r.tot / TOTAL * 100) + '%"></i></div></div>' +
        '<div class="s">' + (r.rs.length ? fmt(r.tot) : "—") + "<small>" + ar(r.rs.length) + " مقيّم</small></div>" +
        '<details><summary>تفاصيل التقييمات</summary><div class="scroll"><table><thead><tr><th>العضو</th>' + C.map(function (c) { return "<th>" + c[1] + "</th>"; }).join("") +
        "<th>المجموع</th><th>المسار</th><th>ملاحظات</th></tr></thead><tbody>" + body + avg + "</tbody></table></div></details></div>";
    }).join("") || '<p class="muted">لا توجد تقييمات بعد.</p>';

    $("members").innerHTML = raters.map(function (r) {
      var d = Object.keys(r.scores).length;
      return '<div class="mem"><span>' + esc(r.name) + '<div class="meta" dir="ltr">' + esc(r.email) + '</div></span><span class="st' + (d >= INV.length && d ? " ok" : "") + '">' + ar(d) + " من " + ar(INV.length) + "</span></div>";
    }).join("") || '<p class="muted">لا يوجد مقيِّمون بعد.</p>';
  }

  $("copy").addEventListener("click", function () {
    var out = [["الترتيب", "الابتكار", "العضو", "البريد"].concat(C.map(function (c) { return c[1]; }), ["المجموع", "المسار المقترح", "ملاحظات"])];
    rows.forEach(function (r, i) {
      r.rs.forEach(function (x) { out.push([i + 1, r.title, x.who, x.email].concat(C.map(function (c) { return x.s[c[0]]; }), [sum(x.s), RT[x.s.route] || "", x.s.note || ""])); });
      if (r.rs.length) out.push([i + 1, r.title, "المتوسط", ""].concat(C.map(function (c) { return fmt(r.per[c[0]]); }), [fmt(r.tot), "", ""]));
    });
    var tsv = out.map(function (r) { return r.map(function (v) { return String(v).replace(/[\t\n]+/g, " "); }).join("\t"); }).join("\n");
    var b = $("copy");
    if (navigator.clipboard) navigator.clipboard.writeText(tsv).then(function () { b.textContent = "نُسخ ✓"; }, function () { b.textContent = "تعذّر النسخ"; });
    setTimeout(function () { b.textContent = "نسخ النتائج (للصق في Excel)"; }, 2500);
  });
})();
