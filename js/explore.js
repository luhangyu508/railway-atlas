function addPageJump(pager, page, pages, goToPage) {
  if (pages <= 1) return;
  const form = document.createElement("form");
  form.className = "page-jump";
  form.innerHTML = '<label>页码 <input name="page" type="number" inputmode="numeric" required min="1" step="1"></label>' +
    '<button type="submit">跳转</button>';
  const input = form.elements.namedItem("page");
  input.max = String(pages);
  input.value = String(page);
  input.onfocus = () => input.select();
  input.oninput = () => input.setCustomValidity("");
  input.oninvalid = () => input.setCustomValidity("请输入 1 至 " + pages + " 之间的整数页码。");
  form.onsubmit = (event) => {
    event.preventDefault();
    goToPage(input.valueAsNumber);
    if (!form.isConnected) pager.querySelector('input[name="page"]')?.focus({preventScroll:true});
  };
  pager.append(form);
}

(() => {
  "use strict";
  mountHeader("explore");
  const modes = {
    services: ["车次查询", "train"],
    models: ["车型图鉴", "book"],
    allocations: ["配属查询", "fold"],
    operations: ["动车组运用记录", "calendar"]
  };
  const params = new URLSearchParams(location.search);
  if (params.get("tab") === "travel") {
    const station = params.get("stationId"), line = params.get("line");
    const place = params.get("station") || params.get("city") || params.get("place");
    const destination = station ? stationLink(station) : line ? recordLink(line) + "#stations" :
      place ? "catalog.html?q=" + encodeURIComponent(place) : "";
    if (destination) { location.replace(destination); return; }
    const canonical = new URL(location.href);
    canonical.searchParams.set("tab", "operations");
    history.replaceState(history.state, "", canonical);
    params.set("tab", "operations");
  }
  const tab = Object.prototype.hasOwnProperty.call(modes, params.get("tab")) ? params.get("tab") : "services";
  const term = (params.get("q") || "").trim();
  const date = params.get("date") || "";
  const selectedLine = params.get("line") || "";
  const selectedModel = params.get("model") || "";
  let records;
  let lines = new Map();
  let models = new Map();
  function url(options) {
    const search = new URLSearchParams();
    for (const [key, value] of Object.entries(options)) {
      if (value) search.set(key, value);
    }
    return "explore.html?" + esc(search.toString());
  }
  function anchor(href, body, className = "exp-link") {
    return '<a class="' + className + '" href="' + href + '">' + body + "</a>";
  }
  const details = (id) =>
    lines.has(id) ? anchor(recordLink(id), icon("book", 14) + esc(lines.get(id).name)) : "";
  const numberLink = (service) =>
    anchor(
      url({ tab: "services", q: service.number, date: service.date }),
      esc(service.number) + " · " + esc(service.date)
    );
  function field(label, input) {
    return '<label class="exp-field">' + label + input + "</label>";
  }
  function input(name, value, type = "search", placeholder = "") {
    return (
      '<input type="' +
      type +
      '" name="' +
      name +
      '" value="' +
      esc(value) +
      '" placeholder="' +
      esc(placeholder) +
      '">'
    );
  }
  function select(name, options, value) {
    return (
      '<select name="' +
      name +
      '">' +
      options
        .map(
          ([key, label]) =>
            '<option value="' +
            esc(key) +
            '"' +
            (key === value ? " selected" : "") +
            ">" +
            esc(label) +
            "</option>"
        )
        .join("") +
      "</select>"
    );
  }
  function controls(description, fields = "", hidden = {}) {
    const hiddenInputs = Object.entries({ tab, ...hidden })
      .filter(([, v]) => v)
      .map(([key, value]) => '<input type="hidden" name="' + esc(key) + '" value="' + esc(value) + '">')
      .join("");
    q("#inquiry").innerHTML =
      "<h2>" +
      modes[tab][0] +
      '</h2><p class="exp-summary">' +
      esc(description) +
      '</p>' + (fields ? '<form class="exp-form" action="explore.html" method="get">' +
        hiddenInputs + fields + '<button class="exp-submit" type="submit">' +
        icon("search", 16) + "查询</button></form>" : "");
    if (selectedLine || selectedModel || (tab === "allocations" && date)) {
      const text = [
        selectedLine && (lines.get(selectedLine)?.name || selectedLine),
        selectedModel && (models.get(selectedModel)?.name || selectedModel),
        tab === "allocations" && date
      ]
        .filter(Boolean)
        .join(" · ");
      q("#inquiry").insertAdjacentHTML(
        "beforeend",
        '<div class="exp-line-filter">当前范围　' +
          esc(text) +
          " " +
          anchor(url({ tab }), "清除限定", "inline") +
          "</div>"
      );
    }
  }
  const http = (value) => /^https?:\/\//.test(value || "");
  function citation(source) {
    return http(source.url)
      ? '<a target="_blank" rel="noopener noreferrer" href="' +
          esc(source.url) +
          '">' +
          esc(source.title) +
          "</a>"
      : esc(source.title);
  }
  function sourceList(sources) {
    if (!sources?.length) return "";
    return (
      '<details class="exp-sources"><summary>资料来源（' +
      sources.length +
      "）</summary><ul>" +
      sources
        .map(
          (s) =>
            "<li>" +
            citation(s) +
            (s.publisher ? " · " + esc(s.publisher) : "") +
            (s.publishedAt ? " · " + esc(s.publishedAt) : "") +
            "</li>"
        )
        .join("") +
      "</ul></details>"
    );
  }
  function collection(cards, noun, empty) {
    q("#explore-results").innerHTML =
      '<div class="exp-collection-head"><span>查询结果</span><span>' +
      cards.length +
      " " +
      noun +
      "</span></div>" +
      (cards.join("") ||
        '<div class="exp-empty"><h3>暂未收录匹配记录</h3><p>' +
          esc(empty) +
          "</p>" +
          anchor(url({ tab }), "查看本类全部资料") +
          "</div>");
  }
  function serviceCard(s) {
    const stops = s.stops
      .map((stop) => {
        const clock = [stop.arrival && "到 " + stop.arrival, stop.departure && "开 " + stop.departure]
          .filter(Boolean)
          .join(" / ");
        const station = stop.stationId
          ? anchor(stationLink(stop.stationId), esc(stop.name), "inline")
          : esc(stop.name);
        return (
          "<li><strong>" + station + "</strong><span>" + esc(clock || "时刻待补充") + "</span></li>"
        );
      })
      .join("");
    const model = models.get(s.modelId);
    const modelLink = model
      ? anchor(url({ tab: "models", model: model.id }), esc(model.name) + " 车型")
      : "";
    return (
      '<article class="exp-record"><div class="exp-lead"><h3>' +
      esc(s.number) +
      ' 次</h3><span class="exp-date">' +
      esc(s.date) +
      '</span></div><ol class="exp-stops" aria-label="依资料记录的站序">' +
      stops +
      '</ol><p class="exp-muted">' +
      esc(s.scope) +
      "</p>" +
      "<h4>已证实径路</h4><p>" +
      esc(s.path || "径路待补充") +
      "</p>" +
      (s.crew ? "<h4>当日乘务担当</h4><p>" + esc(s.crew) + "</p>" : "") +
      '<div class="exp-actions">' +
      s.lineIds.map(details).join("") +
      modelLink +
      (model ? anchor(url({ tab: "allocations", model: model.id }), "查询该车型配属") : "") +
      "</div>" +
      sourceList(s.sources) +
      "</article>"
    );
  }
  function showServices() {
    const initial = term.toUpperCase().match(/^([A-Z]?)(\d*)(?:\/[A-Z]?\d+)*$/);
    const prefix = params.get("searchBy") === "station" || !initial ? "station" :
      params.get("searchBy") === "all" ? "" :
      initial[1] || (initial[2] || params.get("searchBy") === "numeric" ? "numeric" : "");
    const digit = prefix === "station" ? term : initial[2];
    const prefixes = ["G", "D", "C", "Z", "T", "K", "S", "Y", "N", "V"];
    if (/^[A-Z]$/.test(prefix) && !prefixes.includes(prefix)) prefixes.push(prefix);
    const options = [["", "全部字头"], ...prefixes.map(p => [p, p + " 字头"]),
      ["numeric", "无字头（纯数字）"], ["station", "按起讫站查询"]];
    controls(
      "日期按始发站发车日计算。",
      field("车次字头", select("prefix", options, prefix)) +
        field('<span id="service-query-label"></span>', '<input type="search" name="number" autocomplete="off">') +
        field("适用日期", input("date", date, "date")) +
        field("乘务担当", input("crew", params.get("crew") || "", "search", "如 沈阳客运段")),
      { line: selectedLine, model: selectedModel }
    );
    const form = q("#inquiry form");
    const fields = form.elements;
    const value = fields.namedItem("number");
    const choice = fields.namedItem("prefix");
    choice.setAttribute("aria-label", "车次字头");
    const host = q("#parameter-workspace");
    let stationMode = choice.value === "station";
    function configureValue() {
      stationMode = choice.value === "station";
      q("#service-query-label").textContent = stationMode ? "始发站或终到站" : "车次数字";
      value.inputMode = stationMode ? "search" : "numeric";
      value.placeholder = stationMode ? "如 北京南" : "如 1413";
    }
    configureValue();
    value.value = digit;
    function refresh(updateUrl = true) {
      const crew = fields.namedItem("crew").value.trim();
      const date = fields.namedItem("date").value;
      if (!stationMode) {
        const digits = value.value.normalize("NFKC").replace(/\D/g, "");
        if (value.value !== digits) value.value = digits;
      }
      const term = (/^[A-Z]$/.test(choice.value) ? choice.value : "") + value.value.trim();
      const filters = {term, date, prefix: choice.value, digits: value.value.trim()};
      if (updateUrl) {
        const address = new URL(location.href);
        const query = address.searchParams;
        const mode = stationMode ? "station" : choice.value === "numeric" ? "numeric" :
          !choice.value && term ? "all" : "";
        for (const [key, setting] of Object.entries({q: term, date, crew, searchBy: mode})) {
          if (setting) query.set(key, setting);
          else query.delete(key);
        }
        query.delete("trip");
        query.delete("timetablePage");
        query.delete("renumberPage");
        query.delete("numberMode");
        query.delete("edition");
        history.replaceState(history.state, "", address);
      }
      const match = records.services.filter((s) => {
        const ends = [s.stops[0], s.stops[s.stops.length - 1]];
        return (stationMode ? ends.some(stop => stop?.name.includes(term)) : matchesTrainNumber(s.number, filters)) &&
          (!date || s.date === date) && (!crew || s.crew?.includes(crew)) &&
          (!selectedLine || s.lineIds.includes(selectedLine)) && (!selectedModel || s.modelId === selectedModel);
      });
      collection(match.map(serviceCard), "条车次记录", "可清空日期或更换车次号。当前查询仅包含已核验的历史记录。");
      q("#explore-results .exp-collection-head span").textContent = "有日期的历史报道";
      document.title = modes.services[0] + " · 中国铁路图鉴";
      if (!crew && !selectedLine && !selectedModel) return loadTrainTimetable(host, filters);
      host.replaceChildren();
    }
    choice.onchange = () => {
      if (stationMode !== (choice.value === "station")) value.value = "";
      configureValue();
      refresh();
    };
    for (const control of [value, fields.namedItem("date"), fields.namedItem("crew")]) {
      control.oninput = (event) => { if (!event.isComposing) refresh(); };
      control.oncompositionend = () => refresh();
    }
    form.onsubmit = (event) => { event.preventDefault(); refresh(); };
    return refresh(false);
  }
  function pageOf(matches, render, noun, empty) {
    const size = 12;
    const pages = Math.max(1, Math.ceil(matches.length / size));
    const current = new URL(location.href).searchParams;
    const page = Math.min(pages, Math.max(1, parseInt(current.get("page"), 10) || 1));
    collection(matches.slice((page - 1) * size, page * size).map(render), noun, empty);
    const position = q("#explore-results .exp-collection-head span:last-child");
    position.textContent = matches.length + " " + noun;
    if (pages > 1) {
      const link = (step) =>
        anchor(
          url({ ...Object.fromEntries(current), tab, page: page + step }),
          step > 0 ? "下一页" : "上一页"
        );
      q("#explore-results").insertAdjacentHTML(
        "beforeend",
        '<div class="exp-actions">第 ' +
          page +
          " / " +
          pages +
          " 页 " +
          (page > 1 ? link(-1) : "") +
          (page < pages ? link(1) : "") +
          "</div>"
      );
    }
  }
  function modelCard(m) {
    const p = m.photo;
    const trains = records.services.filter((s) => s.modelId === m.id).map(numberLink);
    let photo = "";
    if (p && /^assets\/photos\/[\w.-]+$/.test(p.src)) {
      photo =
        '<img class="exp-model-img" loading="lazy" src="' +
        esc(p.src) +
        '" alt="' +
        esc(p.caption) +
        '"><div class="exp-caption">' +
        esc(p.caption) +
        "　" +
        citation({ title: p.author, url: p.url }) +
        " · " +
        citation({ title: p.license, url: p.licenseUrl }) +
        "</div>";
    }
    return (
      '<article class="exp-record">' +
      photo +
      "<h3>" +
      esc(m.name) +
      " · " +
      esc(m.title) +
      "</h3><p>" +
      esc(m.intro) +
      '</p><dl class="exp-facts">' +
      m.facts
        .map((f) => "<div><dt>" + esc(f.label) + "</dt><dd>" + esc(f.value) + "</dd></div>")
        .join("") +
      '</dl><h4>有据可查的担当车次</h4><div class="exp-links">' +
      (trains.join("") || '<p class="exp-muted">尚无带日期的对应车次记录。</p>') +
      '</div><div class="exp-actions">' +
      anchor(url({ tab: "allocations", model: m.id }), "查询配属单位") +
      (!selectedModel ? anchor(url({ tab: "models", model: m.id }), "车型独立链接") : "") +
      (m.lineIds || []).map(details).join("") +
      "</div>" +
      sourceList(m.sources) +
      "</article>"
    );
  }
  function showModels() {
    controls("速度、编组、定员与车辆尺寸。");
    function showReports(keyword) {
      const match = records.models.filter(m =>
        (!selectedModel || selectedModel === m.id) && (!selectedLine || m.lineIds?.includes(selectedLine)) &&
        (m.name + " " + m.title).toUpperCase().includes(keyword.toUpperCase())
      );
      pageOf(match, modelCard, "种车型", "该型号尚无专题档案，技术资料可查看上方参数表。");
      q("#explore-results .exp-collection-head span").textContent = "专题档案与实景";
    }
    showReports(term);
    return loadModelParameters(q("#parameter-workspace"), term, models.get(selectedModel)?.name, showReports);
  }
  function allocationCard(a) {
    const m = models.get(a.modelId);
    return (
      '<article class="exp-record"><div class="exp-lead"><h3>' +
      esc(a.unit) +
      '</h3><span class="exp-date">资料适用日　' +
      esc(a.asOf) +
      "</span></div><h4>配属对象</h4><p>" +
      esc(a.object) +
      '</p><p class="exp-muted">' +
      esc(a.scope) +
      '</p><div class="exp-actions">' +
      (m ? anchor(url({ tab: "models", model: m.id }), esc(m.name) + " 车型") : "") +
      (a.lineIds || []).map(details).join("") +
      "</div>" +
      sourceList(a.sources) +
      "</article>"
    );
  }
  async function showAllocations() {
    const kind = ["model", "unit", "workshop", "manufacturer", "serial"].includes(params.get("allocationKind")) ? params.get("allocationKind") : "";
    const description = "按车组号、车型、单位或厂家筛选配属资料。";
    controls(description);
    let currentKeyword = term, currentCategory = kind;
    function showReports(keyword, category) {
      currentKeyword = keyword;
      currentCategory = category;
      if (!records) return;
      const key = allocationKey(category === "workshop" ? workshopName(keyword) : keyword);
      const matches = records.allocations.filter(a => {
        if ((selectedModel && a.modelId !== selectedModel) || (selectedLine && !a.lineIds?.includes(selectedLine)) ||
          (date && a.asOf !== date)) return false;
        if (!key) return true;
        const name = models.get(a.modelId)?.name;
        if (category === "model") return allocationKey(name).includes(key);
        if (category === "unit" || category === "workshop") return allocationKey(a.unit).includes(key);
        if (category === "manufacturer") return false;
        if (category === "serial") return allocationKey([name, a.serial].filter(Boolean).join(" ")).includes(key);
        return [a.unit, a.serial, a.object, name].some(v => allocationKey(v).includes(key));
      });
      pageOf(matches, allocationCard, "条配属记录", "该条件下暂无配属报道。");
      q("#explore-results .exp-collection-head span").textContent = "有日期的配属报道";
    }
    const fleet = loadFleetTable(q("#parameter-workspace"), term, date, selectedModel, {
      kind, line: selectedLine, exact: params.get("match") !== "contains", onFilter: showReports
    });
    try {
      const [catalog, serviceData] = await Promise.all([atlasIndex(), atlasRead("services.json")]);
      records = serviceData;
      lines = new Map(catalog.map(r => [r.id, r]));
      models = new Map(records.models.map(m => [m.id, m]));
      controls(description);
      showReports(currentKeyword, currentCategory);
    } catch {
      q("#explore-results").textContent = "有日期的配属报道暂时无法加载。";
    }
    await fleet;
  }
  q("#mode-nav").innerHTML = Object.entries(modes)
    .map(
      ([id, [label, ic]]) =>
        '<a href="' +
        url({ tab: id }) +
        '" ' +
        (id === tab ? 'aria-current="page"' : "") +
        ">" +
        icon(ic, 17) +
        esc(label) +
        "</a>"
    )
    .join("");
  document.title = modes[tab][0] + " · 中国铁路图鉴";
  async function load() {
    if (tab === "operations") return showRailOperations(q("#inquiry"), q("#explore-results"), params);
    if (tab === "allocations") return showAllocations();
    const [catalog, serviceData] = await Promise.all([atlasIndex(), atlasRead("services.json")]);
    records = serviceData;
    lines = new Map(catalog.map((r) => [r.id, r]));
    models = new Map(records.models.map((m) => [m.id, m]));
    const actions = {
      services: showServices,
      models: showModels
    };
    await actions[tab]();
  }
  load().catch((error) => {
    console.error(error);
    q("#explore-results").innerHTML =
      '<div class="exp-empty"><h3>关联资料暂时无法读取</h3><p>请刷新页面重试。</p></div>';
  });
})();
