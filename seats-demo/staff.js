(() => {
  "use strict";
  const $ = id => document.getElementById(id);
  const D = window.MileSpaceDemo;
  const config = window.MileSpaceSeatConfig;
  const params = new URLSearchParams(location.search);
  const mobile = window.matchMedia("(max-width: 759px)");
  let showKey = (D.findShow(params.get("show")) || D.shows[0]).key;
  let highlighted = null;
  let assigning = null;
  let draft = [];
  let zoom = mobile.matches ? 1 : 0;
  let state = D.load();

  const palette = [
    ["#b9d9f2", "#173b59"],
    ["#f2c6a8", "#603018"],
    ["#d9c7ef", "#432b62"],
    ["#f1d98c", "#513d08"],
    ["#b6dfd0", "#174b3b"],
    ["#efc2d2", "#63263e"],
    ["#c9d5a0", "#354510"],
    ["#b8d8dc", "#173f45"],
    ["#e5cbb8", "#4e3525"],
    ["#c7c9f0", "#30336b"]
  ];

  function el(tag, cls, text) {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined) n.textContent = text;
    return n;
  }
  function button(text, cls, fn) {
    const b = el("button", cls, text);
    b.type = "button";
    b.addEventListener("click", fn);
    return b;
  }
  function notice(text, error = false) {
    $("staff-message").textContent = text || "";
    $("staff-message").hidden = !text;
    $("staff-message").classList.toggle("error", error);
  }
  function time(value) {
    if (!value) return "—";
    const d = new Date(value);
    if (!Number.isFinite(d.getTime())) return String(value);
    return new Intl.DateTimeFormat("zh-TW", {
      timeZone: "Asia/Taipei", year: "numeric", month: "numeric", day: "numeric",
      hour: "2-digit", minute: "2-digit", hourCycle: "h23"
    }).format(d) + "（台北時間）";
  }
  function bookings() { return state.bookings.filter(b => b.show === showKey); }
  function booking(code) { return bookings().find(b => b.code === code); }
  function color(code) {
    const list = bookings();
    const i = list.findIndex(b => b.code === code);
    return palette[Math.max(0, i) % palette.length];
  }
  function seatBox(s) {
    // 工作人員圖上的標籤向桌外側加寬，保留原本座位中心附近的位置。
    let x = s.x, y = s.y, width = 6.2, height = Math.max(s.height || 3.5, 3.5);
    const id = s.id;
    if (s.zone === "bar") { x = 15.4; width = 7.4; height = 3.6; }
    else if (["C1", "C3", "C5"].includes(id)) { x = 10.35; width = 5.9; height = 4.2; }
    else if (["C2", "C4", "C6"].includes(id)) { x = 20.05; width = 5.7; height = 4.2; }
    else if (id === "C7") { x = 39.45; width = 5.9; height = 4.2; }
    else if (id === "C8") { x = 49.55; width = 5.9; height = 4.2; }
    else if (id === "C9") { width = 6.6; height = 4.2; }
    else if (id === "C10") { y = 77.1; width = 6.6; height = 3.5; }
    else if (["W1", "W4"].includes(id)) { width = 6.2; height = 3.8; }
    else if (["W2", "W5"].includes(id)) { x = 47.8; width = 5.8; height = 4.2; }
    else if (["W3", "W6"].includes(id)) { x = 58.2; width = 5.8; height = 4.2; }
    else if (s.zone === "banquette") {
      height = 3.05;
      width = 7.4;
      x = s.type === "banquette" ? 86.85 : 74.85;
    }
    else if (["B5", "B6"].includes(id)) { width = 6.4; height = 4.1; }
    else if (id === "B3") { y = 73.25; width = 7.2; height = 3.5; }
    else if (s.zone === "rear") { width = 7.2; height = 4.2; }
    return { x, y, width, height };
  }

  function applyZoom() {
    const map = $("seat-map");
    let width = 0;
    if (zoom === 1) width = mobile.matches ? 1320 : 1400;
    if (zoom === 2) width = mobile.matches ? 2100 : 1900;
    map.style.minWidth = width + "px";
    $("staff-zoom").textContent = zoom === 0 ? "放大座位圖" : zoom === 1 ? "再放大" : "縮小座位圖";
  }
  function centerOn(x, vertical = false, y = 50) {
    const scroller = $("map-scroll");
    const map = $("seat-map");
    scroller.scrollLeft = Math.max(0, map.offsetWidth * x / 100 - scroller.clientWidth / 2);
    if (vertical) {
      const rect = map.getBoundingClientRect();
      window.scrollTo({ top: Math.max(0, window.scrollY + rect.top + map.offsetHeight * y / 100 - window.innerHeight / 2) });
    }
  }
  function zoneCenter(zone) {
    const seats = config.seats.filter(s => s.zone === zone);
    return {
      x: (Math.min(...seats.map(s => s.x)) + Math.max(...seats.map(s => s.x))) / 2,
      y: (Math.min(...seats.map(s => s.y)) + Math.max(...seats.map(s => s.y))) / 2
    };
  }
  function goZone(zone, vertical = false) {
    const c = zoneCenter(zone);
    if (zone === "banquette") c.x = 100;
    if (zone === "bar" || zone === "corner") c.x = 18;
    centerOn(c.x, vertical, c.y);
  }

  function focusBooking(code, fromList = false) {
    const b = booking(code);
    if (!b) return;
    assigning = null;
    draft = [];
    highlighted = code;
    notice("");
    render();
    if (b.seats.length) {
      const seats = config.seats.filter(s => b.seats.includes(s.id));
      const x = seats.reduce((a, s) => a + s.x, 0) / seats.length;
      const y = seats.reduce((a, s) => a + s.y, 0) / seats.length;
      centerOn(x, fromList, y);
    }
    if (!fromList && mobile.matches) {
      // 手機上保留地圖位置，讓使用者看見整組高亮。
    }
  }
  function startAssign(code, scroll = true) {
    state = D.load();
    const b = booking(code);
    if (!b) return;
    if (b.seats.length) {
      notice("這筆訂單已有座位，請先釋放座位再重新安排。", true);
      highlighted = code;
      render();
      return;
    }
    assigning = code;
    highlighted = null;
    draft = [];
    notice("");
    render();
    if (scroll) {
      const firstZone = b.count === 1 ? "bar" : "stage_left";
      if (zoom > 0) goZone(firstZone);
      $("staff-assignment").scrollIntoView({ block: "start", behavior: "auto" });
    }
  }
  function release(code, rearrange) {
    const b = booking(code);
    if (!b) return;
    if (!window.confirm("確定釋放 " + b.code + " " + b.name + " 的座位 " + b.seats.join("、") + " 嗎？")) return;
    const result = D.release(showKey, code);
    state = D.load();
    if (!result.ok) { notice(result.message, true); render(); return; }
    assigning = null;
    draft = [];
    highlighted = code;
    if (rearrange) startAssign(code);
    else {
      render();
      notice("已釋放 " + b.code + " " + b.name + " 的座位，該組回到待現場安排名單。");
    }
  }
  function clickSeat(id) {
    state = D.load();
    const owner = bookings().find(b => b.seats.includes(id));
    if (assigning) {
      const b = booking(assigning);
      if (!b || b.seats.length) {
        assigning = null;
        draft = [];
        notice("這筆訂單的座位已更新，請重新確認。", true);
        render();
        return;
      }
      if (owner || D.occupied(state, showKey).includes(id)) {
        notice("座位 " + id + " 已有人使用，請選擇其他空位。", true);
        render();
        return;
      }
      notice("");
      if (draft.includes(id)) draft = draft.filter(s => s !== id);
      else if (b.count === 1) draft = [id];
      else if (draft.length < b.count) draft.push(id);
      else notice("已選滿 " + b.count + " 席，如要更換，請先取消一個座位。", true);
      render();
      return;
    }
    if (owner) {
      focusBooking(owner.code);
      return;
    }
    highlighted = null;
    render();
    notice("座位 " + id + " 是空位。請先從「尚未選位／待現場安排名單」選擇要安排的客人。");
  }

  function renderDetail() {
    const box = $("staff-detail");
    box.replaceChildren();
    const b = highlighted ? booking(highlighted) : null;
    box.append(el("h2", "", "訂單明細"));
    if (!b) {
      box.append(el("p", "small muted", assigning
        ? "請在平面圖上點選空位，選滿後按「確認指派」。現場工作人員可指派任一空位。"
        : "點擊已選座位或名單中的訂單，即可查看明細。"));
      return;
    }
    const dl = el("dl", "staff-details");
    const fields = [
      ["入場編號", b.code],
      ["稱呼", b.name],
      ["票數", b.count + " 張"],
      ["已選座位", b.seats.length ? b.seats.join("、") : "尚未選位"],
      ["選位時間", time(b.selectedAt)]
    ];
    if (b.seats.length) fields.push(["安排方式", b.assignedBy === "staff" ? "工作人員指派" : "客人自行選位"]);
    for (const [k, v] of fields) {
      const row = el("div");
      row.append(el("dt", "", k), el("dd", "", v));
      dl.append(row);
    }
    box.append(dl);
    const actions = el("div", "staff-actions detail-actions");
    if (b.seats.length) {
      actions.append(
        button("釋放並重新安排", "primary", () => release(b.code, true)),
        button("釋放座位", "secondary", () => release(b.code, false))
      );
    } else {
      actions.append(button("在平面圖上指派座位", "primary", () => startAssign(b.code)));
    }
    actions.append(button("取消標示", "text-button", () => { highlighted = null; render(); }));
    box.append(actions);
  }

  function listItem(b, pending) {
    const li = el("li");
    const btn = button("", "staff-order" + ((highlighted === b.code || assigning === b.code) ? " active" : ""), () => {
      if (pending) startAssign(b.code);
      else focusBooking(b.code, true);
    });
    btn.dataset.code = b.code;
    const dot = el("span", "order-dot");
    if (!pending) dot.style.background = color(b.code)[0];
    const title = el("span", "order-title");
    title.append(el("strong", "", b.code), el("span", "", b.name));
    const meta = el("span", "order-meta", b.count + " 張");
    btn.append(dot, title, meta);
    btn.append(el("span", "order-seats", pending ? "指派座位 →" : b.seats.join("、")));
    if (!pending && b.assignedBy === "staff") btn.append(el("span", "order-status", "工作人員指派"));
    li.append(btn);
    return li;
  }

  function render() {
    const list = bookings();
    const owners = new Map();
    list.forEach(b => b.seats.forEach(id => owners.set(id, b)));
    const taken = new Set(D.occupied(state, showKey));
    const chosen = list.filter(b => b.seats.length);
    const pending = list.filter(b => !b.seats.length);
    const scroller = $("map-scroll");
    const previous = scroller.scrollLeft;
    const map = $("seat-map");
    const focused = document.activeElement && document.activeElement.dataset ? document.activeElement.dataset.seat : null;
    map.replaceChildren();
    map.style.aspectRatio = String(config.canvas.aspectRatio);
    applyZoom();
    const bg = el("img", "floorplan-svg");
    bg.src = config.canvas.backgroundImage;
    bg.alt = "rizy 雙翼空間平面圖，中央為樓梯井，舞台位於右翼上方";
    bg.draggable = false;
    map.append(bg);

    for (const s of config.seats) {
      const b = owners.get(s.id);
      const isDraft = draft.includes(s.id);
      const free = !taken.has(s.id);
      let cls = "seat staff-seat ";
      if (b) cls += b.assignedBy === "staff" ? "st-staff" : "st-guest";
      else if (isDraft) cls += "st-draft";
      else if (free) cls += "st-free";
      else cls += "st-guest";
      if (b && highlighted === b.code) cls += " st-highlight";
      else if (highlighted && b) cls += " st-dim";
      if (assigning && free) cls += " st-assigning";
      const btn = button("", cls, () => clickSeat(s.id));
      btn.dataset.seat = s.id;
      const box = seatBox(s);
      btn.style.left = box.x + "%";
      btn.style.top = box.y + "%";
      btn.style.width = box.width + "%";
      btn.style.height = box.height + "%";
      if (b) {
        const c = color(b.code);
        btn.style.backgroundColor = c[0];
        btn.style.color = c[1];
        btn.append(el("span", "", s.label + " · " + b.code), el("span", "", b.name));
        btn.title = s.label + "｜" + b.code + "｜" + b.name;
      } else {
        btn.append(el("span", "", s.label), el("span", "", isDraft ? "待確認" : free ? "可指派" : "已使用"));
        btn.title = s.label + (free ? "｜空位，可指派" : "｜已使用");
      }
      btn.setAttribute("aria-label", btn.title);
      map.append(btn);
      if (focused === s.id) btn.focus({ preventScroll: true });
    }
    scroller.scrollLeft = previous;

    const stats = [
      ["總座位", config.seats.length + " 席"],
      ["已安排", taken.size + " 席"],
      ["空位", (config.seats.length - taken.size) + " 席"],
      ["待安排", pending.reduce((n, b) => n + b.count, 0) + " 人"]
    ];
    $("staff-stats").replaceChildren(...stats.map(([k, v]) => {
      const n = el("span");
      n.append(el("span", "muted", k + " "), el("strong", "", v));
      return n;
    }));
    $("selected-count").textContent = "（" + chosen.length + " 組）";
    $("pending-count").textContent = "（" + pending.length + " 組）";
    $("staff-selected").replaceChildren(...chosen.map(b => listItem(b, false)));
    $("staff-pending").replaceChildren(...pending.map(b => listItem(b, true)));
    if (!chosen.length) $("staff-selected").append(el("li", "small muted", "目前沒有已選位的訂單。"));
    if (!pending.length) $("staff-pending").append(el("li", "small muted", "所有客人都已安排座位。"));

    const ab = assigning ? booking(assigning) : null;
    $("staff-assignment").hidden = !ab;
    if (ab) {
      $("assignment-text").textContent = "正在為 " + ab.code + " " + ab.name + " 指派座位：" +
        draft.length + " / " + ab.count + (draft.length ? "（" + draft.join("、") + "）" : "");
      $("assignment-save").disabled = draft.length !== ab.count;
    }
    renderDetail();
    $("guest-link").href = "./index.html?demo=1&show=" + encodeURIComponent(showKey);
  }

  $("staff-show").replaceChildren(...D.shows.map(s => {
    const o = el("option", "", s.label);
    o.value = s.key;
    return o;
  }));
  $("staff-show").value = showKey;
  $("staff-show").addEventListener("change", () => {
    showKey = $("staff-show").value;
    highlighted = null;
    assigning = null;
    draft = [];
    state = D.load();
    notice("");
    try {
      const url = new URL(location.href);
      url.searchParams.set("show", showKey);
      history.replaceState(null, "", url);
    } catch (_) { /* 直接開啟檔案時可能無法更新網址 */ }
    render();
  });

  $("staff-zones").replaceChildren(...config.zones.map(z => button(z.name, "map-zone-jump", () => {
    if (zoom === 0) { zoom = 1; applyZoom(); }
    goZone(z.id, true);
  })));
  $("staff-area-legend").replaceChildren(...(config.areaLegend || []).map(item => {
    const li = el("li");
    const sw = el("span", "area-legend-swatch");
    sw.style.background = item.color;
    li.append(sw, el("span", "", item.text));
    return li;
  }));

  function setZoom(next) {
    const scroller = $("map-scroll");
    const map = $("seat-map");
    const center = map.offsetWidth ? (scroller.scrollLeft + scroller.clientWidth / 2) / map.offsetWidth * 100 : 50;
    zoom = next;
    applyZoom();
    if (zoom) centerOn(center);
    else scroller.scrollLeft = 0;
  }
  $("staff-zoom").addEventListener("click", () => setZoom(zoom === 0 ? 1 : zoom === 1 ? 2 : 1));
  $("staff-fit").addEventListener("click", () => setZoom(0));
  mobile.addEventListener("change", () => setZoom(mobile.matches ? 1 : 0));

  $("assignment-cancel").addEventListener("click", () => {
    assigning = null;
    draft = [];
    notice("");
    render();
  });
  $("assignment-save").addEventListener("click", () => {
    if (!assigning) return;
    const code = assigning;
    const result = D.assign(config, showKey, code, draft);
    state = D.load();
    if (!result.ok) {
      const taken = D.occupied(state, showKey);
      draft = draft.filter(id => !taken.includes(id));
      notice(result.message, true);
      render();
      return;
    }
    assigning = null;
    draft = [];
    highlighted = code;
    render();
    notice("已為 " + code + " " + result.booking.name + " 指派 " + result.booking.seats.join("、") + "。");
  });
  $("staff-reset").addEventListener("click", () => {
    if (!window.confirm("要重設所有場次的測試選位嗎？前台與工作人員後台都會恢復初始資料。")) return;
    if (!D.reset()) notice("無法儲存至瀏覽器。", true);
    else notice("已重設所有測試資料。");
    state = D.load();
    highlighted = null;
    assigning = null;
    draft = [];
    render();
  });

  function sync() {
    state = D.load();
    if (assigning) {
      const b = booking(assigning);
      if (!b || b.seats.length) {
        assigning = null;
        draft = [];
        notice("這筆訂單已完成選位，畫面已更新。");
      } else {
        const taken = D.occupied(state, showKey);
        if (draft.some(id => taken.includes(id))) {
          draft = draft.filter(id => !taken.includes(id));
          notice("部分座位已被選走，請重新選擇。", true);
        }
      }
    }
    render();
  }
  window.addEventListener("storage", e => {
    if (e.key === D.STORAGE_KEY || e.key === null) sync();
  });
  window.addEventListener("pageshow", sync);
  window.addEventListener("focus", sync);
  document.addEventListener("visibilitychange", () => { if (!document.hidden) sync(); });

  render();
  requestAnimationFrame(() => { if (zoom) goZone("banquette"); });
})();
