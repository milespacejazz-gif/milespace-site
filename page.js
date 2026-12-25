/* MileSpace — support script for topic & article pages (no page fades; smooth anchor scrolling) */
(function () {
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* sticky header state */
  var nav = document.querySelector(".nav");
  if (nav) {
    var onScroll = function () { nav.classList.toggle("scrolled", window.scrollY > 40); };
    window.addEventListener("scroll", onScroll, { passive: true }); onScroll();
  }

  /* header + sub-nav (+ toc bar) height, used as scroll offset */
  function offset() {
    var navH = nav ? nav.getBoundingClientRect().height : 0;
    var sub = document.querySelector(".subnav");
    var subH = sub ? sub.getBoundingClientRect().height : 0;
    var toc = document.querySelector(".tocbar");
    var tocH = toc ? toc.getBoundingClientRect().height : 0;
    return Math.round(navH + subH + tocH + 14);
  }

  /* every in-page anchor scrolls smoothly, stopping just below the sticky bars */
  document.addEventListener("click", function (e) {
    var a = e.target && e.target.closest ? e.target.closest('a[href^="#"]') : null;
    if (!a) return;
    var id = a.getAttribute("href").slice(1);
    if (!id) return;
    var el = document.getElementById(id);
    if (!el) return;
    e.preventDefault();
    var top = el.getBoundingClientRect().top + window.scrollY - offset();
    window.scrollTo({ top: Math.max(0, top), behavior: reduce ? "auto" : "smooth" });
    if (history.replaceState) history.replaceState(null, "", "#" + id);
  });

  /* toc bar: highlight the section currently in view */
  var bar = document.querySelector(".tocbar");
  if (bar) {
    var links = Array.prototype.slice.call(bar.querySelectorAll('a[href^="#"]'));
    var targets = links.map(function (a) { return document.getElementById(a.getAttribute("href").slice(1)); });
    var mark = function () {
      var y = window.scrollY + offset() + 30, cur = -1;
      targets.forEach(function (t, i) { if (t && t.getBoundingClientRect().top + window.scrollY <= y) cur = i; });
      links.forEach(function (a, i) { a.classList.toggle("on", i === cur); });
      if (cur > -1) {
        var a = links[cur];
        var w = bar.querySelector(".wrap");
        if (w && a.offsetLeft < w.scrollLeft + 20 || a.offsetLeft + a.offsetWidth > w.scrollLeft + w.clientWidth - 20) {
          w.scrollTo({ left: a.offsetLeft - 40, behavior: reduce ? "auto" : "smooth" });
        }
      }
    };
    window.addEventListener("scroll", mark, { passive: true });
    window.addEventListener("resize", mark);
    mark();
  }

  /* reveal on scroll */
  function revealAll() {
    Array.prototype.forEach.call(document.querySelectorAll(".rv"), function (el) { el.classList.add("in"); });
  }
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } });
    }, { threshold: 0.12 });
    Array.prototype.forEach.call(document.querySelectorAll(".rv"), function (el) { io.observe(el); });
    setTimeout(function () { if (!document.querySelector(".rv.in")) revealAll(); }, 1500);
  } else { revealAll(); }

  /* FAQ: one open at a time */
  Array.prototype.forEach.call(document.querySelectorAll(".faq-l details"), function (d) {
    d.addEventListener("toggle", function () {
      if (d.open) Array.prototype.forEach.call(document.querySelectorAll(".faq-l details"), function (o) { if (o !== d) o.open = false; });
    });
  });

  var y = document.getElementById("year");
  if (y) y.textContent = new Date().getFullYear();
})();
