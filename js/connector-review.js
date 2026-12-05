"use strict";
mountHeader("book");

async function openConnectorReview() {
  const directory = await readData("catalog/connector-review.json");
  const query = q("#review-query"), scope = q("#review-scope"), pager = q("#review-pager");
  const params = new URLSearchParams(location.search);
  query.value = params.get("q") || "";
  scope.value = params.get("scope") || "";
  if (scope.selectedIndex < 0) scope.selectedIndex = 0;
  let page = Number(params.get("page")) || 1;
  const pageSize = 20;
  const normalize = text => text.normalize("NFKC").replace(/\s+/g, "").toLowerCase();
  const names = new Map(directory.items.map(item => [item.name, item]));
  const normalized = directory.items.map(item => {
    const lines = (item.lines || []).map(id => directory.lines[id]);
    const search = [item.name, ...(item.regions || []), ...lines.map(l => l.name)];
    return {item, key:search.map(normalize).join(" "), exact:normalize(item.name), fast:lines.some(l => l.highspeed)};
  });
  function included(row, term) {
    if (term && !row.key.includes(term)) return false;
    const entry = row.item;
    if (scope.value === "archived") return Boolean(entry.lines?.length);
    if (scope.value === "pending") return !entry.lines?.length;
    if (scope.value === "cross") return !entry.lines?.length && entry.parameters?.length && entry.tracks?.length;
    if (scope.value === "highspeed") return row.fast;
    return true;
  }
  function matchHTML({item, fast}) {
    const links = [];
    for (const id of item.lines || []) {
      const name = directory.lines[id].name;
      links.push('<a href="' + esc(recordLink(id)) + '">' + esc(name === item.name ? "线路档案" : name + "档案") + '</a>');
    }
    const canonical = (item.lines || []).map(id => names.get(directory.lines[id].name)).filter(Boolean);
    const paramsSource = item.parameters?.length ? [item] : canonical;
    const trackSource = item.tracks?.length ? [item] : canonical;
    const parameters = new Map();
    for (const row of paramsSource) for (const ref of row.parameters || []) parameters.set(JSON.stringify(ref), ref);
    for (const [document, section, extent] of parameters.values()) {
      const label = parameters.size === 1 ? "区段参数" : (section || directory.documents[document]) + (extent ? "（" + extent + "）" : "");
      links.push('<a href="' + esc(parameterLink({document, section, scope:extent})) + '">' + esc(label) + '</a>');
    }
    for (const id of new Set(trackSource.flatMap(row => row.tracks || []))) links.push('<a href="tracks.html?id=' + encodeURIComponent(id) + '">开放轨道</a>');
    if (item.bureau) links.push('<a href="railway-directory.html?q=' + encodeURIComponent(item.name) + '">局集团清单</a>');
    let status = "待核实归属";
    if (item.lines?.length) status = fast ? "已核实接入高铁" : "已有关联档案";
    else if (item.generic) status = "通用名称，待区分地点";
    else if (item.parameters?.length && item.tracks?.length) status = "两库同名，待核实归属";
    const regions = item.regions?.length ? '<small>' + esc(item.regions.join("、")) + '</small>' : "";
    return '<li><div><strong>' + esc(item.name) + '</strong>' + regions + '</div><span>' + status + '</span><nav aria-label="' +
      esc(item.name + "相关资料") + '">' + links.join("") + '</nav></li>';
  }
  function render() {
    const term = normalize(query.value.trim());
    const matches = normalized.filter(row => included(row, term));
    matches.sort((a,b) => Number(b.exact === term) - Number(a.exact === term) ||
      Number(Boolean(b.item.lines?.length)) - Number(Boolean(a.item.lines?.length)) || Number(b.fast) - Number(a.fast));
    const pages = Math.max(1, Math.ceil(matches.length / pageSize));
    page = Math.max(1, Math.min(pages, Number.isSafeInteger(page) ? page : 1));
    const url = new URL(location.href);
    for (const [key, value] of [["q",query.value.trim()],["scope",scope.value],["page",page > 1 ? page : ""]]) {
      if (value) url.searchParams.set(key, value); else url.searchParams.delete(key);
    }
    history.replaceState(null, "", url);
    q("#review-status").textContent = matches.length ? "匹配 " + fmt(matches.length) + " 个名称" : "没有匹配的名称，可以更换关键词或清除筛选。";
    q("#review-matches").innerHTML = matches.slice((page-1)*pageSize, page*pageSize).map(matchHTML).join("");
    pager.hidden = pages === 1;
    q("#review-page").max = pages; q("#review-page").value = page;
    q("#review-position").textContent = page + " / " + pages;
    q("#review-prev").disabled = page === 1; q("#review-next").disabled = page === pages;
  }
  function resetPage() {page = 1; render();}
  query.oninput = resetPage; scope.onchange = resetPage;
  q("#review-filters").onsubmit = e => {e.preventDefault(); resetPage();};
  q("#review-filters").onreset = e => {e.preventDefault(); query.value = ""; scope.value = ""; resetPage();};
  q("#review-prev").onclick = () => {page--; render();};
  q("#review-next").onclick = () => {page++; render();};
  pager.onsubmit = e => {e.preventDefault(); page = q("#review-page").valueAsNumber; render();};
  render();
}
openConnectorReview().catch(() => {q("#review-status").textContent = "线索暂时无法读取，请刷新重试。";});
