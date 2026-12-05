mountHeader("info");
atlasManifest()
  .then((m) => {
    const s = m.stats;
    const metrics = [
      ["地图百科线路", s.total],
      ["可绘制线路", s.mapped],
      ["独立区段", s.sections],
      ...(s.stations != null ? [["独立车站", s.stations], ["有坐标车站", s.locatedStations]] : []),
      ...(s.junctions != null ? [["线路所", s.junctions], ["联络线档案",s.connectors]] : []),
      ["资料待补充", s.incomplete]
    ];
    q("#as-of").textContent = "资料更新于 " + m.updatedAt + " · 数据版本 " + m.version;
    q("#progress").innerHTML =
      '<div class="metric-grid">' +
      metrics
        .map(
          ([label, n]) =>
            '<div class="metric"><strong>' + fmt(n) + "</strong><span>" + label + "</span></div>"
        )
        .join("") +
      '</div><div class="counts-grid">' +
      Object.entries(m.types)
        .map(
          ([code, name]) =>
            '<a href="catalog.html?type=' +
            encodeURIComponent(code) +
            '">' +
            esc(name) +
            " " +
            fmt(s.byType[code] || 0) +
            "</a>"
        )
        .join("") +
      '<a href="catalog.html?history=1">历史线路 ' +
      fmt(s.historical) +
      "</a></div>";
    q("#active-index").href = m.base + "index.json";
    q("#active-index").download = "线路索引.json";
    q("#active-index").hidden = false;
  })
  .catch(() => (q("#progress").textContent = "无法读取当前统计，请刷新重试。"));

readData("coverage.json").then(c => {
  const groups = [
    ["#parameter-coverage", [
      ["explore.html?tab=services", fmt(c.observations) + " 条带日期的车组记录 · " + fmt(c.observedTrains) + " 个车次"],
      ["explore.html?tab=services", fmt(c.trips) + " 趟车次 · " + c.timetableDate + " 版时刻表"],
      ["line-parameters.html", fmt(c.lineParameters) + " 条线路参数资料"],
      ["explore.html?tab=models", fmt(c.modelParameters) + " 个车型参数页"],
      ["explore.html?tab=allocations", fmt(c.allocations) + " 条配属查询记录"]
    ]],
    ["#nation-coverage", [
      ["railway-directory.html?view=trunks", "主要客运干线 " + fmt(c.trunks)],
      ["railway-directory.html?view=roster", "局集团分组 " + fmt(c.bureaus)],
      ["railway-directory.html?view=roster", "清单原项 " + fmt(c.rosterEntries)],
      ["railway-directory.html?view=facts", "公开线路资料 " + fmt(c.facts)]
    ]]
  ];
  for (const [selector, links] of groups) {
    q(selector).innerHTML = links.map(([href, label]) =>
      '<a href="' + href + '">' + esc(label) + '</a>').join("");
  }
  q("#network-count").textContent = "客运线路清单共 " + fmt(c.network.entries) + " 项，分属 " +
    fmt(c.network.groups) + " 个原始分组。其中 " + fmt(c.network.atlasLines) + " 条独立线路已关联地图百科。";
}).catch(() => {
  for (const id of ["#parameter-coverage", "#nation-coverage", "#network-count"]) {
    q(id).textContent = "统计资料暂时无法读取，请刷新重试。";
  }
});

atlasManifest().then(async (manifest) => {
  if (!manifest.verification) return;
  const data = await atlasRead(manifest.verification);
  const box = q("#verification");
  q("#verification-summary").textContent = data.checkedAt + " 核验 " + fmt(data.lines.length) + " 条线路，补入 " +
    fmt(data.geometrySections) + " 个区段的轨迹。";
  q("#verification-lines").innerHTML = data.lines.map((row) =>
    '<a class="related-entry" href="' + recordLink(row.id) + '#verification"><b>' + esc(row.name) +
    '</b><small>' + esc(row.added[0]) + '</small></a>').join("");
  box.hidden = false;
}).catch(() => {});

readData("station-plans/manifest.json").then(manifest => {
  if (!manifest.views) return;
  const counts = manifest.views;
  const summary = q("#station-coverage-count");
  if (Number.isInteger(counts.referenceViews)) {
    summary.textContent = "已核对 " + fmt(manifest.stations) + " 座车站，其中 " + fmt(counts.referenceViews) +
      " 站可像北京北站、北京南站一样，在站内对照三种图件。全库有 " + fmt(counts.stationWiring) +
      " 站可看车站配线图，" + fmt(counts.platformFigures) + " 站可看站台与股道排列，" +
      fmt(counts.trackMaps) + " 站可看轨道平面图。各图的站区和年代见图注。";
  } else {
    summary.textContent = "已核对 " + fmt(manifest.stations) + " 座车站。站台与股道资料覆盖 " +
      fmt(counts.platformSections) + " 站，轨道平面图覆盖 " + fmt(counts.trackMaps) + " 站。";
  }
  if (Number.isInteger(counts.surveyedPlatformLines)) {
    summary.textContent += "其中 " + fmt(counts.surveyedPlatforms) + " 站用蓝色色块标出站台轮廓，" +
      fmt(counts.surveyedPlatformLines) + " 站仅以蓝线标出站台位置。";
  }
  q("#station-ledger").href = "data/station-plans/" + manifest.version + "/station-views.csv";
  q("#station-coverage").hidden = false;
}).catch(() => {});
