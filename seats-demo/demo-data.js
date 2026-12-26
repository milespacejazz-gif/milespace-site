/* 12 月試用資料：場次名稱來自報名表，訂單全部為虛構測試資料。 */
(function (root) {
  "use strict";
  var STORAGE_KEY = "milespace-rizy-seats-demo-dec2026-v1";
  var shows = [
    { key: "2026-12-04", label: "12/04 (五) 21:30-23:30｜郭馬克Minority 少數族群爵士四重奏 ft.Andy", start: "2026-12-04T21:30:00+08:00", scale: "約 5 筆報名、5 張票" },
    { key: "2026-12-11", label: "12/11 (五) 21:00-23:00｜席琳/爵士特調", start: "2026-12-11T21:00:00+08:00", scale: "約 11 筆報名、17 張票" },
    { key: "2026-12-18", label: "12/18 (五) 21:00-23:00｜張昌傑無國界四重奏", start: "2026-12-18T21:00:00+08:00", scale: "約 10 筆報名、19 張票" },
    { key: "2026-12-25", label: "12/25 (五) 21:00-23:00｜谷莉姎聖誕爵之夜", start: "2026-12-25T21:00:00+08:00", scale: "約 18 筆報名、40 張票" },
    { key: "2026-12-26", label: "12/26 （六）jam session", start: "2026-12-26T21:00:00+08:00", scale: "約 17 筆報名、31 張票" },
    { key: "demo-bar-full", label: "模擬場次：吧台已滿（單人改選角落區）", start: "2026-12-18T21:00:00+08:00", simulation: "bar-full" },
    { key: "demo-closed", label: "模擬場次：已過開演前 3 小時截止", start: "2026-12-18T21:00:00+08:00", simulation: "closed" }
  ];
  var presets = [
    { code: "A01", phone: "1111", count: 1, name: "林小姐", description: "1 張票，只能選吧台" },
    { code: "A02", phone: "2222", count: 2, name: "陳先生", description: "2 張票，可選主區與角落區" },
    { code: "A03", phone: "3333", count: 1, name: "王先生", description: "1 張票，測試吧台已滿" },
    { code: "A04", phone: "4444", count: 2, name: "張小姐", description: "2 張票，已完成選位" },
    { code: "A05", phone: "5555", count: 2, name: "李先生", description: "2 張票，測試選位截止" },
    { code: "A06", phone: "6666", count: 3, name: "黃小姐", description: "3 張票，可選主區與角落區" },
    { code: "A07", phone: "7777", count: 2, name: "周先生", description: "2 張票，待現場安排" },
    { code: "A08", phone: "8888", count: 1, name: "方小姐", description: "1 張票，只能選吧台" }
  ];
  var extras = [
    { name: "劉小姐", seats: ["BAR1"] },
    { name: "蔡先生", seats: ["S1", "S2"] },
    { name: "許小姐", seats: ["C1", "C2"] },
    { name: "鄭先生", seats: ["BAR2"] },
    { name: "謝小姐", seats: ["W4", "W5", "W6"] },
    { name: "郭先生", seats: ["B1", "B2"] },
    { name: "楊小姐", seats: ["S4", "S5", "S6"] },
    { name: "石先生", seats: ["C3", "C4"] },
    { name: "賴小姐", seats: ["S7", "S8"] },
    { name: "徐先生", seats: ["BAR3"] }
  ];
  var extraCounts = {
    "2026-12-04": 1,
    "2026-12-11": 3,
    "2026-12-18": 4,
    "2026-12-25": 10,
    "2026-12-26": 7,
    "demo-bar-full": 3,
    "demo-closed": 4
  };
  var memory = null;

  function initial() {
    var bookings = [];
    shows.forEach(function (show) {
      var selectedAt = new Date(Date.parse(show.start) - 24 * 3600000).toISOString();
      presets.forEach(function (p) {
        bookings.push({
          code: p.code, phone: p.phone, show: show.key, count: p.count, name: p.name,
          payment: "ok", seats: p.code === "A04" ? ["W1", "W2"] : [],
          selectedAt: p.code === "A04" ? selectedAt : "", assignedBy: p.code === "A04" ? "guest" : ""
        });
      });
      function add(name, seats) {
        var n = bookings.filter(function (b) { return b.show === show.key && b.code.charAt(0) === "D"; }).length + 1;
        bookings.push({
          code: "D" + String(n).padStart(2, "0"), show: show.key, count: seats.length,
          name: name, payment: "ok", seats: seats.slice(), selectedAt: selectedAt, assignedBy: "guest"
        });
      }
      extras.slice(0, extraCounts[show.key]).forEach(function (e) {
        if (show.simulation === "bar-full" && e.seats[0].indexOf("BAR") === 0) return;
        add(e.name, e.seats);
      });
      if (show.simulation === "bar-full") {
        ["趙小姐", "廖先生", "白小姐", "江先生", "何小姐", "蕭先生", "潘小姐"].forEach(function (name, i) {
          add(name, ["BAR" + (i + 1)]);
        });
      }
    });
    return { version: 1, bookings: bookings, occupied: {}, closedShows: {} };
  }

  function valid(s) {
    return s && s.version === 1 && Array.isArray(s.bookings) && s.bookings.every(function (b) {
      return b && Array.isArray(b.seats);
    });
  }
  function load() {
    try {
      var raw = root.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        var parsed = JSON.parse(raw);
        if (valid(parsed)) {
          parsed.occupied = parsed.occupied || {};
          parsed.closedShows = parsed.closedShows || {};
          memory = parsed;
          return memory;
        }
      }
      memory = initial();
      root.localStorage.setItem(STORAGE_KEY, JSON.stringify(memory));
    } catch (_) {
      if (!valid(memory)) memory = initial();
    }
    return memory;
  }
  function save(state) {
    memory = state;
    if (typeof module !== "undefined" && module.exports && !root.localStorage) return true;
    try {
      root.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      return true;
    } catch (_) {
      return false;
    }
  }
  function reset() {
    memory = initial();
    return save(memory);
  }
  function findShow(key) {
    return shows.find(function (s) { return s.key === key || s.label === key; });
  }
  function occupied(state, key, excludeCode) {
    var ids = (state.occupied && state.occupied[key] || []).slice();
    state.bookings.forEach(function (b) {
      if (b.show === key && b.code !== excludeCode) ids = ids.concat(b.seats);
    });
    return Array.from(new Set(ids));
  }
  function now(state, show) {
    var start = Date.parse(show.start);
    if (show.simulation === "closed" || (state.closedShows && state.closedShows[show.key])) return start - 3 * 3600000;
    return start - 24 * 3600000;
  }
  function fail(code, message) { return { ok: false, code: code, message: message }; }

  function assign(config, key, code, seats) {
    var state = load();
    var b = state.bookings.find(function (x) { return x.show === key && x.code === code; });
    if (!b) return fail("NOT_FOUND", "找不到這筆訂單。");
    if (b.seats.length) return fail("ALREADY_SELECTED", "這筆訂單已有座位，請先釋放座位再重新安排。");
    if (b.payment !== "ok") return fail("PAYMENT_UNCONFIRMED", "這筆訂單尚未確認付款。");
    if (!Array.isArray(seats) || seats.length !== b.count) return fail("INVALID_COUNT", "請選擇剛好 " + b.count + " 個座位。");
    if (new Set(seats).size !== seats.length) return fail("DUPLICATE_SEAT", "不能重複選擇同一個座位。");
    var taken = occupied(state, key);
    for (var i = 0; i < seats.length; i++) {
      if (!config.seats.some(function (s) { return s.id === seats[i]; })) return fail("INVALID_SEAT", "找不到座位 " + seats[i] + "。");
      if (taken.indexOf(seats[i]) !== -1) return fail("SEAT_TAKEN", "座位 " + seats[i] + " 已被選走，請重新選擇。");
    }
    b.seats = seats.slice();
    b.selectedAt = new Date().toISOString();
    b.assignedBy = "staff";
    if (!save(state)) return fail("STORAGE", "無法儲存至瀏覽器，請確認瀏覽器允許使用本機儲存空間。");
    return { ok: true, booking: b };
  }
  function release(key, code) {
    var state = load();
    var b = state.bookings.find(function (x) { return x.show === key && x.code === code; });
    if (!b) return fail("NOT_FOUND", "找不到這筆訂單。");
    b.seats = [];
    b.selectedAt = "";
    b.assignedBy = "";
    if (!save(state)) return fail("STORAGE", "無法儲存至瀏覽器，請確認瀏覽器允許使用本機儲存空間。");
    return { ok: true, booking: b };
  }
  var api = {
    STORAGE_KEY: STORAGE_KEY, shows: shows, presets: presets,
    initial: initial, load: load, save: save, reset: reset,
    findShow: findShow, occupied: occupied, now: now, assign: assign, release: release
  };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.MileSpaceDemo = api;
})(typeof window !== "undefined" ? window : globalThis);
