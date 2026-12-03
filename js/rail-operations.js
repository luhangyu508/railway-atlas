"use strict";

function showRailOperations(inquiry, output, params) {
  const api = window.RailOperations;
  let followsToday = !params.get("date");
  const today = api.today();
  inquiry.innerHTML = '<h2>动车组运用记录</h2>' +
    '<p class="exp-summary">输入车次号或车组号，查看 Rail.re 在所选日期收录的运用记录。日期与时间均为北京时间。</p>' +
    '<form class="exp-form" id="operations-form"><label class="exp-field">车次号或车组号' +
    '<input id="operations-query" name="q" type="search" autocapitalize="characters" autocomplete="off" spellcheck="false" maxlength="40" placeholder="如 G1、CR400BFA5057 或 5057"></label>' +
    '<label class="exp-field">观测日期<input id="operations-date" name="date" type="date" required></label>' +
    '<button class="exp-submit" type="submit">' + icon("search", 16) + '查询</button></form>';
  output.removeAttribute("aria-live");
  output.innerHTML = '<section class="exp-record operation-record" aria-labelledby="operations-title">' +
    '<h3 id="operations-title">查询结果</h3><p id="operations-status" role="status"></p>' +
    '<div id="operations-results"></div><p class="spec-credit"><a class="inline" href="https://rail.re/" rel="noopener noreferrer" target="_blank">数据来源 · Rail.re</a></p></section>';
  const form = inquiry.querySelector("#operations-form");
  const query = form.elements.namedItem("q"), when = form.elements.namedItem("date");
  const status = output.querySelector("#operations-status"), results = output.querySelector("#operations-results");
  query.value = params.get("q") || "";
  when.max = today;
  when.value = params.get("date") || today;
  let timer, active;
  let sequence = 0;

  function search(immediate) {
    clearTimeout(timer);
    active?.abort();
    active = null;
    const version = ++sequence;
    when.max = api.today();
    if (followsToday) when.value = when.max;
    const text = query.value.trim();
    const targetDate = when.value;
    const address = new URL(location.href);
    if (text) address.searchParams.set("q", text);
    else address.searchParams.delete("q");
    if (!followsToday && targetDate) address.searchParams.set("date", targetDate);
    else address.searchParams.delete("date");
    history.replaceState(history.state, "", address);
    results.replaceChildren();
    if (!text) {
      status.textContent = "输入车次号或车组号后，将自动查询。";
      return;
    }
    if (!api.parse(text)) {
      status.textContent = "请输入完整车次号、车组号或四位车组尾号。";
      return;
    }
    if (!targetDate || !when.validity.valid) {
      status.textContent = "请选择今天或更早的日期。";
      return;
    }
    status.textContent = "正在查询 " + text + " 的运用记录…";
    async function lookup() {
      active = new AbortController();
      try {
        const data = await api.lookup({query: text, date: targetDate, signal: active.signal});
        if (version !== sequence) return;
        const {records} = data;
        status.textContent = data.needsSelection ? "此尾号匹配多组动车，请选择完整车组号查询。" :
          data.date + " · " + data.query + (records.length
          ? "，共 " + fmt(records.length) + " 条运用记录。"
          : "，Rail.re 暂无当天的观测记录。");
        if (data.candidates?.length && (data.needsSelection || !records.length || data.candidates.length > 1)) {
          results.insertAdjacentHTML("beforeend", '<div class="exp-actions" aria-label="按完整车组号查询">' +
            data.candidates.map(unit => '<button type="button" class="exp-link" data-unit="' + esc(unit) + '">' + esc(unit) + '</button>').join("") + '</div>');
        }
        if (records.length) {
          const rows = records.map(r => '<tr><th scope="row">' + esc(r.train) +
            '</th><td>' + esc(r.unit) + '</td><td>' + esc(r.observedAt) + '</td></tr>');
          results.insertAdjacentHTML("beforeend", '<div class="fleet-scroll"><table class="fleet-table" aria-label="动车组当日运用记录"><thead><tr>' +
            '<th scope="col">车次</th><th scope="col">车组号</th><th scope="col">观测时间</th></tr></thead><tbody>' +
            rows.join("") + '</tbody></table></div>');
        }
        if (data.sourceUrl && /^https:\/\/(?:api\.)?rail\.re\//.test(data.sourceUrl)) {
          results.insertAdjacentHTML("beforeend", '<p class="spec-credit"><a class="inline" href="' +
            esc(data.sourceUrl) + '" target="_blank" rel="noopener noreferrer">查看本次查询的来源记录</a></p>');
        }
      } catch (err) {
        if (version !== sequence) return;
        status.textContent = ["rate_limited", "timeout", "unavailable", "invalid", "unsupported"].includes(err.code)
          ? err.message : "暂时无法连接运用记录服务，请稍后重试。";
      }
    }
    if (immediate) lookup();
    else timer = setTimeout(lookup, 400);
  }
  query.addEventListener("input", e => { if (!e.isComposing) search(false); });
  query.addEventListener("compositionend", () => search(false));
  when.addEventListener("change", () => { followsToday = false; search(true); });
  form.onsubmit = e => { e.preventDefault(); search(true); };
  results.addEventListener("click", e => {
    const choice = e.target.closest("button[data-unit]");
    if (choice) { query.value = choice.dataset.unit; search(true); }
  });
  search(true);
}
