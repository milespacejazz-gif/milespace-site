(() => {
  "use strict";
  const $ = id => document.getElementById(id);
  let pin = "";
  let authenticated = false;
  let writing = false;
  let requestSeq = 0;
  let lastLoaded = 0;
  let liveShows = [];
  const D = {
    get shows() { return liveShows; },
    findShow(key) { return liveShows.find(s => s.key === key || s.label === key); },
    load() { return state; },
    occupied(st) { return Array.from(new Set(st.bookings.flatMap(b => b.seats))); }
  };
  async function api(action, extra = {}) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 30000);
    try {
      let response;
      if (action === "listShows") {
        const url = new URL(window.MileSpaceLive.apiUrl);
        url.searchParams.set("action", "listShows");
        response = await fetch(url, { cache: "no-store", signal: controller.signal });
      } else {
        response = await fetch(window.MileSpaceLive.apiUrl, {
          method: "POST",
          headers: { "Content-Type": "text/plain;charset=utf-8" },
          body: JSON.stringify({ action, adminPin: pin, show: showKey, ...extra }),
          redirect: "follow", cache: "no-store", signal: controller.signal
        });
      }
      if (!response.ok) throw new Error("HTTP " + response.status);
      return await response.json();
    } finally {
      clearTimeout(timer);
    }
  }
  const config = window.MileSpaceSeatConfig;
  const params = new URLSearchParams(location.search);
  const mobile = window.matchMedia("(max-width: 759px)");
  let showKey = params.get("show") || "";
  let highlighted = null;
  let assigning = null;
  let draft = [];
  let zoom = mobile.matches ? 1 : 0;
  let state = { bookings: [] };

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
  function entry(b) { return b.entryCode || "無編號"; }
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
    if (writing || !authenticated) return;
    state = D.load();
    const b = booking(code);
    if (!b) return;
    if (b.blocked) {
      highlighted = code;
      assigning = null;
      draft = [];
      notice(b.blocked, true);
      render();
      return;
    }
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
  function setWriting(value) {
    writing = value;
    $("staff-show").disabled = value;
    $("staff-refresh").disabled = value;
    $("staff-logout").disabled = value;
    document.querySelector(".staff-layout").inert = value;
    document.querySelector(".staff-layout").setAttribute("aria-busy", String(value));
  }

  async function release(code, rearrange) {
    const b = booking(code);
    if (!b || writing || !authenticated) return;
    if (b.releaseBlocked) { notice(b.releaseBlocked, true); return; }
    if (!window.confirm("確定釋放 " + entry(b) + " " + b.name + " 的座位 " + b.seats.join("、") + " 嗎？此操作會寫入正式報名表。")) return;
    setWriting(true);
    requestSeq++;
    notice("正在釋放座位…");
    try {
      const result = await api("staffReleaseSeats", { code: b.entryCode });
      if (!result.ok) {
        handleError(result);
        if (authenticated) await loadLive(true);
        return;
      }
      b.seats = [];
      b.selectedAt = "";
      assigning = null;
      draft = [];
      highlighted = code;
      render();
      notice("已釋放 " + entry(b) + " " + b.name + " 的座位，該組回到待現場安排名單。");
      await loadLive(true);
      if (rearrange && authenticated) {
        setWriting(false);
        startAssign(code);
      }
    } catch (_) {
      notice("連線中斷，無法確定是否已釋放。請按「更新座位狀況」確認後再操作。", true);
      await loadLive(true);
    } finally {
      setWriting(false);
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
      ["入場編號", entry(b)],
      ["稱呼", b.name],
      ["票數", b.count + " 張"],
      ["已選座位", b.seats.length ? b.seats.join("、") : "尚未選位"],
      ["選位時間", time(b.selectedAt)]
    ];
    fields.push(["匯款確認", b.paymentConfirmed ? "已確認" : "尚未確認"]);
    if (b.blocked) fields.push(["注意", b.blocked]);
    for (const [k, v] of fields) {
      const row = el("div");
      row.append(el("dt", "", k), el("dd", "", v));
      dl.append(row);
    }
    box.append(dl);
    const actions = el("div", "staff-actions detail-actions");
    if ((b.seats.length && b.releaseBlocked) || (!b.seats.length && b.blocked)) {
      // 無法安全對應到單一訂單時，不提供寫入操作。
    } else if (b.seats.length) {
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
    title.append(el("strong", "", entry(b)), el("span", "", b.name));
    const meta = el("span", "order-meta", b.count + " 張");
    btn.append(dot, title, meta);
    btn.append(el("span", "order-seats", pending ? (b.blocked || "指派座位 →") : b.seats.join("、")));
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
        btn.append(el("span", "", s.label + " · " + entry(b)), el("span", "", b.name));
        btn.title = s.label + "｜" + entry(b) + "｜" + b.name;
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
      ["報名", list.length + " 筆／" + list.reduce((n, b) => n + b.count, 0) + " 張"],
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
      $("assignment-text").textContent = "正在為 " + entry(ab) + " " + ab.name + " 指派座位：" +
        draft.length + " / " + ab.count + (draft.length ? "（" + draft.join("、") + "）" : "");
      $("assignment-save").disabled = draft.length !== ab.count;
    }
    renderDetail();
    $("guest-link").href = "./index.html?show=" + encodeURIComponent(showKey);
  }

  $("staff-show").replaceChildren(...D.shows.map(s => {
    const o = el("option", "", s.label);
    o.value = s.key;
    return o;
  }));
  $("staff-show").value = showKey;
  $("staff-show").addEventListener("change", async () => {
    if (writing) { $("staff-show").value = showKey; return; }
    showKey = $("staff-show").value;
    highlighted = null;
    assigning = null;
    draft = [];
    state = { bookings: [] };
    notice("");
    try {
      const url = new URL(location.href);
      url.searchParams.set("show", showKey);
      history.replaceState(null, "", url);
    } catch (_) { /* 忽略 */ }
    render();
    await loadLive(false);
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
  $("assignment-save").addEventListener("click", async () => {
    if (!assigning || writing || !authenticated) return;
    const code = assigning;
    const b = booking(code);
    if (!b || b.blocked) return;
    if (draft.length !== b.count) return;
    const seats = draft.slice();
    setWriting(true);
    requestSeq++;
    notice("正在儲存座位…");
    try {
      const result = await api("staffAssignSeats", { code: b.entryCode, seats });
      if (!result.ok) {
        handleError(result);
        if (authenticated) await loadLive(true);
        return;
      }
      b.seats = result.seats.slice();
      b.selectedAt = result.selectedAt;
      assigning = null;
      draft = [];
      highlighted = code;
      render();
      notice("已為 " + entry(b) + " " + b.name + " 指派 " + b.seats.join("、") + "，已寫入正式報名表。");
      await loadLive(true);
    } catch (_) {
      notice("連線中斷，無法確定是否已儲存。請按「更新座位狀況」確認後再操作。", true);
      await loadLive(true);
    } finally {
      setWriting(false);
    }
  });
  function logout(message = "") {
    requestSeq++;
    pin = "";
    authenticated = false;
    state = { bookings: [] };
    highlighted = null;
    assigning = null;
    draft = [];
    try { sessionStorage.removeItem("milespace-live-staff-pin"); } catch (_) {}
    render();
    $("staff-content").hidden = true;
    $("staff-login").hidden = false;
    $("staff-pin").value = "";
    $("staff-login-error").textContent = message;
    $("staff-login-error").hidden = !message;
    notice("");
  }

  function handleError(result) {
    if (result.code === "STAFF_AUTH_FAILED" || result.code === "TOO_MANY_ATTEMPTS" || result.code === "STAFF_NOT_CONFIGURED") {
      logout(result.message || "管理 PIN 驗證失敗。");
    } else {
      notice(result.message || "無法讀取或儲存座位資料。", true);
    }
  }

  async function loadLive(preserve = true) {
    if (!pin) return false;
    const seq = ++requestSeq;
    const key = showKey;
    try {
      const result = await api("staffGetSeats");
      if (seq !== requestSeq || key !== showKey) return false;
      if (!result.ok) {
        handleError(result);
        return false;
      }
      if (!Array.isArray(result.bookings)) throw new Error("Invalid response");
      const normalize = v => String(v || "").normalize("NFKC").trim().toUpperCase();
      const counts = new Map();
      result.bookings.forEach(b => {
        const c = normalize(b.code);
        counts.set(c, (counts.get(c) || 0) + 1);
      });
      const mapped = result.bookings.map((b, i) => {
        const c = normalize(b.code);
        const duplicate = Boolean(c) && counts.get(c) > 1;
        let blocked = "";
        let releaseBlocked = "";
        if (!c) blocked = releaseBlocked = "缺少入場編號，請先補上報名表的「編號」。";
        else if (duplicate) blocked = releaseBlocked = "同場次入場編號重複，請先修正報名表。";
        else if (!b.paymentConfirmed) blocked = "尚未確認匯款。";
        else if (!Number.isInteger(b.ticketCount) || b.ticketCount < 1) blocked = "票數資料有誤。";
        return {
          code: !c || duplicate ? "__row_" + i : c,
          entryCode: c,
          show: key,
          name: b.name || "未命名",
          count: b.ticketCount,
          seats: Array.isArray(b.seats) ? b.seats.slice() : [],
          selectedAt: b.selectedAt || "",
          paymentConfirmed: Boolean(b.paymentConfirmed),
          blocked, releaseBlocked
        };
      });
      state = { bookings: mapped };
      lastLoaded = Date.now();
      authenticated = true;
      $("staff-login").hidden = true;
      $("staff-content").hidden = false;
      if (!preserve) { assigning = null; draft = []; }
      if (assigning) {
        const b = booking(assigning);
        if (!b || b.seats.length || b.blocked) {
          assigning = null;
          draft = [];
          notice("這筆訂單的座位已更新，請重新確認。");
        } else {
          const taken = D.occupied(state);
          if (draft.some(id => taken.includes(id))) {
            draft = draft.filter(id => !taken.includes(id));
            notice("部分座位已被選走，請重新選擇。", true);
          }
        }
      }
      render();
      return true;
    } catch (_) {
      if (seq === requestSeq) {
        const msg = "連線失敗，請檢查網路後再試一次。";
        if (!authenticated) {
          $("staff-login-error").textContent = msg;
          $("staff-login-error").hidden = false;
        } else notice(msg, true);
      }
      return false;
    }
  }

  let loggingIn = false;
  async function login(candidate) {
    if (loggingIn) return;
    loggingIn = true;
    const submit = $("staff-login-button");
    submit.disabled = true;
    $("staff-login-error").hidden = true;
    try {
      if (!liveShows.length) {
        const result = await api("listShows");
        if (!result.ok || !Array.isArray(result.shows) || !result.shows.length) throw new Error("無法載入場次");
        liveShows = result.shows;
        const found = D.findShow(showKey);
        showKey = found ? found.key : liveShows[0].key;
        $("staff-show").replaceChildren(...liveShows.map(s => {
          const o = el("option", "", s.label);
          o.value = s.key;
          return o;
        }));
        $("staff-show").value = showKey;
      }
      pin = candidate;
      const ok = await loadLive(false);
      if (ok) {
        try { sessionStorage.setItem("milespace-live-staff-pin", pin); } catch (_) {}
        $("staff-pin").value = "";
        requestAnimationFrame(() => { if (zoom) goZone("banquette"); });
      } else {
        pin = "";
      }
    } catch (_) {
      $("staff-login-error").textContent = "無法載入場次，請檢查網路後再試一次。";
      $("staff-login-error").hidden = false;
    } finally {
      loggingIn = false;
      submit.disabled = false;
    }
  }

  $("staff-login").addEventListener("submit", e => {
    e.preventDefault();
    const candidate = $("staff-pin").value.trim();
    if (candidate) login(candidate);
  });
  $("staff-logout").addEventListener("click", () => { if (!writing) logout(); });
  $("staff-refresh").addEventListener("click", async () => {
    if (!authenticated || writing) return;
    notice("");
    if (await loadLive(true)) notice("已更新座位狀況。");
  });

  function sync() {
    if (!authenticated || writing || document.hidden) return;
    if (Date.now() - lastLoaded < 3000) return;
    loadLive(true);
  }
  window.addEventListener("pageshow", sync);
  window.addEventListener("focus", sync);
  document.addEventListener("visibilitychange", sync);
  setInterval(() => {
    if (Date.now() - lastLoaded >= 20000) sync();
  }, 20000);

  let savedPin = "";
  try { savedPin = sessionStorage.getItem("milespace-live-staff-pin") || ""; } catch (_) {}
  if (savedPin) login(savedPin);
})();
