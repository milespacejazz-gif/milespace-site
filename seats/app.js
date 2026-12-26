(() => {
  "use strict";

  // 部署 Apps Script 後，填入 /exec 結尾的網頁應用程式網址。
  const API_URL = window.MileSpaceLive.apiUrl;

  const $ = (id) => document.getElementById(id);
  const params = new URLSearchParams(location.search);
  const isDemo = false;
  const R = window.MileSpaceRules;
  const D = { STORAGE_KEY: "", shows: [], presets: [] };
  const STORAGE_KEY = D.STORAGE_KEY;
  const demoShows = D.shows;
  const presets = D.presets;

  let config;
  let shows = [];
  let session = null;
  let credentials = null;
  let selected = [];
  let busy = false;
  let demo = null;
  let clockOffset = 0;

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function message(id, text) {
    const node = $(id);
    node.textContent = text || "";
    node.hidden = !text;
  }

  function formatTime(value) {
    if (!value) return "—";
    const date = new Date(value);
    if (!Number.isFinite(date.getTime())) return String(value);
    return new Intl.DateTimeFormat("zh-TW", {
      timeZone: "Asia/Taipei",
      year: "numeric", month: "numeric", day: "numeric",
      hour: "2-digit", minute: "2-digit", hourCycle: "h23"
    }).format(date) + "（台北時間）";
  }

  function saveDemo() {
    if (!D.save(demo)) message("global-error", "無法儲存至瀏覽器，請確認瀏覽器允許使用本機儲存空間。");
  }

  function loadDemo() {
    demo = D.load();
  }

  function demoNow(show) {
    return D.now(demo || D.load(), show);
  }

  function demoRequest(body) {
    if (body.action === "listShows") return { ok: true, shows: demoShows };
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) loadDemo();
    } catch (_) { /* 保留記憶體資料 */ }

    const show = demoShows.find(s => s.key === body.show || s.label === body.show);
    if (!show) return { ok: false, code: "INVALID_SHOW", message: "找不到這個場次，請重新選擇。" };
    const code = String(body.code || "").trim().toUpperCase();
    const booking = demo.bookings.find(b => b.show === show.key && b.code === code && b.phone === body.phoneLast4);
    if (!booking) return { ok: false, code: "AUTH_FAILED", message: "查無相符的入場資料，請確認場次、入場編號與手機後四碼。" };
    if (booking.payment !== "ok") return { ok: false, code: "PAYMENT_UNCONFIRMED", message: "尚未確認付款，請等待付款確認信。" };

    const occupied = D.occupied(demo, show.key);
    const now = demoNow(show);
    const base = {
      ok: true,
      show,
      guest: { name: booking.name, code: booking.code },
      ticketCount: booking.count
    };

    if (body.action === "submitSeats") {
      const result = R.validate({
        config, ticketCount: booking.count, seats: body.seats, occupied,
        existingSeats: booking.seats.join(", "), start: show.start, now
      });
      if (!result.ok) return { ...result, occupied, allowedZones: R.allowedZones(booking.count, config, occupied) };
      booking.seats = body.seats.slice();
      booking.selectedAt = new Date().toISOString();
      booking.assignedBy = "guest";
      saveDemo();
      return { ...base, status: "selected", seats: booking.seats.slice(), selectedAt: booking.selectedAt };
    }

    return {
      ...base,
      status: booking.seats.length ? "selected" : R.isClosed(show.start, now) ? "closed" : "open",
      seats: booking.seats.slice(),
      selectedAt: booking.selectedAt,
      occupied,
      allowedZones: R.allowedZones(booking.count, config, occupied),
      config
    };
  }

  async function request(body) {
    if (isDemo) return demoRequest(body);
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 25000);
    try {
      let response;
      if (body.action === "listShows") {
        const url = new URL(API_URL);
        url.searchParams.set("action", "listShows");
        response = await fetch(url, { signal: controller.signal, cache: "no-store" });
      } else {
        // text/plain 可避免 Apps Script 不支援的 CORS 預檢請求。
        response = await fetch(API_URL, {
          method: "POST",
          headers: { "Content-Type": "text/plain;charset=utf-8" },
          body: JSON.stringify(body),
          signal: controller.signal,
          redirect: "follow",
          cache: "no-store"
        });
      }
      if (!response.ok) throw new Error("HTTP " + response.status);
      return await response.json();
    } finally {
      clearTimeout(timer);
    }
  }

  function setBusy(value) {
    busy = value;
    $("verify-button").disabled = value;
    $("refresh-button").disabled = value;
    $("submit-button").disabled = value;
    $("cancel-button").disabled = value;
    $("reset-demo").disabled = value;
    document.querySelectorAll(".back-button, .demo-presets button").forEach(b => { b.disabled = value; });
    if (session) updateSelection();
  }

  function view(name) {
    updateDemoControls();
    for (const v of ["verify", "seat", "result"]) $(v + "-view").hidden = v !== name;
    const step = name === "verify" ? 1 : name === "seat" ? 2 : 3;
    document.querySelectorAll(".steps li").forEach(li => {
      const n = Number(li.dataset.step);
      li.classList.toggle("done", n < step);
      if (n === step) li.setAttribute("aria-current", "step");
      else li.removeAttribute("aria-current");
    });
    window.scrollTo({ top: 0, behavior: "auto" });
  }

  function zoneOf(seatId) {
    const seat = config.seats.find(s => s.id === seatId);
    return seat ? config.zones.find(z => z.id === seat.zone) : null;
  }
  function seatLabel(id) {
    const seat = config.seats.find(s => s.id === id);
    return seat ? (seat.label || seat.id) : id;
  }
  function seatDescription(id) {
    const zone = zoneOf(id);
    return seatLabel(id) + (zone ? "　" + zone.name + (zone.view === "limited" ? "（視線受限）" : "") : "");
  }

  function currentNow() {
    if (isDemo && session) return demoNow(session.show);
    if (session && session.serverIgnoredCutoff) return R.parseStart(session.show.start) - 24 * 60 * 60 * 1000;
    return Date.now() + clockOffset;
  }

  async function verify(refresh = false) {
    if (busy) return;
    const input = refresh ? credentials : {
      show: $("show").value,
      code: $("code").value.trim().toUpperCase(),
      phoneLast4: $("phone").value.trim()
    };
    message("verify-error", "");
    message("global-error", "");
    if (!input || !input.show || !input.code || !/^\d{4}$/.test(input.phoneLast4)) {
      message("verify-error", "請選擇場次，並輸入入場編號與 4 位數字的手機後四碼。");
      return;
    }
    setBusy(true);
    try {
      const data = await request({ action: "verify", ...input });
      if (!data.ok) {
        if (refresh) message("global-error", data.message);
        else message("verify-error", data.message);
        return;
      }
      credentials = { ...input, show: data.show.key };
      data.serverIgnoredCutoff = data.status === "open" && R.isClosed(data.show.start, data.serverTime ? Date.parse(data.serverTime) : Date.now());
      session = data;
      if (data.config) config = data.config;
      if (data.serverTime) clockOffset = Date.parse(data.serverTime) - Date.now();

      if (data.status === "selected" || data.status === "closed") {
        selected = [];
        renderResult(data);
        return;
      }
      const taken = new Set(data.occupied);
      const before = selected.length;
      selected = refresh ? selected.filter(id => {
        const seat = config.seats.find(s => s.id === id);
        return seat && !taken.has(id) && data.allowedZones.includes(seat.zone);
      }) : [];
      renderSeats();
      if (!refresh) {
        view("seat");
        $("seat-title").focus({ preventScroll: true });
      } else {
        $("selection-message").textContent = before !== selected.length
          ? "部分座位已無法選擇，已從你的選擇中移除，請重新選位。"
          : "已更新座位狀況。";
      }
    } catch (_) {
      message(refresh ? "global-error" : "verify-error", "連線失敗，請檢查網路後再試一次。");
    } finally {
      setBusy(false);
    }
  }

  function place(node, item) {
    node.style.left = item.x + "%";
    node.style.top = item.y + "%";
    if (item.width !== undefined) node.style.width = item.width + "%";
    if (item.height !== undefined) node.style.height = item.height + "%";
  }


  function stageDetail(detail) {
    const node = el("div", "stage-detail");
    if (!detail) return node;
    const ns = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(ns, "svg");
    svg.setAttribute("viewBox", "0 0 48 32");
    svg.setAttribute("aria-hidden", "true");
    const paths = detail.icon === "drums"
      ? ["M3 9h16", "M11 9v19", "M29 7h16", "M37 7v21", "M16 15h17v12H16z", "M16 15c0-4 17-4 17 0s-17 4-17 0", "M20 27l-3 4", "M29 27l3 4"]
      : ["M3 12h29v12H3z", "M10 12v12", "M17 12v12", "M24 12v12", "M36 5h10v23H36z", "M39 11h4", "M39 21h4"];
    for (const d of paths) {
      const p = document.createElementNS(ns, "path");
      p.setAttribute("d", d);
      svg.append(p);
    }
    node.append(svg, el("span", "", detail.label));
    return node;
  }

  function photoButton(zone, className) {
    const button = el("button", className, "看實景照");
    button.type = "button";
    button.dataset.photoZone = zone.id;
    button.setAttribute("aria-label", "看實景照：" + zone.name);
    button.setAttribute("aria-haspopup", "dialog");
    button.addEventListener("click", () => openPhotos(zone));
    return button;
  }

  function openPhotos(zone) {
    $("photo-title").textContent = zone.name;
    $("photo-description").textContent = zone.view === "limited"
      ? "視線受限區：無法完整看到樂團。"
      : "視線完整區：可看到舞台。";
    $("photo-content").replaceChildren(...zone.photos.map(photo => {
      const figure = el("figure");
      const img = el("img");
      img.src = photo.src;
      img.alt = photo.alt || zone.name;
      figure.append(img, el("figcaption", "", photo.caption || ""));
      return figure;
    }));
    $("photo-dialog").showModal();
  }

  const mobileMap = window.matchMedia("(max-width: 759px)");
  let mapZoomed = mobileMap.matches;
  let mapLarge = false;
  let mapInitialized = false;

  function mapMinWidth() {
    if (!mapZoomed) return config.canvas.minWidth || 0;
    if (mapLarge) return 2000;
    return mobileMap.matches
      ? (config.canvas.mobileWidth || config.canvas.zoomWidth || 680)
      : (config.canvas.zoomWidth || 680);
  }

  function applyMapZoom() {
    const map = $("seat-map");
    map.style.minWidth = mapMinWidth() + "px";
    map.classList.toggle("zoomed", mapZoomed);
    const button = $("map-zoom");
    button.textContent = mapZoomed ? "顯示完整平面圖" : "放大座位圖";
    button.setAttribute("aria-pressed", String(mapZoomed));
    $("map-zoom-hint").textContent = mapZoomed ? "可左右滑動查看其他區域" : "目前顯示完整平面圖";
    const more = $("map-zoom-more");
    more.textContent = mapLarge ? "縮小" : "再放大";
    more.hidden = !mapZoomed;
  }

  function centerMapOn(zoneId) {
    const scroller = $("map-scroll");
    const map = $("seat-map");
    const seats = config.seats.filter(s => s.zone === zoneId);
    if (!seats.length) return;
    const xs = seats.map(s => s.x);
    const center = (Math.min(...xs) + Math.max(...xs)) / 2;
    if (zoneId === "banquette" || zoneId === "rear") {
      scroller.scrollLeft = scroller.scrollWidth - scroller.clientWidth;
    } else if (zoneId === "bar" || zoneId === "corner") {
      scroller.scrollLeft = 0;
    } else {
      scroller.scrollLeft = Math.max(0, map.offsetWidth * center / 100 - scroller.clientWidth / 2);
    }
  }

  function renderMap() {
    const map = $("seat-map");
    const scroller = $("map-scroll");
    const previousScroll = scroller.scrollLeft;
    const focused = document.activeElement && document.activeElement.dataset ? document.activeElement.dataset.seat : null;
    map.replaceChildren();
    map.style.aspectRatio = String(config.canvas.aspectRatio);
    applyMapZoom();

    const isFloorplan = config.canvas.backgroundMode === "floorplan" && config.canvas.backgroundImage;
    map.classList.toggle("svg-floorplan", Boolean(isFloorplan));
    if (isFloorplan) {
      const bg = el("img", "floorplan-svg");
      bg.src = config.canvas.backgroundImage;
      bg.alt = "rizy 雙翼空間平面圖，中央為樓梯井，舞台位於右翼上方";
      bg.draggable = false;
      map.append(bg);
      for (const zone of config.zones) {
        if (zone.photoButton && zone.photos && zone.photos.length) {
          const button = photoButton(zone, "floorplan-photo-button");
          place(button, zone.photoButton);
          map.append(button);
        }
      }
    } else {
      if (config.canvas.backgroundImage) {
        const bg = el("img", "map-background");
        bg.src = config.canvas.backgroundImage;
        bg.alt = "";
        map.append(bg);
      }
      for (const zone of config.zones) {
        for (const areaConfig of [zone.area, ...(zone.extraAreas || [])].filter(Boolean)) {
          const area = el("div", "zone-area " + (zone.view === "limited" ? "limited" : "full-view"));
          place(area, areaConfig);
          area.setAttribute("aria-hidden", "true");
          map.append(area);
        }
        if (zone.label) {
          const label = el("div", "zone-label");
          place(label, zone.label);
          label.append(el("span", "zone-label-name", zone.shortName || zone.name));
          map.append(label);
        }
      }
      const stage = el("div", "stage");
      place(stage, config.stage);
      stage.append(el("strong", "", config.stage.label || "舞台"));
      map.append(stage);
      for (const table of config.tables) {
        const node = el("div", "table table-" + (table.shape || "rect"));
        place(node, table);
        node.style.transform = "translate(-50%, -50%) rotate(" + (Number(table.rotation) || 0) + "deg)";
        node.setAttribute("aria-hidden", "true");
        map.append(node);
      }
    }

    const taken = new Set(session.occupied);
    for (const seat of config.seats) {
      let state = "available";
      if (taken.has(seat.id)) state = "taken";
      else if (selected.includes(seat.id)) state = "selected";
      else if (!session.allowedZones.includes(seat.zone)) state = "unavailable";

      const names = { available: "可選", selected: "已選", taken: "已售出", unavailable: "不適用本票種" };
      const zone = config.zones.find(z => z.id === seat.zone);
      const table = config.tables.find(t => t.id === seat.table);
      const button = el("button", "seat " + state + (seat.type ? " seat-" + seat.type : ""));
      button.type = "button";
      button.dataset.seat = seat.id;
      place(button, {
        x: seat.x, y: seat.y,
        width: seat.width || config.canvas.seatWidth,
        height: seat.height || config.canvas.seatHeight
      });
      button.append(el("span", "seat-label", seat.label || seat.id));
      const seatTypes = {
        "banquette": "長沙發座位",
        "teal-chair": "藍色絨布椅",
        "chair": "座椅",
        "green-bench": "綠色雙人長椅",
        "mustard-armchair": "黃色單人沙發",
        "bar-stool": "吧台高腳椅"
      };
      const description = (seat.label || seat.id) + "，" + (zone ? zone.name : "") +
        (seatTypes[seat.type] ? seatTypes[seat.type] + "，" : "") +
        (table ? "，" + table.label : "") + "，" +
        (zone && zone.view === "limited" ? "視線受限，" : "視線完整，") + names[state];
      button.setAttribute("aria-label", description);
      button.setAttribute("aria-pressed", String(state === "selected"));
      button.title = description;
      button.disabled = state === "taken" || state === "unavailable";
      button.addEventListener("click", () => toggleSeat(seat.id));
      map.append(button);
      if (focused === seat.id && !button.disabled) button.focus({ preventScroll: true });
    }
    scroller.scrollLeft = previousScroll;
    if (!mapInitialized) {
      mapInitialized = true;
      requestAnimationFrame(() => {
        const first = session && session.allowedZones[0];
        if (first && mapZoomed) centerMapOn(first);
      });
    }
  }

  function renderSeats() {
    $("seat-show").textContent = session.show.label;
    $("summary-code").textContent = session.guest.code;
    $("summary-name").textContent = session.guest.name;
    $("summary-tickets").textContent = session.ticketCount + " 張";
    $("summary-cutoff").textContent = session.serverIgnoredCutoff ? "12 月實測期間暫停截止" : formatTime(R.cutoff(session.show.start));

    let notice;
    if (session.ticketCount === 1) {
      notice = session.allowedZones.includes("bar")
        ? "你購買了 1 張票，請選擇 1 個吧台座位。① 吧台區（7 席）為視線受限・單人專屬，無法完整看到樂團。"
        : "吧台區已滿，單人入場現在可選擇② 黃色沙發角落區（10 席）。此區視線受限，無法完整看到樂團。";
    } else {
      notice = "你購買了 " + session.ticketCount + " 張票，請選擇 " + session.ticketCount +
        " 個座位。可選" + config.zones.filter(z => session.allowedZones.includes(z.id)).map(z => z.shortName || z.name).join("、") + "；吧台區保留給單人入場。";
    }
    const available = config.seats.filter(s => session.allowedZones.includes(s.zone) && !session.occupied.includes(s.id)).length;
    if (available < session.ticketCount) notice += " 目前適用座位不足，請聯絡 MileSpace 協助安排。";
    $("rule-notice").textContent = notice;
    $("selection-message").textContent = "";

    $("map-note").textContent = config.provisional
      ? "目前為示意座位圖，實際桌椅位置將依 rizy 場地配置更新。"
      : "共 " + config.seats.length + " 席。點選座位即可選取，再點一次可取消。";

    const list = $("zone-list");
    list.replaceChildren();
    for (const zone of config.zones) {
      const seats = config.seats.filter(s => s.zone === zone.id);
      const free = seats.filter(s => !session.occupied.includes(s.id)).length;
      const li = el("li");
      const title = el("span", "zone-list-name", zone.name);
      const badge = el("span", "zone-view", zone.description || (zone.view === "limited" ? "視線受限" : "視線完整"));
      const count = el("span", "zone-count", session.allowedZones.includes(zone.id) ? "剩 " + free + " / " + seats.length + " 席" : "不適用本票種");
      li.append(title, badge, count);
      if (zone.photos && zone.photos.length) {
        const preview = photoButton(zone, "zone-photo-preview");
        preview.replaceChildren();
        const img = el("img");
        img.src = zone.photos[0].src;
        img.alt = "";
        img.loading = "lazy";
        img.width = 48;
        img.height = 48;
        preview.append(img, el("span", "", "看實景照"));
        li.append(preview);
      }
      list.append(li);
    }
    $("map-zone-nav").replaceChildren(...config.zones.map(zone => {
      const button = el("button", "map-zone-jump", zone.name);
      button.type = "button";
      button.addEventListener("click", () => {
        if (!mapZoomed) {
          mapZoomed = true;
          applyMapZoom();
        }
        centerMapOn(zone.id);
        const seats = config.seats.filter(s => s.zone === zone.id);
        const ys = seats.map(s => s.y);
        const map = $("seat-map");
        const rect = map.getBoundingClientRect();
        const y = window.scrollY + rect.top + map.offsetHeight * ((Math.min(...ys) + Math.max(...ys)) / 200);
        window.scrollTo({ top: Math.max(0, y - window.innerHeight / 2), behavior: "auto" });
      });
      return button;
    }));

    $("area-legend").replaceChildren(...(config.areaLegend || []).map(item => {
      const li = el("li");
      const swatch = el("span", "area-legend-swatch");
      swatch.style.background = item.color;
      li.append(swatch, el("span", "", item.text));
      return li;
    }));

    renderMap();
    updateSelection();
  }

  function toggleSeat(id) {
    if (busy || !session || session.status !== "open") return;
    if (R.isClosed(session.show.start, currentNow())) {
      showClosed();
      return;
    }
    $("selection-message").textContent = "";
    if (selected.includes(id)) {
      selected = selected.filter(s => s !== id);
    } else {
      const seat = config.seats.find(s => s.id === id);
      if (!seat || session.occupied.includes(id) || !session.allowedZones.includes(seat.zone)) return;
      if (session.ticketCount === 1) selected = [id];
      else if (selected.length >= session.ticketCount) {
        $("selection-message").textContent = "已選滿 " + session.ticketCount + " 席，如要更換，請先取消一個座位。";
        return;
      } else selected.push(id);
    }
    renderMap();
    updateSelection();
  }

  function updateSelection() {
    if (!session) return;
    $("selection-count").textContent = "已選 " + selected.length + " / " + session.ticketCount + " 席";
    const list = $("selected-list");
    list.replaceChildren();
    if (!selected.length) list.append(el("li", "empty", "尚未選擇座位"));
    for (const id of selected) {
      const li = el("li");
      const button = el("button", "selected-chip");
      button.type = "button";
      button.append(el("span", "", seatDescription(id)), el("span", "remove", "取消"));
      button.setAttribute("aria-label", "取消座位 " + seatLabel(id));
      button.disabled = busy;
      button.addEventListener("click", () => toggleSeat(id));
      li.append(button);
      list.append(li);
    }
    $("confirm-button").disabled = busy || selected.length !== session.ticketCount;
    $("mobile-selection-count").textContent = $("selection-count").textContent;
    $("mobile-confirm-button").disabled = $("confirm-button").disabled;
  }

  function openConfirm() {
    if (busy || !session || selected.length !== session.ticketCount) return;
    if (R.isClosed(session.show.start, currentNow())) {
      showClosed();
      return;
    }
    $("dialog-show").textContent = session.show.label;
    $("dialog-seats").replaceChildren(...selected.map(id => el("li", "", seatDescription(id))));
    $("dialog-limited").hidden = !selected.some(id => {
      const z = zoneOf(id);
      return z && z.view === "limited";
    });
    message("dialog-error", "");
    $("submit-button").hidden = false;
    $("cancel-button").textContent = "再想想";
    $("confirm-dialog").showModal();
  }

  async function submit() {
    if (busy || !session) return;
    setBusy(true);
    message("dialog-error", "");
    let refreshAfter = false;
    try {
      const data = await request({ action: "submitSeats", ...credentials, seats: selected.slice() });
      if (data.ok) {
        $("confirm-dialog").close();
        session = { ...session, ...data, status: "selected" };
        selected = [];
        renderResult(session);
        return;
      }
      if (data.code === "CUTOFF") {
        $("confirm-dialog").close();
        showClosed();
        return;
      }
      if (data.code === "ALREADY_SELECTED") {
        $("confirm-dialog").close();
        refreshAfter = true;
        return;
      }
      if (Array.isArray(data.occupied)) {
        session.occupied = data.occupied;
        session.allowedZones = data.allowedZones || R.allowedZones(session.ticketCount, config, data.occupied);
        selected = selected.filter(id => {
          const seat = config.seats.find(s => s.id === id);
          return seat && !session.occupied.includes(id) && session.allowedZones.includes(seat.zone);
        });
        renderSeats();
        $("selection-message").textContent = data.message;
        $("confirm-dialog").close();
        return;
      }
      message("dialog-error", data.message || "無法送出，請重新驗證後再試。");
      if (data.code === "SERVER_ERROR") markUncertain();
    } catch (_) {
      markUncertain();
    } finally {
      setBusy(false);
      if (refreshAfter) verify(true);
    }
  }

  function markUncertain() {
    message("dialog-error", "暫時無法確認是否送出成功。請返回驗證，重新查詢這筆訂單的選位狀態。");
    $("submit-button").hidden = true;
    $("cancel-button").textContent = "返回驗證";
    $("confirm-dialog").dataset.uncertain = "1";
  }

  function closeDialog() {
    if (busy) return;
    const uncertain = $("confirm-dialog").dataset.uncertain === "1";
    delete $("confirm-dialog").dataset.uncertain;
    $("confirm-dialog").close();
    if (uncertain) back();
  }

  function showClosed() {
    if (!session) return;
    selected = [];
    session.status = "closed";
    renderResult(session);
  }

  function renderResult(data) {
    const closed = data.status === "closed";
    $("result-mark").textContent = closed ? "…" : "✓";
    $("result-mark").classList.toggle("closed", closed);
    $("result-title").textContent = closed ? "線上選位已截止" : "座位已鎖定";
    $("result-description").textContent = closed
      ? "線上選位於開演前 3 小時截止。請於入場時向現場人員出示入場編號，由現場人員安排座位。"
      : "請保留這份座位資訊，入場時向現場人員出示入場編號。座位送出後無法修改。";

    const seats = $("receipt-seats");
    seats.replaceChildren();
    seats.hidden = closed;
    if (!closed) {
      for (const id of data.seats) {
        const item = el("div", "receipt-seat");
        const zone = zoneOf(id);
        const seat = config.seats.find(s => s.id === id);
        const table = seat && config.tables.find(t => t.id === seat.table);
        item.append(el("strong", "", seatLabel(id)));
        item.append(el("span", "", zone ? zone.name : ""));
        if (table) item.append(el("span", "small muted", table.label));
        if (zone && zone.view === "limited") item.append(el("span", "small", "視線受限"));
        seats.append(item);
      }
    }
    const details = [
      ["演出場次", data.show.label],
      ["開演時間", formatTime(data.show.start)],
      ["入場編號", data.guest.code],
      ["姓名", data.guest.name],
      ["票數", data.ticketCount ? data.ticketCount + " 張" : "—"]
    ];
    if (!closed) details.push(["選位時間", formatTime(data.selectedAt)]);
    else details.push(["選位截止", formatTime(R.cutoff(data.show.start))]);
    $("receipt-details").replaceChildren(...details.map(([k, v]) => {
      const row = el("div");
      row.append(el("dt", "", k), el("dd", "", v));
      return row;
    }));
    view("result");
    if (closed) {
      document.querySelectorAll(".steps li").forEach(li => {
        li.classList.remove("done");
        li.removeAttribute("aria-current");
      });
    }
    $("result-title").focus({ preventScroll: true });
  }

  function back() {
    if (busy) return;
    mapInitialized = false;
    session = null;
    credentials = null;
    selected = [];
    $("phone").value = "";
    message("global-error", "");
    message("verify-error", "");
    view("verify");
  }

  function renderPresets() {
    $("demo-presets").replaceChildren(...presets.map(p => {
      const b = el("button", "preset");
      b.type = "button";
      b.dataset.preset = p.code;
      b.append(el("strong", "", p.code), el("span", "preset-description", p.name + "｜" + p.description), el("span", "preset-phone", p.phone));
      b.setAttribute("aria-label", p.code + "，" + p.name + "，手機後四碼 " + p.phone + "，" + p.description);
      b.addEventListener("click", () => {
        if (busy) return;
        if (!$("show").value) $("show").value = demoShows[0].key;
        if (p.code === "A03") $("show").value = "demo-bar-full";
        if (p.code === "A05") $("show").value = "demo-closed";
        updateDemoControls();
        $("code").value = p.code;
        $("phone").value = p.phone;
        verify();
      });
      return b;
    }));
  }

  function activeShowKey() {
    return (session && session.show && session.show.key) || $("show").value || demoShows[0].key;
  }

  function updateDemoControls() {
    if (!isDemo) {
      const key = (session && session.show && session.show.key) || $("show").value;
      document.querySelectorAll(".staff-link").forEach(a => {
        a.href = "./staff.html" + (key ? "?show=" + encodeURIComponent(key) : "");
      });
      return;
    }
    const key = activeShowKey();
    const show = D.findShow(key) || demoShows[0];
    document.querySelectorAll(".staff-link").forEach(a => {
      a.href = "./staff.html?demo=1&show=" + encodeURIComponent(show.key);
    });
    const state = D.load();
    demo = state;
    const selectedShow = D.findShow($("show").value) || demoShows[0];
    const info = selectedShow.simulation
      ? "此場次為模擬情境，使用虛構測試訂單。"
      : "實際報名規模：" + selectedShow.scale + "。下方為獨立的虛構測試訂單，各場次分開儲存。";
    $("demo-show-info").textContent = info;
    $("simulate-cutoff").checked = selectedShow.simulation === "closed" || Boolean(state.closedShows[selectedShow.key]);
    $("simulate-cutoff").disabled = selectedShow.simulation === "closed";
  }

  async function init() {
    $("demo-banner").hidden = !isDemo;
    $("demo-panel").hidden = !isDemo;
    $("verify-button").disabled = true;
    try {
      if (location.protocol === "file:") {
        config = window.MileSpaceSeatConfig;
      } else {
        const response = await fetch("./seats-config.json?v=20261227live1", { cache: "no-store" });
        if (!response.ok) throw new Error("無法載入座位設定");
        config = await response.json();
      }
      if (isDemo) {
        loadDemo();
        renderPresets();
      }
      const data = await request({ action: "listShows" });
      if (!data.ok) throw new Error(data.message || "無法載入場次");
      shows = data.shows || [];
      const select = $("show");
      select.replaceChildren();
      const placeholder = el("option", "", shows.length ? "請選擇演出場次" : "目前沒有可選位的場次");
      placeholder.value = "";
      select.append(placeholder);
      for (const show of shows) {
        const option = el("option", "", show.label);
        option.value = show.key;
        select.append(option);
      }
      const requested = params.get("show");
      if (requested) {
        const match = shows.find(s => s.key === requested || s.label === requested);
        if (match) select.value = match.key;
        else if (!isDemo) {
          // 後端也接受 SHOW_SCHEDULES 中設定的 aliases。
          const alias = el("option", "", requested);
          alias.value = requested;
          select.append(alias);
          select.value = requested;
        } else {
          message("verify-error", "找不到連結指定的示範場次，請重新選擇場次。");
        }
      } else if (shows.length === 1) {
        select.value = shows[0].key;
      } else if (isDemo && shows.length) {
        select.value = shows[0].key;
      }
      document.querySelectorAll(".staff-link").forEach(a => { a.hidden = false; });
      $("demo-show-controls").hidden = !isDemo;
      updateDemoControls();
      $("verify-button").disabled = !shows.length;
    } catch (_) {
      message("global-error", "無法載入選位頁面，請重新整理或聯絡 MileSpace。");
    }
  }

  $("verify-form").addEventListener("submit", e => { e.preventDefault(); verify(); });
  $("phone").addEventListener("input", () => {
    $("phone").value = $("phone").value.normalize("NFKC").replace(/\D/g, "").slice(0, 4);
  });
  $("photo-close").addEventListener("click", () => $("photo-dialog").close());
  $("photo-dialog").addEventListener("click", e => {
    if (e.target === $("photo-dialog")) {
      const rect = $("photo-dialog").getBoundingClientRect();
      if (e.clientX < rect.left || e.clientX > rect.right || e.clientY < rect.top || e.clientY > rect.bottom) $("photo-dialog").close();
    }
  });
  function changeMapZoom(zoomed, large) {
    const scroller = $("map-scroll");
    const map = $("seat-map");
    const center = map.offsetWidth ? (scroller.scrollLeft + scroller.clientWidth / 2) / map.offsetWidth : 0.5;
    mapZoomed = zoomed;
    mapLarge = large;
    applyMapZoom();
    scroller.scrollLeft = zoomed ? Math.max(0, center * map.offsetWidth - scroller.clientWidth / 2) : 0;
  }

  $("map-zoom").addEventListener("click", () => changeMapZoom(!mapZoomed, false));
  $("map-zoom-more").addEventListener("click", () => changeMapZoom(true, !mapLarge));

  mobileMap.addEventListener("change", () => {
    mapZoomed = mobileMap.matches;
    mapLarge = false;
    if (config && session) applyMapZoom();
  });

  $("confirm-button").addEventListener("click", openConfirm);
  $("mobile-confirm-button").addEventListener("click", openConfirm);
  $("refresh-button").addEventListener("click", () => verify(true));
  $("submit-button").addEventListener("click", submit);
  $("cancel-button").addEventListener("click", closeDialog);
  $("confirm-dialog").addEventListener("cancel", e => { e.preventDefault(); closeDialog(); });
  document.querySelectorAll(".back-button").forEach(b => b.addEventListener("click", back));
  $("reset-demo").addEventListener("click", () => {
    if (!isDemo || busy) return;
    if (!window.confirm("要重設所有場次的測試選位嗎？前台與工作人員後台都會恢復初始資料。")) return;
    D.reset();
    demo = D.load();
    back();
    $("verify-form").reset();
    $("show").value = demoShows[0].key;
    updateDemoControls();
  });

  $("show").addEventListener("change", updateDemoControls);
  $("simulate-cutoff").addEventListener("change", () => {
    if (!isDemo || busy) return;
    const show = D.findShow($("show").value);
    if (!show || show.simulation === "closed") return;
    demo = D.load();
    demo.closedShows[show.key] = $("simulate-cutoff").checked;
    saveDemo();
    updateDemoControls();
  });

  function syncDemoView() {
    if (!isDemo || !config) return;
    demo = D.load();
    updateDemoControls();
    if (!session || !credentials) return;
    if (busy) {
      setTimeout(syncDemoView, 200);
      return;
    }
    const data = demoRequest({ action: "verify", ...credentials });
    if (!data.ok) return;
    session = data;
    if (data.status === "selected" || data.status === "closed") {
      selected = [];
      if ($("confirm-dialog").open) $("confirm-dialog").close();
      if ($("result-view").hidden) {
        renderResult(data);
      } else {
        const y = window.scrollY;
        renderResult(data);
        window.scrollTo({ top: y, behavior: "auto" });
      }
      return;
    }
    const wasResult = !$("result-view").hidden;
    selected = selected.filter(id => {
      const seat = config.seats.find(s => s.id === id);
      return seat && !data.occupied.includes(id) && data.allowedZones.includes(seat.zone);
    });
    renderSeats();
    if (wasResult) view("seat");
    $("selection-message").textContent = "座位狀況已更新。";
  }
  window.addEventListener("storage", e => {
    if (e.key === STORAGE_KEY || e.key === null) syncDemoView();
  });
  window.addEventListener("pageshow", e => { if (e.persisted) syncDemoView(); });
  window.addEventListener("focus", syncDemoView);

  setInterval(() => {
    if (!session || session.status !== "open" || busy) return;
    if (R.isClosed(session.show.start, currentNow())) {
      if ($("confirm-dialog").open) $("confirm-dialog").close();
      showClosed();
    }
  }, 1000);

  init();
})();
