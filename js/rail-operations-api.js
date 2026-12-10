/* Input and date rules shared by the search form and its server endpoint. */
(function () {
  "use strict";
  const hosted = "https://zhongguo-railway-atlas.paces-linking-6r.chatgpt.site";
  function today(now = new Date()) {
    return new Date(now.getTime() + 8 * 3600000).toISOString().slice(0, 10);
  }
  function parse(raw) {
    if (typeof raw !== "string" || raw.length > 45) return null;
    const query = raw.normalize("NFKC").trim().toUpperCase().replace(/[\s‐‑–—-]/g, "");
    if (/^0?[A-Z]\d{1,4}$/.test(query)) return {kind: "train", query};
    if (/^\d{4}$/.test(query) || /^(?:[A-Z]{1,6}[A-Z0-9]{1,15}|\d{1,3}[A-Z][A-Z0-9]{0,7})\d{4}$/.test(query)) {
      return {kind: "unit", query};
    }
    return null;
  }
  function error(code, message) {
    return Object.assign(new Error(message), {code});
  }
  async function lookup({query, date = today(), signal}) {
    const parsed = parse(query);
    if (!parsed) throw error("invalid", "请输入车次号、完整车组号或四位车组号。");
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw error("invalid", "请选择有效的观测日期。");
    const origin = location.hostname === "luhangyu508.github.io" ? hosted : location.origin;
    const url = new URL("/api/rail-operations", origin);
    // Always send the canonical value returned by parse; do not leak raw spaces,
    // full-width characters, lowercase letters or hyphen variants to the API.
    url.searchParams.set("q", parsed.query);
    url.searchParams.set("date", date);
    const controller = new AbortController();
    function abort() { controller.abort(); }
    signal?.addEventListener("abort", abort, {once: true});
    if (signal?.aborted) abort();
    const timeout = setTimeout(abort, 24000);
    try {
      const response = await fetch(url, {signal: controller.signal, credentials: "omit"});
      const result = await response.json();
      if (!response.ok) {
        throw error(result.code || "unavailable", result.message || "暂时无法查询运用记录，请稍后重试。");
      }
      if (!Array.isArray(result.records) || result.date !== date) {
        throw error("unavailable", "运用记录服务返回的数据格式有误，请稍后重试。");
      }
      return result;
    } catch (e) {
      if (signal?.aborted) throw new DOMException("查询已取消", "AbortError");
      if (controller.signal.aborted) throw error("timeout", "查询超时，请稍后重试。");
      if (e.code && e.message && typeof e.code === "string") throw e;
      throw error("unavailable", "暂时连不上运用记录服务，请稍后重试。");
    } finally {
      clearTimeout(timeout);
      signal?.removeEventListener("abort", abort);
    }
  }
  globalThis.RailOperations = Object.freeze({today, parse, lookup});
})();
