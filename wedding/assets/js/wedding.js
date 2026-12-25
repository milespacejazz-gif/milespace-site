/* MileSpace 婚禮樂團專頁互動（取代原本依賴 v0/Next.js 的前端程式，純原生 JS，無外部依賴） */
(function () {
  "use strict";
  // 手機版導覽選單
  var header = document.querySelector(".site-header");
  var toggle = header && header.querySelector(".menu-toggle");
  var nav = header && header.querySelector(".main-nav");
  if (toggle && nav) {
    var setOpen = function (open) {
      nav.classList.toggle("is-open", open);
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
      toggle.setAttribute("aria-label", open ? "關閉導覽選單" : "開啟導覽選單");
    };
    toggle.addEventListener("click", function () {
      setOpen(!nav.classList.contains("is-open"));
    });
    nav.querySelectorAll("a").forEach(function (a) {
      a.addEventListener("click", function () { setOpen(false); });
    });
    header.addEventListener("keydown", function (e) {
      if (e.key === "Escape") setOpen(false);
    });
  }

  // 曲風切換頁籤
  var STYLES = [
    { en: "JAZZ STANDARDS", note: "歷久彌新的旋律，適合迎賓、用餐與送客時刻。",
      songs: ["Fly Me to the Moon", "The Way You Look Tonight", "L-O-V-E", "What a Wonderful World"] },
    { en: "BOSSA NOVA", note: "輕柔搖曳的節奏，為酒會與戶外時光添上一點南美氣息。",
      songs: ["The Girl from Ipanema", "Corcovado", "Desafinado", "Wave"] },
    { en: "POP TO JAZZ", note: "把熟悉的中文與西洋流行歌曲，重新編寫成適合現場演出的爵士版本。",
      songs: ["Can't Help Falling in Love", "Perfect", "La Vie En Rose", "月亮代表我的心"] }
  ];
  var tabs = Array.prototype.slice.call(document.querySelectorAll('.style-tabs [role="tab"]'));
  var panel = document.querySelector(".style-content");
  function selectTab(i) {
    var st = STYLES[i];
    if (!st || !panel) return;
    tabs.forEach(function (t, k) {
      var on = k === i;
      t.setAttribute("aria-selected", on ? "true" : "false");
      t.classList.toggle("active", on);
      t.tabIndex = on ? 0 : -1;
    });
    var intro = panel.querySelector(".style-intro");
    if (intro) {
      var eb = intro.querySelector(".eyebrow");
      var ps = intro.querySelectorAll("p");
      if (eb) eb.textContent = st.en;
      if (ps.length > 1) ps[ps.length - 1].textContent = st.note;
    }
    var list = panel.querySelector(".song-list");
    if (list) {
      list.innerHTML = "";
      st.songs.forEach(function (song, k) {
        var li = document.createElement("li");
        var sp = document.createElement("span");
        sp.textContent = "0" + (k + 1);
        li.appendChild(sp);
        li.appendChild(document.createTextNode(song));
        list.appendChild(li);
      });
    }
  }
  tabs.forEach(function (t, i) {
    t.type = "button";
    t.addEventListener("click", function () { selectTab(i); });
    t.addEventListener("keydown", function (e) {
      var n = null;
      if (e.key === "ArrowRight") n = (i + 1) % tabs.length;
      if (e.key === "ArrowLeft") n = (i - 1 + tabs.length) % tabs.length;
      if (n !== null) { e.preventDefault(); selectTab(n); tabs[n].focus(); }
    });
  });
  if (tabs.length) selectTab(Math.max(0, tabs.findIndex(function (t) { return t.getAttribute("aria-selected") === "true"; })));

  // FAQ 手風琴（一次展開一題，再點一次可收合）
  var items = Array.prototype.slice.call(document.querySelectorAll(".faq-list .faq-item"));
  function setFaq(item, open) {
    item.classList.toggle("open", open);
    var btn = item.querySelector("button");
    var ans = item.querySelector(".faq-answer");
    if (btn) { btn.type = "button"; btn.setAttribute("aria-expanded", open ? "true" : "false"); }
    if (ans) { if (open) ans.removeAttribute("hidden"); else ans.setAttribute("hidden", ""); }
  }
  items.forEach(function (item) {
    var btn = item.querySelector("button");
    if (!btn) return;
    btn.type = "button";
    btn.addEventListener("click", function () {
      var willOpen = !item.classList.contains("open");
      items.forEach(function (other) { setFaq(other, false); });
      if (willOpen) setFaq(item, true);
    });
  });
})();
