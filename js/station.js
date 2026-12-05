mountHeader("book");
async function station() {
  const id = new URLSearchParams(location.search).get("id");
  const [network, rows] = await Promise.all([atlasRead("network.json"), atlasIndex()]);
  const stop = network.stations.find((s) => s.id === (network.stationRedirects?.[id] || id));
  if (!stop) {
    q("#station").innerHTML =
      '<h1>未找到车站档案</h1><a class="context-link" href="catalog.html">浏览线路图鉴</a>';
    return;
  }
  document.title = stationLabel(stop.name) + " · 中国铁路图鉴";
  const lines = rows.filter((r) => stop.lineIds.includes(r.id));
  const hubs = network.hubs.filter((h) => h.stationIds.includes(stop.id));
  const card = (href, label, detail = "") =>
    '<a class="related-entry" href="' +
    href +
    '"><b>' +
    esc(label) +
    "</b>" +
    (detail ? "<small>" + esc(detail) + "</small>" : "") +
    "</a>";
  const references = (s) =>
    s?.length
      ? '<ul class="references">' +
        s.map((ref) => "<li>" + sourceLink(ref) + "</li>").join("") +
        "</ul>"
      : "";
  const pos = stop.coordinate;
  q("#station").innerHTML =
    '<div class="breadcrumbs"><a href="./">地图探索</a> / <a href="catalog.html">线路图鉴</a> / 车站档案</div><div class="station-heading">' +
    icon("station", 30) +
    "<h1>" +
    esc(stationLabel(stop.name)) +
    '</h1></div><p class="about-intro">' +
    esc(stop.city || "城市待补充") +
    " · " +
    lines.length +
    " 条线路" + (stop.passengerStatus === "notOpen" ? " · 未办理客运" : "") + "</p>" + (stop.aliases?.length ? '<p>曾用名或别名 · ' + esc(stop.aliases.join('、')) + '</p>' : '') +
    (stop.intro ? '<p class="about-intro">' + esc(stop.intro) + '</p>' : '') +
    '<section class="about-block" id="station-plans"><h2>车站图件</h2><div class="station-plan-content"><p>正在加载本站图件…</p></div></section>' +
    '<section class="about-block"><h2>本站关联线路</h2><div class="related-list">' +
    lines
      .map((r) =>
        card(recordLink(r.id) + "#stations", r.name, [r.start, r.end].filter(Boolean).join(" — "))
      )
      .join("") +
    "</div></section>" +
    (stop.accessLines?.length ? '<section class="about-block"><h2>经枢纽或联络线接入</h2><div class="related-list">' +
      stop.accessLines.map((link) => card(recordLink(link.lineId) + '#stations',rows.find((r) => r.id === link.lineId)?.name || link.lineId,link.note)).join('') + '</div></section>' : '') +
    hubs
      .map(
        (h) =>
          '<section class="about-block"><h2><a href="hubs.html?hub=' +
          encodeURIComponent(h.id) + '">' + esc(h.name) +
          '</a></h2><p>同枢纽其他车站</p><div class="chips">' +
          network.stations
            .filter((s) => s.id !== stop.id && h.stationIds.includes(s.id))
            .map(
              (s) =>
                '<a class="context-link" href="' + stationLink(s.id) + '">' + esc(stationLabel(s.name)) + "</a>"
            )
            .join("") +
          "</div>" +
          (h.sources?.length ? '<details class="section-row"><summary>枢纽资料来源</summary>' + references(h.sources) + '</details>' : "") +
          "</section>"
      )
      .join("") +
    '<section class="about-block"><h2>车站位置</h2><div id="station-position"><p>正在核对车站位置…</p></div>' +
    '</section><section class="about-block"><h2>资料与探索</h2>' +
    references(stop.sources) +
    '<a class="primary" href="explore.html?tab=services&amp;searchBy=station&amp;q=' +
    encodeURIComponent(stop.name) + '">查询本站始发或终到的车次</a></section>';
  if (location.hash === "#station-plans") q("#station-plans").scrollIntoView();
  const verified = await showStationPlans(stop);
  const usePlanPoint = Boolean(verified?.preferForStationPlan);
  const point = usePlanPoint ? verified.coordinate : pos || verified?.coordinate;
  const sourceMatches = verified?.coordinate && point &&
    point.every((value, i) => Math.abs(value - verified.coordinate[i]) < 0.0002);
  q("#station-position").innerHTML = point
    ? '<div class="station-map" id="station-map"></div><p class="subtle-note">' +
      (stop.positionScope ? esc(stop.positionScope) + ' · ' : usePlanPoint ? '站场图参考位置 · ' : '') + 'WGS84 · ' +
      point.map(v => Number(v).toFixed(5)).join(", ") +
      (sourceMatches ? ' · ' + sourceLink({title:"站位来源",url:verified.url}) : '') + '</p>'
    : '<p>车站坐标待补充。</p>';
  if (point) {
    const map = newMap("station-map").setView([point[1], point[0]], 7);
    addBase(map);
    labels(map);
    L.circleMarker([point[1], point[0]], {
      radius: 7,
      color: "#fff",
      weight: 3,
      fillColor: "#234f42",
      fillOpacity: 1
    })
      .addTo(map)
      .bindTooltip(esc(stationLabel(stop.name)), { permanent: true, direction: "top" });
    L.control.zoom({ position: "topright", zoomInTitle: "放大", zoomOutTitle: "缩小" }).addTo(map);
    map.scrollWheelZoom.disable();
  }
}
station().catch((e) => {
  console.error(e);
  q("#station").textContent = "车站资料加载失败，请刷新重试。";
});
