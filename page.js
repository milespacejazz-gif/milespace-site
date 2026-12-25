/* MileSpace — support script for topic & article pages */
(function () {
  var nav = document.querySelector(".nav");
  if (nav) {
    var onScroll = function () { nav.classList.toggle("scrolled", window.scrollY > 40); };
    window.addEventListener("scroll", onScroll, { passive: true }); onScroll();
  }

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

  Array.prototype.forEach.call(document.querySelectorAll(".faq-l details"), function (d) {
    d.addEventListener("toggle", function () {
      if (d.open) Array.prototype.forEach.call(document.querySelectorAll(".faq-l details"), function (o) { if (o !== d) o.open = false; });
    });
  });

  var y = document.getElementById("year");
  if (y) y.textContent = new Date().getFullYear();
})();
