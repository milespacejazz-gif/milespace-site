/* 前端與 Apps Script 共用規則。修改後執行 node sync-config.mjs。 */
(function (root) {
  // BEGIN SHARED RULES
  var MileSpaceRules = (function () {
    var CUTOFF_MS = 3 * 60 * 60 * 1000;

    function fail(code, message) {
      return { ok: false, code: code, message: message };
    }
    function parseStart(value) {
      if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d{1,3})?)?(?:Z|[+-]\d{2}:\d{2})$/.test(value)) return NaN;
      return Date.parse(value);
    }
    function cutoff(start) {
      return parseStart(start) - CUTOFF_MS;
    }
    function isClosed(start, now) {
      var end = cutoff(start);
      return !isFinite(end) || !isFinite(now) || now >= end;
    }
    function allowedZones(ticketCount, config, occupied) {
      var taken = new Set(occupied || []);
      if (!Number.isInteger(ticketCount) || ticketCount < 1) return [];
      if (ticketCount === 1) {
        var bar = config.seats.filter(function (s) { return s.zone === "bar"; });
        var free = bar.some(function (s) { return !taken.has(s.id); });
        return free ? ["bar"] : ["corner"];
      }
      return ["stage_left", "banquette", "rear", "corner"];
    }
    function validate(input) {
      var config = input.config;
      var count = input.ticketCount;
      var selected = input.seats;
      var occupied = input.occupied || [];
      if (input.existingSeats) return fail("ALREADY_SELECTED", "這筆訂單已完成選位，送出後無法修改。");
      if (!isFinite(parseStart(input.start))) return fail("CONFIG_ERROR", "此場次尚未設定正確的開演時間，請聯絡 MileSpace。");
      if (isClosed(input.start, input.now)) return fail("CUTOFF", "選位已於開演前 3 小時截止，座位將由現場人員安排。");
      if (!Number.isInteger(count) || count < 1) return fail("INVALID_TICKETS", "票數資料有誤，請聯絡 MileSpace。");
      if (!Array.isArray(selected) || selected.length !== count) return fail("INVALID_COUNT", "請選擇剛好 " + count + " 個座位。");
      var seen = new Set();
      var taken = new Set(occupied);
      var zones = allowedZones(count, config, occupied);
      for (var i = 0; i < selected.length; i++) {
        var id = selected[i];
        if (typeof id !== "string") return fail("INVALID_SEAT", "座位資料格式不正確。");
        if (seen.has(id)) return fail("DUPLICATE_SEAT", "不能重複選擇同一個座位。");
        seen.add(id);
        var seat = config.seats.find(function (s) { return s.id === id; });
        if (!seat) return fail("INVALID_SEAT", "找不到座位 " + id + "。");
        if (taken.has(id)) return fail("SEAT_TAKEN", "座位 " + id + " 已被選走，請重新選擇。");
        if (zones.indexOf(seat.zone) === -1) {
          var msg = count > 1
            ? "兩人以上可選擇主區或角落區，吧台區保留給單人購票者。"
            : zones[0] === "bar"
              ? "單人購票請選擇吧台區。"
              : "吧台區已滿，單人購票請選擇角落區。";
          return fail("ZONE_NOT_ALLOWED", msg);
        }
      }
      return { ok: true };
    }
    return {
      parseStart: parseStart,
      cutoff: cutoff,
      isClosed: isClosed,
      allowedZones: allowedZones,
      validate: validate
    };
  })();
  // END SHARED RULES
  if (typeof module !== "undefined" && module.exports) module.exports = MileSpaceRules;
  else root.MileSpaceRules = MileSpaceRules;
})(typeof globalThis !== "undefined" ? globalThis : this);
