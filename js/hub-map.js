"use strict";

function drawHubMap(data, nodes) {
  const routes = new Map(data.routes.map(r => [r.id, r]));
  const drawn = new Set(data.tracks.flatMap(f => f.properties.lineIds));
  const places = [...data.stations.map(s => ({...s, station:true})), ...nodes.filter(n => n.statusCode === "operating")].filter(s => s.coordinate);
  if (!places.length && !drawn.size) return;
  q("#hub-map-panel").hidden = false;
  const legend = q("#hub-map-panel .hub-legend");
  const routeTypes = new Set(data.routes.filter(r => r.role !== "connector" && drawn.has(r.id)).map(r => r.type));
  for (const f of data.tracks) if (f.properties.railType) routeTypes.add(f.properties.railType);
  for (const type of routeTypes) {
    const entry = document.createElement("span"), swatch = document.createElement("i");
    const category = types[type] || types.other;
    swatch.className = "connector-key";
    swatch.style.backgroundColor = category.color;
    entry.append(swatch, category.label);
    legend.append(entry);
  }
  const select = q("#hub-map-choice");
  for (const [label, connectors] of [["联络线",true],["接入线路",false]]) {
    const group = document.createElement("optgroup");
    group.label = label;
    for (const r of routes.values()) {
      if ((r.role === "connector") === connectors && drawn.has(r.id)) group.append(new Option(r.name,r.id));
    }
    if (group.children.length) select.append(group);
  }
  const map = newMap("hub-map");
  map.setMaxZoom(16);
  addBase(map);
  L.control.zoom({position:"topright",zoomInTitle:"放大",zoomOutTitle:"缩小"}).addTo(map);
  L.control.scale({imperial:false}).addTo(map);
  map.scrollWheelZoom.disable();
  const bounds = L.latLngBounds([]);
  const layers = data.tracks.map(feature => {
    const ids = feature.properties.lineIds;
    const connector = ids.some(id => routes.get(id).role === "connector");
    const color = connector ? "#ac561a" : (types[feature.properties.railType || routes.get(ids[0]).type] || types.other).color;
    const layer = L.geoJSON(feature,{style:{color,weight:connector?5:3},smoothFactor:.25}).addTo(map);
    layer.bindTooltip(esc(ids.map(id=>routes.get(id).name).join(" / ")),{sticky:true});
    layer.bindPopup("<strong>"+esc(feature.properties.sectionName)+"</strong><p>"+ids.map(id=>'<a href="'+recordLink(id)+'">'+esc(routes.get(id).name)+'</a>').join(" · ")+"</p>");
    bounds.extend(layer.getBounds());
    return {layer,ids,connector};
  });
  const markers = places.map(s => {
    const label = s.station ? stationLabel(s.name) : s.name;
    const [lon,lat] = s.coordinate;
    const marker = L.marker([lat,lon],{title:label,alt:label,icon:L.divIcon({
      className:"hub-pin "+(s.station?"hub-stop":"hub-junction"),html:"<i></i>",iconSize:[22,22],iconAnchor:[11,11]
    })}).bindPopup('<a href="'+(s.station?stationLink(s.id):junctionLink(s.id))+'">'+esc(label)+' · 查看档案</a>').addTo(map);
    bounds.extend(marker.getLatLng());
    return {label,marker};
  });
  function labelPlaces() {
    const used = [];
    for (const {marker,label} of markers) {
      const pos = marker.getLatLng(), pt = map.latLngToContainerPoint(pos);
      const show = map.getBounds().contains(pos) && !used.some(p=>Math.abs(pt.x-p.x)<100 && Math.abs(pt.y-p.y)<25);
      if (show) used.push(pt);
      if (marker.getTooltip()?.options.permanent === show) continue;
      marker.unbindTooltip().bindTooltip(esc(label),{direction:"right",offset:[7,0],permanent:show});
    }
  }
  function focus() {
    const id = select.value, local = L.latLngBounds([]);
    for (const {layer,ids,connector} of layers) {
      const selected = ids.includes(id);
      layer.setStyle({opacity:id && !selected ? .35:1,weight:selected?7:connector?5:3});
      if (selected) local.extend(layer.getBounds());
      if (selected || (!id && connector)) layer.bringToFront();
    }
    map.fitBounds(local.isValid()?local:bounds,{padding:[30,30],maxZoom:id?14:13,animate:false});
    labelPlaces();
    const r = routes.get(id);
    q("#hub-map-route").innerHTML = r ? esc([r.start,r.end].filter(Boolean).join(" — "))+' · <a href="'+recordLink(id)+'">'+esc(r.name)+'档案</a>' : "";
  }
  map.on("moveend", labelPlaces);
  select.onchange = focus;
  focus();
}
