/* MileSpace — main.js (no framework) */
(function () {
  var API_KEY = "AIzaSyCGilolzeDFtAUJ6xcZYg4PNxupQQh2kz4";
  var CAL_ID = "12e1215dc9c046261a270c6c7c4ad1ba28787f4acf3fbb5e52b615f529591b6b@group.calendar.google.com";
  var DRIVE_FOLDER = "1F2LQ7ShMwXLhvnkEmPz3ocGjYNi6PjLt";
  var LINKTREE = "https://linktr.ee/milespace.jazz";
  var PER_PAGE = 8;

  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function esc(t) { return String(t || "").replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }

  /* nav */
  var nav = $(".nav");
  function onScroll() { nav.classList.toggle("scrolled", window.scrollY > 40); }
  window.addEventListener("scroll", onScroll, { passive: true }); onScroll();

  /* reveal (with fallback so content is never hidden) */
  function revealAll() { $$(".rv").forEach(function (el) { el.classList.add("in"); }); }
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } });
    }, { threshold: 0.12 });
    $$(".rv").forEach(function (el) { io.observe(el); });
    setTimeout(function () { if (!document.querySelector(".rv.in")) revealAll(); }, 1500);
  } else { revealAll(); }

  /* hero slideshow */
  var slides = $$(".heroA .slides img"), dots = $$(".heroA .dots i"), cur = 0, timer;
  function show(i) {
    cur = i;
    slides.forEach(function (s, k) { s.classList.toggle("on", k === i); });
    dots.forEach(function (d, k) { d.classList.toggle("on", k === i); });
  }
  function auto() { clearInterval(timer); timer = setInterval(function () { show((cur + 1) % slides.length); }, 6000); }
  dots.forEach(function (d, k) { d.addEventListener("click", function () { show(k); auto(); }); });
  if (slides.length) auto();

  /* date helper */
  function fmt(iso) {
    var d = new Date(iso), tz = { timeZone: "Asia/Taipei" };
    return {
      day: d.toLocaleDateString("en-US", Object.assign({ day: "2-digit" }, tz)),
      mon: d.toLocaleDateString("en-US", Object.assign({ month: "short" }, tz)).toUpperCase(),
      wk: d.toLocaleDateString("zh-TW", Object.assign({ weekday: "short" }, tz)),
      time: d.toLocaleTimeString("en-GB", Object.assign({ hour: "2-digit", minute: "2-digit" }, tz))
    };
  }

  /* events (Google Calendar) */
  function renderEvents(items) {
    var list = $("#schedList"), ticket = $("#nextTicket");
    if (!items.length) {
      list.innerHTML = '<p class="sched-empty">近期暫無公開演出。婚禮、酒會與商演樂團安排歡迎 <a href="#contact">洽詢</a>。</p>';
      if (ticket) ticket.style.display = "none";
      return;
    }
    list.innerHTML = items.map(function (e) {
      var f = fmt(e.start);
      return '<a class="srow" href="' + LINKTREE + '" target="_blank" rel="noopener">' +
        '<div class="d">' + f.day + '<small>' + f.mon + ' · ' + f.wk + '</small></div>' +
        '<div><h3>' + esc(e.summary || "台中爵士現場") + '</h3></div>' +
        '<div class="v"><b>' + esc(e.location || "台中") + '</b>' + f.time + ' 開演</div>' +
        '<div class="act">訂位 →</div></a>';
    }).join("");
    if (ticket) {
      var n = items[0], f = fmt(n.start);
      $(".t-wk", ticket).textContent = f.wk;
      $(".date", ticket).innerHTML = f.mon.slice(0, 3) + " " + f.day + "<small>" + f.time + "</small>";
      $("h3", ticket).textContent = n.summary || "台中爵士現場";
      $(".meta", ticket).textContent = n.location || "台中";
      ticket.style.display = "";
    }
  }
  fetch("https://www.googleapis.com/calendar/v3/calendars/" + encodeURIComponent(CAL_ID) +
    "/events?key=" + API_KEY + "&timeMin=" + new Date().toISOString() + "&singleEvents=true&orderBy=startTime&maxResults=8")
    .then(function (r) { return r.json(); })
    .then(function (d) {
      renderEvents((d.items || []).map(function (e) { return { summary: e.summary, location: e.location, start: e.start.dateTime || e.start.date }; }));
    })
    .catch(function () {
      $("#schedList").innerHTML = '<p class="sched-empty">無法載入行程，請前往 <a href="' + LINKTREE + '" target="_blank" rel="noopener">Linktree</a> 查看最新演出。</p>';
      var t = $("#nextTicket"); if (t) t.style.display = "none";
    });

  /* gallery (Google Drive) */
  var gal = $("#gal"), pager = $("#pager"), note = $("#galNote");
  var photos = $$("#gal img").map(function (im) { return { thumb: im.getAttribute("src"), full: im.getAttribute("src") }; });
  var page = 0, open = -1;

  function pageList(c, t) {
    if (t <= 7) return Array.from({ length: t }, function (_, k) { return k; });
    var arr = [0, t - 1, c - 1, c, c + 1].filter(function (k, i, a) { return k >= 0 && k < t && a.indexOf(k) === i; }).sort(function (a, b) { return a - b; });
    var out = []; arr.forEach(function (k, i) { if (i && k - arr[i - 1] > 1) out.push(-1); out.push(k); }); return out;
  }
  function imgErr(im, p) { im.onerror = function () { if (p.alt && im.src !== p.alt) im.src = p.alt; else im.parentNode.style.display = "none"; }; }

  function renderGallery() {
    var pages = Math.max(1, Math.ceil(photos.length / PER_PAGE));
    if (page >= pages) page = 0;
    var shown = photos.slice(page * PER_PAGE, page * PER_PAGE + PER_PAGE);
    gal.innerHTML = "";
    gal.style.animation = "none"; void gal.offsetWidth; gal.style.animation = "";
    shown.forEach(function (p, i) {
      var idx = page * PER_PAGE + i;
      var div = document.createElement("div"); div.className = "gi";
      var im = document.createElement("img");
      im.loading = "lazy"; im.alt = "MileSpace 婚禮樂團與活動樂團現場演出 " + (idx + 1);
      imgErr(im, p); im.src = p.thumb;
      div.appendChild(im);
      div.addEventListener("click", function () { openLb(idx); });
      gal.appendChild(div);
    });
    if (pages <= 1) { pager.innerHTML = ""; return; }
    pager.innerHTML =
      '<button data-go="prev"' + (page === 0 ? " disabled" : "") + '>← 上一頁</button>' +
      '<div class="pg">' + pageList(page, pages).map(function (k) {
        return k < 0 ? '<span class="ell">…</span>' : '<button data-go="' + k + '" class="' + (k === page ? "on" : "") + '">' + String(k + 1).padStart(2, "0") + "</button>";
      }).join("") + "</div>" +
      '<button data-go="next"' + (page === pages - 1 ? " disabled" : "") + '>下一頁 →</button>';
  }
  pager.addEventListener("click", function (e) {
    var b = e.target.closest("button"); if (!b || b.disabled) return;
    var g = b.getAttribute("data-go");
    page = g === "prev" ? page - 1 : g === "next" ? page + 1 : parseInt(g, 10);
    renderGallery();
    window.scrollTo({ top: $("#gallery").offsetTop - 40, behavior: "smooth" });
  });

  /* lightbox */
  var lb = $("#lb"), lbImg = $("#lb img"), lbC = $("#lb .lb-c");
  function openLb(i) {
    open = (i + photos.length) % photos.length;
    var p = photos[open];
    lbImg.onerror = function () { if (p.alt && lbImg.src !== p.alt) lbImg.src = p.alt; };
    lbImg.src = p.full;
    lbC.textContent = String(open + 1).padStart(2, "0") + " / " + String(photos.length).padStart(2, "0");
    lb.hidden = false; document.body.style.overflow = "hidden";
  }
  function closeLb() { lb.hidden = true; open = -1; document.body.style.overflow = ""; }
  lb.addEventListener("click", closeLb);
  lbImg.addEventListener("click", function (e) { e.stopPropagation(); });
  $(".lb-x").addEventListener("click", closeLb);
  $(".lb-p").addEventListener("click", function (e) { e.stopPropagation(); openLb(open - 1); });
  $(".lb-n").addEventListener("click", function (e) { e.stopPropagation(); openLb(open + 1); });
  window.addEventListener("keydown", function (e) {
    if (open < 0) return;
    if (e.key === "Escape") closeLb();
    if (e.key === "ArrowRight") openLb(open + 1);
    if (e.key === "ArrowLeft") openLb(open - 1);
  });

  renderGallery();
  var q = encodeURIComponent("'" + DRIVE_FOLDER + "' in parents and mimeType contains 'image/' and trashed = false");
  fetch("https://www.googleapis.com/drive/v3/files?q=" + q + "&orderBy=createdTime desc&pageSize=1000&fields=files(id,name,thumbnailLink)&key=" + API_KEY)
    .then(function (r) { return r.json(); })
    .then(function (d) {
      if (d.error || !d.files || !d.files.length) { note.textContent = ""; return; }
      photos = d.files.map(function (f) {
        return {
          thumb: f.thumbnailLink ? f.thumbnailLink.replace(/=s\d+$/, "=s900") : "https://lh3.googleusercontent.com/d/" + f.id + "=w900",
          full: "https://lh3.googleusercontent.com/d/" + f.id + "=w2000",
          alt: "https://drive.google.com/thumbnail?id=" + f.id + "&sz=w1200"
        };
      });
      page = 0; renderGallery();
    })
    .catch(function () { note.textContent = ""; });

  /* FAQ: one open at a time */
  $$(".faq-l details").forEach(function (d) {
    d.addEventListener("toggle", function () {
      if (d.open) $$(".faq-l details").forEach(function (o) { if (o !== d) o.open = false; });
    });
  });

  var y = $("#year"); if (y) y.textContent = new Date().getFullYear();
})();
