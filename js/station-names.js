mountHeader("book");
async function openTicketNames() {
  const data = await readData("ticket-station-names.json");
  const params = new URLSearchParams(location.search);
  const query = q("#ticket-query"), pager = q("#ticket-pages"), box = q("#archive-candidates");
  query.value = params.get("q") || "";
  let page = Number(params.get("page")) || 1;
  const size = 24;
  const total = data.rows.length;
  const rows = data.rows.sort((a, b) => a[0].localeCompare(b[0], "zh-CN") || a[1].localeCompare(b[1]));
  q("#ticket-source").innerHTML = '铁路 12306 选站表收录 ' + fmt(total) + ' 个查询地点，含跨境列车目的地。' +
    '本站于 ' + esc(data.checkedAt) + ' 核对。' + sourceLink({title:"查看来源", url:data.source});
  let stationRequest;
  function archiveChoices(term, ticket) {
    box.hidden = !term;
    box.replaceChildren();
    if (!term) return;
    const button = document.createElement("button");
    button.className = "text-action";
    button.textContent = ticket ? "按站名与来源地区对照档案" : "查找本站同名或曾用名车站档案";
    button.onclick = async () => {
      button.disabled = true;
      try {
        stationRequest ||= atlasRead("network.json").catch(error => {stationRequest = null; throw error;});
        const network = await stationRequest;
        if (!button.isConnected) return;
        const choices = ticket ? network.stations.filter(s =>
          !ticket[3] && ticket[2] && s.name === ticket[0] && s.city === ticket[2]) :
          network.stations.filter(s => [s.name, ...(s.aliases || [])].some(
          n => n === term || stationLabel(n) === term || n.split("（")[0] === term));
        box.innerHTML = choices.length ? '<p>' + (ticket ? '站名与来源地区一致的图鉴档案' : '按名称找到的图鉴档案') + '</p>' + choices.map(s =>
          '<a class="context-link" href="' + stationLink(s.id) + '">' +
          esc(stationLabel(s.name) + (s.city ? " · " + s.city : "")) + '</a>').join("") :
          (ticket ? '<p>暂无同时匹配站名和来源地区的图鉴档案。</p>' +
            '<a class="context-link" href="station-names.html?q=' + encodeURIComponent(term) + '">单独按站名查询</a>' :
            '<p>本站暂无同名或曾用名档案。</p>');
      } catch {
        if (button.isConnected) {button.disabled = false; button.textContent = "重新读取车站档案";}
      }
    };
    box.append(button);
  }
  function render() {
    const term = query.value.trim();
    const matches = !term ? rows : rows.filter(([name, code]) =>
      name.includes(term) || stationLabel(name) === term || code.includes(term.toUpperCase()));
    const pages = Math.max(1, Math.ceil(matches.length / size));
    page = Math.max(1, Math.min(pages, Math.floor(page) || 1));
    const target = new URL(location.href);
    if (term) target.searchParams.set("q", term); else target.searchParams.delete("q");
    if (page > 1) target.searchParams.set("page", String(page)); else target.searchParams.delete("page");
    history.replaceState(null, "", target);
    q("#ticket-status").textContent = "匹配 " + fmt(matches.length) + " 个客票查询地点";
    q(".ticket-table tbody").innerHTML = matches.slice((page-1)*size, page*size).map(([name,code,area,country]) =>
      '<tr><td><a class="context-link" href="station-names.html?q=' + encodeURIComponent(code) + '">' +
      esc(name) + '</a></td><td>' + esc(code) + '</td><td>' + esc([country, area].filter(Boolean).join(' · ') || '待补充') + '</td></tr>').join("");
    q(".ticket-table").hidden = !matches.length;
    pager.hidden = pages === 1;
    q("#ticket-prev").disabled = page === 1;
    q("#ticket-next").disabled = page === pages;
    q("#ticket-position").textContent = page + " / " + pages;
    q("#ticket-page").max = pages;
    q("#ticket-page").value = page;
    const codeMatch = matches.find(([, code]) => code === term.toUpperCase());
    archiveChoices(codeMatch ? codeMatch[0] : term, codeMatch);
  }
  query.oninput = () => {page = 1; render();};
  q("#ticket-prev").onclick = () => {page--; render();};
  q("#ticket-next").onclick = () => {page++; render();};
  pager.onsubmit = event => {event.preventDefault(); page = q("#ticket-page").valueAsNumber; render();};
  render();
}
openTicketNames().catch(() => {q("#ticket-source").textContent = "选站资料暂时无法加载，请刷新重试。";});
