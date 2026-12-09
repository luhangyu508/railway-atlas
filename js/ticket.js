"use strict";

(() => {
  mountHeader("ticket");
  const $ = id => document.getElementById(id);
  const editor=$("ticket-form"), canvas=$("ticket-canvas"), status=$("ticket-status");
  const dateNow=new Date();
  const today=[dateNow.getFullYear(),String(dateNow.getMonth()+1).padStart(2,"0"),String(dateNow.getDate()).padStart(2,"0")].join("-");
  const field=(key,label,value,config={})=>({key,label,value,...config});
  const pick=(key,label,options,value,config={})=>field(key,label,value??options[0],{options,...config});
  const suggest=(key,label,value,items,config={})=>field(key,label,value,{items,...config});
  const seatClasses="二等座 一等座 商务座 特等座 硬座 软座 硬卧 软卧 动卧 高级动卧 高级软卧 一等卧 二等卧 观光座 包厢硬卧 一等软座 二等软座 棚车".split(" ");
  const groups=[
    ["票面样式与行程",true,[
      pick("ticketStyle","客票样式",["红色斜纹纪念票","蓝色圆角磁票"],"蓝色圆角磁票"),
      field("issue","票号","E059983",{max:18}),
      field("gate","检票口","A13",{max:16}),
      field("from","出发站","东京",{list:"ticket-stations",required:true}),
      field("fromForeign","出发站外文","Tokyo",{max:60}),
      field("train","车次","Z1140",{max:16,required:true}),
      field("to","到达站","上海松江",{list:"ticket-stations",required:true}),
      field("toForeign","到达站外文","Shanghaisongjiang",{max:60}),
      field("date","乘车日期",today,{type:"date",required:true}),
      field("time","发车时间","11:55",{type:"time"}),
      field("price","票面金额","1540",{type:"number",min:0,max:99999,step:0.1})
    ]],
    ["席位与票种",false,[
      field("coach","车厢","04",{max:8}),
      field("seat","席位号","012",{max:12}),
      pick("berth","铺位",["","上铺","中铺","下铺"],"上铺"),
      suggest("climate","空调类型","新空调",["新空调","空调","非空调"]),
      suggest("seatClass","席别","硬卧",seatClasses),
      pick("category","票种标记",["全价","孩","学","军","半","团","赠","折"],"学"),
      pick("payment","售票方式",["网","现","银","微","补","赠"],"网")
    ]],
    ["纪念信息",false,[
      pick("showPassenger","乘车人信息",["隐藏","显示纪念称呼"],"显示纪念称呼"),
      field("alias","纪念称呼","",{max:18,placeholder:"选填；不会加入分享链接"}),
      field("idTail","纪念编号末四位","",{max:4,placeholder:"选填，不要填写完整证件号码"}),
      suggest("adText","票面寄语","中国铁路祝您旅途愉快",["中国铁路祝您旅途愉快","山河万里，一路好景","把这一程写进回忆"],{max:60,wide:true}),
      field("serial","底部纪念编号","45364000010301E059983",{max:32,wide:true})
    ]]
  ];
  const defs=groups.flatMap(group=>group[2]);
  const inputs=new Map(),defaults=Object.fromEntries(defs.map(d=>[d.key,d.value]));
  let state={...defaults},zoom=1,pending=false,basket=[];
  const storageKey="cra.ticket.print.v1";
  const examples=[
    {from:"东京",fromForeign:"Tokyo",to:"上海松江",toForeign:"Shanghaisongjiang",train:"Z1140",time:"11:55",coach:"04",seat:"012",berth:"上铺",price:"1540",seatClass:"硬卧"},
    {from:"北京南",fromForeign:"Beijingnan",to:"上海虹桥",toForeign:"Shanghai Hongqiao",train:"G1",time:"08:00",coach:"06",seat:"08A",berth:"",price:"553",seatClass:"二等座"},
    {from:"广州南",fromForeign:"Guangzhounan",to:"深圳北",toForeign:"Shenzhenbei",train:"G6201",time:"09:16",coach:"03",seat:"05F",berth:"",price:"74.5",seatClass:"二等座"}
  ];
  function option(value){const node=document.createElement("option");node.value=value;node.textContent=value||"不显示";return node;}
  function createField(d,grid){
    const label=document.createElement("label");label.className="ticket-field"+(d.wide?" wide":"");
    const title=document.createElement("span");title.textContent=d.label;label.append(title);
    const node=document.createElement(d.options?"select":d.type==="textarea"?"textarea":"input");
    if(d.options)d.options.forEach(value=>node.append(option(value)));else if(node.tagName==="INPUT")node.type=d.type||"text";
    if(d.items){const list=document.createElement("datalist");list.id="tk-options-"+d.key;d.items.forEach(value=>list.append(option(value)));editor.append(list);node.setAttribute("list",list.id);}
    if(d.list)node.setAttribute("list",d.list);
    if(d.placeholder)node.placeholder=d.placeholder;
    if(d.required)node.required=true;
    node.id="tk-"+d.key;node.name=d.key;
    if(node.type==="number"){node.min=d.min;node.max=d.max;node.step=d.step;}else if(!d.options)node.maxLength=d.max||45;
    label.append(node);grid.append(label);inputs.set(d.key,node);
  }
  for(const [name,open,fields] of groups){
    const block=document.createElement("details"),heading=document.createElement("summary"),grid=document.createElement("div");
    block.className="ticket-group";block.open=open;heading.textContent=name;grid.className="ticket-fields";
    fields.forEach(def=>createField(def,grid));block.append(heading,grid);editor.append(block);
  }
  const stationList=document.createElement("datalist");stationList.id="ticket-stations";editor.append(stationList);
  const routeNames=[...new Set(examples.flatMap(item=>[item.from,item.to]))];let stationNames=routeNames,stationLoad;
  function updateStations(term){const names=stationNames.filter(name=>!term||name.includes(term)).slice(0,70);stationList.replaceChildren(...names.map(option));}
  function stationFocus(event){
    if(event.target.list!==stationList)return;
    updateStations(event.target.value);
    if(!stationLoad)stationLoad=fetch("data/ticket-station-names.json").then(response=>{if(!response.ok)throw new Error("station index");return response.json();}).then(data=>{
      stationNames=[...new Set([...routeNames,...(data.rows||[]).map(row=>row[0])])];updateStations(event.target.value);
    }).catch(()=>{stationLoad=null;});
  }
  editor.addEventListener("focusin",stationFocus);
  function normalize(raw){
    const out={...defaults};
    for(const def of defs){
      if(!raw||typeof raw[def.key]!=="string")continue;
      let value=raw[def.key];
      if(def.key==="ticketStyle"&&!value)value=String(raw.paper||"").includes("红")?"红色斜纹纪念票":"蓝色圆角磁票";
      if(def.options&&!def.options.includes(value))continue;
      if(def.type==="date"&&value&&!/^\d{4}-\d{2}-\d{2}$/.test(value))continue;
      if(def.type==="time"&&value&&!/^([01]\d|2[0-3]):[0-5]\d$/.test(value))continue;
      if(def.type==="number"&&value&&(!Number.isFinite(+value)||+value<def.min||+value>def.max))continue;
      out[def.key]=value.slice(0,def.type==="number"?12:def.options?80:def.max||45);
    }
    if(raw&&!raw.ticketStyle)out.ticketStyle=String(raw.paper||"").includes("红")?"红色斜纹纪念票":"蓝色圆角磁票";
    return out;
  }
  function draw(){
    pending=false;ticketArt.draw(canvas,state);
    canvas.setAttribute("aria-label",`${state.ticketStyle}，${state.from}至${state.to}，${state.train}次，${state.date} ${state.time}`);
  }
  function schedule(){if(!pending){pending=true;requestAnimationFrame(draw);}}
  function load(raw){state=normalize(raw);inputs.forEach((node,key)=>{node.value=state[key];});draw();}
  function announce(message){status.textContent=message;}
  function ready(){
    const invalid=Array.from(editor.elements).find(node=>node.willValidate&&!node.checkValidity());
    if(!invalid)return true;
    invalid.closest("details").open=true;invalid.focus();invalid.reportValidity();announce("请检查"+invalid.closest("label").querySelector("span").textContent+"。");return false;
  }
  function update(event){
    const node=event.target,key=node.name;if(!inputs.has(key))return;state[key]=node.value;
    if((key==="from"||key==="to")&&node.list===stationList){
      const match=examples.find(item=>item.from===node.value||item.to===node.value);
      if(match){const foreign=key+"Foreign";state[foreign]=match[foreign];inputs.get(foreign).value=state[foreign];}
    }
    if(node.list===stationList)updateStations(node.value);
    if(node.type==="number"&&!node.validity.valid){announce("请检查金额范围。");return;}
    $("ticket-transfer").hidden=true;announce("");schedule();
  }
  editor.addEventListener("input",update);editor.addEventListener("submit",event=>event.preventDefault());
  function setZoom(value){zoom=Math.min(1.8,Math.max(.6,Math.round(value*10)/10));canvas.style.width=(zoom*100)+"%";$("zoom-value").textContent=Math.round(zoom*100)+"%";$("zoom-out").disabled=zoom<=.6;$("zoom-in").disabled=zoom>=1.8;}
  $("zoom-out").onclick=()=>setZoom(zoom-.2);$("zoom-in").onclick=()=>setZoom(zoom+.2);
  let exampleIndex=-1;
  $("sample-ticket").onclick=()=>{
    exampleIndex=(exampleIndex+1)%examples.length;
    load({...state,...examples[exampleIndex],issue:"E059983",serial:"45364000010301E059983"});
    $("ticket-transfer").hidden=true;announce("已载入可编辑的纪念票样例。" );
  };
  $("reset-ticket").onclick=()=>{
    const url=new URL(location.href);url.hash="";history.replaceState(null,"",url);load(defaults);$("ticket-transfer").hidden=true;announce("已恢复默认票样。");
  };
  function safeName(value){return String(value||"").replace(/[^\p{L}\p{N}-]/gu,"").slice(0,24);}
  $("save-ticket").onclick=()=>{
    if(!ready())return;
    const output=document.createElement("canvas");ticketArt.draw(output,state,2);
    output.toBlob(blob=>{
      if(!blob){announce("图像生成失败，请重试。");return;}
      const url=URL.createObjectURL(blob),link=document.createElement("a");link.href=url;
      link.download=[state.date,safeName(state.from),safeName(state.to),state.ticketStyle.includes("红色")?"红色斜纹":"蓝色圆角","纪念票"].join("-")+".png";
      document.body.append(link);link.click();link.remove();
      const area=$("ticket-transfer"),picture=new Image();picture.alt="可长按保存的纪念票样图像";picture.src=url;
      const details=document.createElement("details"),summary=document.createElement("summary");summary.textContent="手机长按保存图像";details.append(summary,picture);area.replaceChildren(details);area.hidden=false;
      setTimeout(()=>URL.revokeObjectURL(url),60000);announce("已生成 3200 × 2000 PNG 纪念票样。");
    },"image/png");
  };
  function shareURL(){
    const data={};defs.forEach(def=>{if(def.key==="date"||state[def.key]!==defaults[def.key])data[def.key]=state[def.key];});
    delete data.alias;delete data.idTail;
    const url=new URL(location.href);url.search="";url.hash="ticket="+encodeURIComponent(JSON.stringify({v:2,data}));return url.href;
  }
  $("share-ticket").onclick=async()=>{
    if(!ready())return;const href=shareURL();
    try{await navigator.clipboard.writeText(href);$("ticket-transfer").hidden=true;announce("已复制分享链接；纪念称呼和乘车人个人信息未包含在内。");}
    catch{const input=document.createElement("input");input.value=href;input.readOnly=true;input.setAttribute("aria-label","票面分享链接");const area=$("ticket-transfer");area.replaceChildren(input);area.hidden=false;input.select();announce("请复制选中的链接；纪念称呼和乘车人个人信息未包含在内。");}
  };
  function loadShare(){
    if(!location.hash.startsWith("#ticket=")){load(defaults);return;}
    try{
      if(location.hash.length>30000)throw new Error("size");
      const content=JSON.parse(decodeURIComponent(location.hash.slice(8)));
      if(![1,2].includes(content?.v)||!content.data||Array.isArray(content.data)||typeof content.data!=="object")throw new Error("format");
      load(content.data);announce("已载入分享的票面。");
    }catch{load(defaults);announce("分享链接无效，已显示默认票样。");}
  }
  function listItem(item,index){
    const li=document.createElement("li"),edit=document.createElement("button"),remove=document.createElement("button");
    li.append(document.createTextNode(`${item.data.from} → ${item.data.to} · ${item.data.train}`));
    edit.type=remove.type="button";edit.textContent="编辑";remove.textContent="移除";
    edit.onclick=()=>{load(item.data);announce("已载入打印清单中的票面。");};
    remove.onclick=()=>{basket.splice(index,1);saveBasket();};li.append(edit,remove);return li;
  }
  function showBasket(){$("list-count").textContent=String(basket.length);$("list-empty").hidden=!!basket.length;$("list-items").replaceChildren(...basket.map(listItem));$("clear-list").disabled=!basket.length;}
  function saveBasket(){try{localStorage.setItem(storageKey,JSON.stringify(basket));}catch{announce("本次清单仍可打印，浏览器未保存清单。");}showBasket();}
  $("add-ticket").onclick=()=>{if(!ready())return;if(basket.length>=80){announce("单份清单最多收录 80 张票样。");return;}basket.push({data:{...state}});announce("已加入本机打印清单。");saveBasket();};
  $("clear-list").onclick=()=>{basket=[];saveBasket();announce("已清空本机打印清单。");};
  function preparePrint(){
    const sheets=$("print-sheets"),items=basket.length?basket:[{data:state}],orientation=$("print-orientation").value,width=$("print-width").value;
    const landscape=orientation==="横向",wide=Number(width)>86,perPage=landscape?(wide?6:9):8;
    const signature=JSON.stringify({items,orientation,width});
    document.body.classList.toggle("ticket-print-landscape",landscape);document.body.classList.toggle("ticket-print-wide",wide);sheets.style.setProperty("--ticket-width",width+"mm");
    if(sheets.childElementCount&&sheets.dataset.signature===signature)return;
    sheets.dataset.signature=signature;sheets.replaceChildren();let page;
    items.forEach((item,index)=>{if(index%perPage===0){page=document.createElement("div");page.className="ticket-print-page";sheets.append(page);}const out=document.createElement("canvas");ticketArt.draw(out,item.data,.5);page.append(out);});
  }
  window.addEventListener("beforeprint",preparePrint);
  window.addEventListener("afterprint",()=>{$("print-sheets").replaceChildren();document.body.classList.remove("ticket-print-landscape","ticket-print-wide");});
  $("print-tickets").onclick=()=>{if(!basket.length&&!ready())return;preparePrint();window.print();};
  try{const stored=JSON.parse(localStorage.getItem(storageKey));if(Array.isArray(stored))basket=stored.slice(0,80).filter(item=>item&&typeof item.data==="object").map(item=>({data:normalize(item.data)}));}catch{}
  loadShare();showBasket();setZoom(1);addEventListener("hashchange",loadShare);
})();
