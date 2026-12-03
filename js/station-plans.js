const stationViewNames = {
  wiring: "配线图",
  platforms: "站台与股道",
  tracks: "轨道平面图"
};

function stationPlanView(plan) {
  if (plan.view) return plan.view;
  if (plan.kind !== "wiki") return "tracks";
  return /^platforms?-/.test(plan.src) || plan.title.includes("站台与股道") ? "platforms" : "wiring";
}

function platformOrder(groups) {
  if (!groups?.length) return "";
  const labels = {platform: "站台", track: "股道", note: "说明"};
  const content = groups.map(group =>
    (group.name ? "<h4>" + esc(group.name) + "</h4>" : "") +
    '<ol class="platform-sequence">' + group.rows.map(row =>
      '<li><small>' + esc(labels[row.kind] || "说明") + '</small><span>' + esc(row.label) + '</span></li>'
    ).join("") + "</ol>").join("");
  return '<details class="platform-order"><summary>按顺序查看站台与股道</summary>' + content + "</details>";
}

function stationFigure(plan, index, root, station) {
  const links = [sourceLink({title: plan.license, url: plan.licenseUrl}),
    sourceLink({title: "图形来源", url: plan.diagramUrl || plan.sourceUrl})];
  if (plan.dataFile) links.push('<a download href="' + esc(root + 'source/' + plan.dataFile) + '">轨道源数据</a>');
  if (plan.platformDataFile) links.push('<a download href="' + esc(root + 'source/' + plan.platformDataFile) + '">站台轮廓数据</a>');
  for (const [i, url] of (plan.scopeSources || []).entries()) links.push(sourceLink({title: "范围依据 " + (i + 1), url}));
  if (plan.projectUrl) links.push(sourceLink({title: "项目资料", url: plan.projectUrl}));
  if (plan.creditsFile) links.push('<a href="' + esc(root + 'assets/' + plan.creditsFile) +
    '" target="_blank" rel="noopener">逐图署名</a>');
  const context = plan.kind === "construction" ? "在建线位" : "";
  const caption = [context, plan.title].filter(Boolean).join(" · ");
  return '<figure class="plan-figure"><button type="button" class="plan-preview" data-open-plan="' + index +
    '" aria-label="' + esc("放大" + caption) + '"><img loading="lazy" decoding="async" width="' + Number(plan.width) +
    '" height="' + Number(plan.height) + '" src="' + esc(root + "assets/" + plan.src) + '" alt="' +
    esc(stationLabel(station.name) + " · " + caption) + '"><span>放大查看</span></button><figcaption><strong>' +
    esc(caption) + '</strong>' + (plan.scope ? '<p>' + esc(plan.scope) + '</p>' : '') +
    '<small>' + [esc(plan.credit), esc(plan.date || ""), ...links].filter(Boolean).join(" · ") + '</small></figcaption></figure>' + platformOrder(plan.orderedGroups);
}

function platformFacts(facts, article) {
  if (!facts?.length) return "";
  const groups = new Map();
  for (const fact of facts) {
    const url = fact.sourceUrl || article?.url || "";
    const scope = fact.scope || "";
    const key = JSON.stringify([url, scope]);
    if (!groups.has(key)) {
      const label = fact.sourceLabel || (url.includes("wikipedia.org/") ? "维基百科" : "资料来源");
      groups.set(key, {url, scope, label, facts: []});
    }
    groups.get(key).facts.push(fact);
  }
  return [...groups.values()].map(group => {
    const rows = group.facts.map(fact => '<tr><th scope="row">' + esc(fact.label) +
      '</th><td>' + esc(fact.value) + '</td></tr>').join("");
    const citation = group.url ? sourceLink({title: group.label, url: group.url}) : "";
    return '<table class="platform-facts"><caption>' + esc(group.scope || "站场资料") +
      '</caption><tbody>' + rows + '</tbody></table>' + (citation ? '<p class="plan-attribution">' + citation + '</p>' : '');
  }).join("");
}

function installStationViewer(content) {
  const dialog = content.querySelector("dialog");
  const large = dialog.querySelector("img"), zoom = dialog.querySelector("[data-zoom]");
  const viewport = dialog.querySelector(".plan-viewport");
  function setZoom(enlarged) {
    viewport.classList.toggle("enlarged", enlarged);
    zoom.setAttribute("aria-pressed", String(enlarged));
    zoom.textContent = enlarged ? "适应窗口" : "放大细节";
    viewport.scrollTo(0, 0);
  }
  content.addEventListener("click", event => {
    const opener = event.target.closest("[data-open-plan]");
    if (!opener) return;
    const preview = opener.querySelector("img");
    large.src = preview.src;
    large.alt = preview.alt;
    dialog.querySelector("strong").textContent = preview.alt;
    setZoom(false);
    dialog.showModal();
  });
  zoom.onclick = () => setZoom(!viewport.classList.contains("enlarged"));
  dialog.querySelector("[data-close]").onclick = () => dialog.close();
}

async function showStationPlans(stop) {
  const content = document.querySelector("#station-plans .station-plan-content");
  try {
    const manifest = await readData("station-plans/manifest.json");
    const folder = "station-plans/" + manifest.version + "/";
    const first = stop.id.slice(3, 4);
    const shard = /^[0-9a-f]$/.test(first) ? first :
      ([...stop.id].reduce((sum, c) => sum + c.codePointAt(0), 0) % 16).toString(16);
    const records = await readData(folder + shard + ".json");
    const record = records[stop.id] || {plans: []};
    const body = {wiring: [], platforms: [], tracks: []};
    for (const [i, plan] of record.plans.entries()) {
      body[stationPlanView(plan)].push(stationFigure(plan, i, "data/" + folder, stop));
    }
    const embedded = new Set(record.plans.filter(p => p.kind === "wiki" && stationPlanView(p) === "wiring")
      .map(p => p.diagramUrl || p.sourceUrl));
    for (const ref of record.wiringSources || []) {
      if (embedded.has(ref.diagramUrl || ref.sourceUrl)) continue;
      body.wiring.push('<p class="plan-origin">' + sourceLink({title: ref.title ? "查看维基原图 · " + ref.title : "查看维基百科配线图", url: ref.diagramUrl || ref.sourceUrl}) +
        (ref.scope ? '<small>' + esc(ref.scope) + '</small>' : '') + '</p>');
    }
    const facts = platformFacts(record.facts, record.article);
    if (facts) body.platforms.push(facts);
    const views = Object.keys(body).filter(key => body[key].length);
    const nav = views.length > 1 ? '<nav class="station-view-nav" aria-label="本站图件">' + views.map(key =>
      '<a data-plan="' + key + '" href="#station-' + key + '">' + stationViewNames[key] + '</a>').join("") + '</nav>' : '';
    const review = record.review;
    const note = review ? '<p>' + esc(review.text) + '</p><p class="plan-attribution">' +
      sourceLink({title:review.sourceLabel, url:review.sourceUrl}) + (review.relatedStationId ?
      ' · <a href="' + stationLink(review.relatedStationId) + '#station-plans">' + esc(review.relatedLabel) + '</a>' : '') + '</p>' : '';
    const sections = views.map(key => '<section class="station-view" id="station-' + key + '"><h3>' +
      stationViewNames[key] + '</h3>' + body[key].join("") + '</section>').join("");
    content.innerHTML = nav + note + (sections || '<p>本站暂无可展示的站场图件或站台资料。</p>') +
      (record.article ? '<p class="plan-attribution">' + sourceLink({title:"维基百科 · " + record.article.title, url:record.article.url}) + '</p>' : '');
    if (record.plans.length) {
      content.insertAdjacentHTML("beforeend", '<dialog class="plan-dialog" aria-label="车站图件大图"><div class="plan-toolbar"><strong></strong>' +
        '<button type="button" data-zoom aria-pressed="false">放大细节</button><button type="button" data-close autofocus>关闭</button></div>' +
        '<div class="plan-viewport" tabindex="0" aria-label="图件浏览区域"><img alt=""></div></dialog>');
      installStationViewer(content);
    }
    if (views.some(key => location.hash === "#station-" + key)) document.getElementById(location.hash.slice(1)).scrollIntoView();
    return record.position;
  } catch (error) {
    console.error(error);
    content.textContent = "图件资料加载失败，请刷新重试。";
  }
}
