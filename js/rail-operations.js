"use strict";

function showRailOperations(inquiry, output, params) {
  const api = window.RailOperations;
  let followsToday = !params.get("date");
  const today = api.today();
  inquiry.innerHTML = '<h2>动车组运用记录</h2>' +
    '<p class="exp-summary">支持车次号、完整车组号或四位车号尾号。没有当日观测记录时，会用本站配属资料列出可继续查询的车组候选。</p>' +
    '<form class="exp-form" id="operations-form"><label class="exp-field">车次号或车组号' +
    '<input id="operations-query" name="q" type="search" autocapitalize="characters" autocomplete="off" spellcheck="false" maxlength="45" placeholder="如 G1、CR400BF-A-5057 或 5057"></label>' +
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
  let fleetIndexPromise;

  function normalizeId(value) {
    return String(value || "").normalize("NFKC").toUpperCase().replace(/[\s‐‑–—-]/g, "");
  }
  function serialFor(row, suffix) {
    const serial = String(row.serial || "").replace(/\D/g, "");
    if (serial) {
      const padded = serial.padStart(Math.max(4, serial.length), "0");
      return padded.slice(-4) === suffix ? padded : "";
    }
    const startText = String(row.serialStart || "").replace(/\D/g, "");
    const endText = String(row.serialEnd || "").replace(/\D/g, "");
    const number = Number(suffix), start = Number(startText), end = Number(endText);
    if (startText && endText && Number.isFinite(number) && start <= number && number <= end) {
      return suffix.padStart(Math.max(4, startText.length), "0");
    }
    return "";
  }
  async function localFleetMatches(rawQuery) {
    const parsed = api.parse(rawQuery);
    if (!parsed || parsed.kind !== "unit") return {checkedAt: "", matches: [], available: false};
    if (!fleetIndexPromise) {
      fleetIndexPromise = fetch("data/fleet-lookup/index.json").then(response => {
        if (!response.ok) throw new Error("fleet index");
        return response.json();
      }).catch(error => { fleetIndexPromise = null; throw error; });
    }
    try {
      const db = await fleetIndexPromise;
      const suffix = parsed.query.slice(-4), explicitModel = parsed.query.length > 4;
      const unique = new Map();
      for (const row of db.records || []) {
        if (!row.model) continue;
        const serial = serialFor(row, suffix);
        if (!serial) continue;
        const unit = row.model + "-" + serial;
        if (explicitModel && normalizeId(unit) !== parsed.query) continue;
        const key = normalizeId(unit);
        if (!unique.has(key)) unique.set(key, {unit, model: row.model, serial, bureau: row.bureau, depot: row.depot,
          workshop: row.workshop, operator: row.operator, confidence: row.confidence, checkedAt: row.checkedAt || db.checkedAt});
      }
      return {checkedAt: db.checkedAt || "", matches: [...unique.values()].sort((a, b) => a.unit.localeCompare(b.unit, "zh-CN")), available: true};
    } catch {
      return {checkedAt: "", matches: [], available: false};
    }
  }
  function allocationHref(unit) {
    const url = new URL("explore.html", location.href);
    url.search = "";
    url.searchParams.set("tab", "allocations");
    url.searchParams.set("allocationKind", "serial");
    url.searchParams.set("q", unit);
    return url.href;
  }
  function renderFleetMatches(fleet, rawQuery, allowRetry, remoteUnits = []) {
    const parsed = api.parse(rawQuery), suffixOnly = parsed && parsed.query.length === 4;
    const matches = fleet.matches || [];
    const actionUnits = [...new Set([...remoteUnits, ...matches.map(row => row.unit)])];
    const shouldOffer = actionUnits.length && (remoteUnits.length || suffixOnly || allowRetry || actionUnits.length > 1);
    const actionRows = shouldOffer
      ? '<div class="exp-actions" aria-label="选择完整车组号查询">' + actionUnits.slice(0, 12).map(unit =>
        '<button type="button" class="exp-link" data-unit="' + esc(unit) + '">查询 ' + esc(unit) + '</button>'
      ).join("") + '</div>' : "";
    if (!fleet.available) {
      results.insertAdjacentHTML("beforeend", actionRows + '<p class="exp-muted">本站配属索引暂时无法读取。可直接在配属查询中搜索车组号。</p>');
      return;
    }
    if (!matches.length) {
      results.insertAdjacentHTML("beforeend", actionRows + '<p class="exp-muted">本站配属索引没有找到该车组号。' +
        (remoteUnits.length ? 'Rail.re 提供了可继续查询的完整车组候选。' : '试试完整车组号或四位车号尾号。') + '</p>');
      return;
    }
    const shown = matches.slice(0, 12);
    const cards = shown.map(row => {
      const facts = [row.bureau, row.depot, row.workshop, row.operator].filter(Boolean).join(" · ");
      return '<article class="fleet-row"><strong>' + esc(row.unit) + '</strong>' +
        (facts ? '<p class="exp-muted">' + esc(facts) + '</p>' : "") +
        (row.confidence ? '<p class="exp-muted">' + esc(row.confidence) + '</p>' : "") +
        '<a class="inline" href="' + esc(allocationHref(row.unit)) + '">查看配属资料</a></article>';
    }).join("");
    const remaining = matches.length > shown.length ? '（另有 ' + fmt(matches.length - shown.length) + ' 项，已先显示 12 项）' : "";
    results.insertAdjacentHTML("beforeend", '<section aria-label="本站配属索引候选"><h4>本站配属候选 ' + fmt(matches.length) + ' 项 ' + remaining + '</h4>' +
      '<p class="exp-muted">配属资料用于识别车型和车号，不代表所选日期实际上线。资料核验日期：' + esc(fleet.checkedAt || "未注明") + '。</p>' +
      actionRows + cards + '<p class="spec-credit"><a class="inline" href="explore.html?tab=allocations">查看配属资料来源与核验范围</a></p></section>');
  }
  function remoteCandidates(data) {
    return Array.isArray(data.candidates) ? data.candidates.filter(unit => typeof unit === "string" && unit.trim()) : [];
  }
  function addRemoteCandidateButtons(candidates) {
    if (!candidates.length) return;
    results.insertAdjacentHTML("afterbegin", '<div class="exp-actions" aria-label="按完整车组号查询">' + candidates.map(unit =>
      '<button type="button" class="exp-link" data-unit="' + esc(unit) + '">' + esc(unit) + '</button>'
    ).join("") + '</div>');
  }

  function search(immediate) {
    clearTimeout(timer);
    active?.abort();
    active = null;
    const version = ++sequence;
    when.max = api.today();
    if (followsToday) when.value = when.max;
    const text = query.value.trim();
    const parsed = api.parse(text);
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
    if (!parsed) {
      status.textContent = "请输入完整车次号、车组号或四位车号尾号。";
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
        const data = await api.lookup({query: parsed.query, date: targetDate, signal: active.signal});
        if (version !== sequence) return;
        const {records} = data;
        const candidates = [...new Set(remoteCandidates(data))];
        status.textContent = data.date + " · " + (data.query || parsed.query) + (records.length
          ? "，共 " + fmt(records.length) + " 条运用记录。"
          : "，Rail.re 没有收录当天的观测记录。");
        if (records.length || parsed.kind !== "unit") {
          if (data.needsSelection || candidates.length > 1 || (!records.length && candidates.length)) addRemoteCandidateButtons(candidates);
        }
        if (records.length) {
          const rows = records.map(r => '<tr><th scope="row">' + esc(r.train) +
            '</th><td>' + esc(r.unit) + '</td><td>' + esc(r.observedAt) + '</td></tr>');
          results.insertAdjacentHTML("beforeend", '<div class="fleet-scroll"><table class="fleet-table" aria-label="动车组当日运用记录"><thead><tr>' +
            '<th scope="col">车次</th><th scope="col">车组号</th><th scope="col">观测时间</th></tr></thead><tbody>' +
            rows.join("") + '</tbody></table></div>');
        } else if (parsed.kind === "unit") {
          const fleet = await localFleetMatches(parsed.query);
          if (version !== sequence) return;
          status.textContent += !fleet.available
            ? " 本站配属索引暂时无法读取。"
            : fleet.matches.length
              ? " 本站配属索引找到 " + fmt(fleet.matches.length) + " 个候选，可选择完整车组号继续查询。"
              : " 本站配属索引也未找到匹配车组。";
          renderFleetMatches(fleet, parsed.query, data.needsSelection, candidates);
        }
        if (data.sourceUrl && /^https:\/\/(?:api\.)?rail\.re\//.test(data.sourceUrl)) {
          results.insertAdjacentHTML("beforeend", '<p class="spec-credit"><a class="inline" href="' +
            esc(data.sourceUrl) + '" target="_blank" rel="noopener noreferrer">查看本次查询的来源记录</a></p>');
        }
      } catch (err) {
        if (version !== sequence || err.name === "AbortError") return;
        status.textContent = ["rate_limited", "timeout", "unavailable", "invalid", "unsupported"].includes(err.code)
          ? err.message : "暂时无法连接运用记录服务，请稍后重试。";
        if (parsed.kind === "unit") {
          const fleet = await localFleetMatches(parsed.query);
          if (version !== sequence) return;
          status.textContent += !fleet.available
            ? " 本站配属索引暂时无法读取。"
            : fleet.matches.length
              ? " 当前只显示本站配属候选，不能据此确认所选日期的运用情况。"
              : " 配属索引中也没有对应车组。";
          renderFleetMatches(fleet, parsed.query, false);
        }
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
