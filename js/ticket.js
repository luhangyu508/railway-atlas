"use strict";

(() => {
  mountHeader("ticket");
  const $ = id => document.getElementById(id);
  const editor = $("ticket-form"), canvas = $("ticket-canvas"), status = $("ticket-status");
  const currentDate = new Date();
  const today = [currentDate.getFullYear(),String(currentDate.getMonth()+1).padStart(2,"0"),String(currentDate.getDate()).padStart(2,"0")].join("-");
  // Seat names include the vocabulary of MoeRail's MIT-licensed ticket module.
  const seatClasses = "二等座 一等座 商务座 特等座 硬座 软座 硬卧 软卧 动卧 高级动卧 高级软卧 一等卧 二等卧 硬卧代硬座 软卧代软座 观光座 包厢硬卧 一等软座 二等软座 鸳鸯软座 鸳鸯软卧 混编硬座 混编硬卧 包厢软座 特等软座 四人软包 二人软包 一人软包 一等双软 二等双软 混编软座 混编软卧 多功能座 一等包座 二等包座 棚车 一等/First-Class 二等/Second-Class".split(" ");
  const field = (key, label, value, config = {}) => ({key,label,value,...config});
  const pick = (key,label,options,value,config = {}) => field(key,label,value ?? options[0],{options,...config});
  const suggest = (key,label,value,items,config={}) => field(key,label,value,{items,...config});
  const groups = [
    ["行程",true,[
      pick("family","票面版型",["计算机客票","卡片式客票","II 型客票（1984）","JR 风格旅行票"]),
      pick("edition","计算机客票版式",["1996版","1997版","2000版","2006版","2007版","和谐号版","2009版","2011版","2015版","2022版","通用版"],"2022版"),
      field("from","出发站","北京南",{list:"ticket-stations",required:true}),
      field("to","到达站","上海虹桥",{list:"ticket-stations",required:true}),
      field("train","车次","G1",{max:16,required:true}),
      field("date","乘车日期",today,{type:"date",required:true}),
      field("time","发车时间","08:00",{type:"time"}),
      field("price","票面金额","",{type:"number",min:0,max:99999,step:0.01,placeholder:"输入金额"}),
      field("fromForeign","出发站外文","Beijingnan",{max:60}),
      field("toForeign","到达站外文","Shanghai Hongqiao",{max:60}),
      pick("japanKind","日式券种",["乗車券","特急券","急行券","寝台券","入場券","指定席券","グリーン券"]),
      pick("prefix","车次字头",["自定义","G","D","C","S","Z","T","K","N","Y","L","A","I","P","Q","W","V","X"])
    ]],
    ["车厢与席位",false,[
      field("coach","车厢","06",{max:8}),
      field("seat","座位号","08A",{max:12}),
      suggest("seatClass","席别","二等座",seatClasses),
      pick("seatMode","席位安排",["指定座位","无座","无号","准乘","不对号入座"]),
      pick("berth","卧铺铺位",["","上铺","中铺","下铺"]),
      pick("deck","双层车厢",["","上层","下层"]),
      suggest("climate","空调类型","",["新空调","空调","非空调"]),
      pick("category","票种标记",["全价票","孩","学","军","探","半","兵","红","学返","团","团优","返","赠","折","惠","补","残","挂失补","纪念票"])
    ]],
    ["经由与售票",false,[
      pick("through","通票样式",["普通车票","旧式通票","新版通票"]),
      field("via","经由 / 中转站","",{list:"ticket-stations",max:60}),
      suggest("viaType","中转列车种别","",["普客到底","普快到底","特快到底"]),
      pick("deadhead","回送车次",["否","是"]),
      field("seller","售票处","",{max:32}),field("gate","检票口","",{max:16}),
      pick("displayTop","票面顶部",["中国铁路图鉴","检票口","售票站","不显示"]),
      pick("cornerInfo","右上角信息",["不显示","售票处","检票口","售票处 + 检票口"],"售票处"),
      pick("international","联运标记",["无","国际联运（纪念）","港澳联运（纪念）"],"无"),
      pick("validity","有效信息",["限乘当日当次车","中途下车失效","在2日内有效","在3日内有效","随原票使用","随原票使用有效","随乘车证使用","不显示"],"限乘当日当次车"),
      pick("refundText","附加说明",["不显示","仅供报销使用","变更到站","退票费","中转签证","乘车证签证","始发改签","乘车纪念"],"不显示"),
      pick("hk","香港西九龙发售样式",["否","是"]),
      suggest("payment","售票方式","",["网","现","微","银","支","京","工","农","中","招","建","赠","补","国际联运","列车补票","到站补票"]),
      pick("showPassenger","乘车人信息",["隐藏","显示姓名和证件尾号"],"隐藏"),
      field("alias","乘车人姓名或纪念称呼","",{max:18,placeholder:"仅在票面显示；不会写入分享链接"}),
      suggest("idType","证件种类","中国铁路纪念票（JN）",["居民身份证（JM）","中国护照（HZ）","外国护照（WH）","港澳通行证（NG）","大陆居民往来台湾通行证（NT）","港澳居民来往内地通行证（GN）","台湾居民来往大陆通行证（TN）","其他（QT）","调度命令（DL）","中国铁路纪念票（JN）"]),
      field("idTail","证件末四位（选填）","",{max:4,placeholder:"最多四位，不要输入完整号码"}),
      field("country","国家或地区代码","",{max:6}),
      suggest("extra","行程附注","",["乘车纪念","随原票使用","中转签证","始发改签","变更到站","全程留念"],{max:65})
    ]],
    ["票纸与印刷",false,[
      pick("paper","票纸",["磁纸蓝票","磁纸红票","软纸蓝票","软纸红票","无底色软纸","无底色磁纸"]),
      pick("frame","边框",["显示","隐藏"]),
      pick("stationStyle","站名字体",["无衬线体","衬线体"]),
      pick("arrow","箭头样式",["现代","旧式"]),
      field("shiftX","横向偏移（像素）","0",{type:"number",min:-12,max:12,step:1}),
      field("shiftY","纵向偏移（像素）","0",{type:"number",min:-12,max:12,step:1}),
      field("mark","附加水印文字","",{max:24}),
      pick("showQR","二维码",["隐藏","显示纪念二维码"],"隐藏"),
      field("qrData","二维码纪念内容","",{max:180,wide:true,placeholder:"可填纪念文字；不要填身份证号、订单号或真实车票数据"}),
      field("issue","纪念票号","ATLAS 0001",{max:22}),
      pick("showBarcode","装饰条纹",["隐藏","显示纪念条纹"],"显示纪念条纹"),
      field("customId","自定标识码","",{max:24}),
      field("machine","售票机 / TMIS 标记","",{max:22}),
      field("settle","结账日期","",{type:"date"}),
      suggest("adText","票面寄语","山河万里，一路好景",["山河万里，一路好景","把这一程写进回忆","一路顺风，旅途愉快"],{max:100,wide:true}),
      pick("adAlign","寄语排列",["左对齐","居中","右对齐","靠边铺开","等距铺开","最优铺开"]),
      pick("adBorder","寄语边框",["显示","隐藏"]),
      field("backText","背面留言","",{type:"textarea",max:240,wide:true,placeholder:"写下这段铁路旅行的回忆"})
    ]]
  ];
  const defs = groups.flatMap(group => group[2]);
  const inputs = new Map(), defaults = Object.fromEntries(defs.map(d => [d.key,d.value]));
  let state = {...defaults}, back = false, zoom=1, pending = false;
  let basket=[];
  const key = "cra.ticket.print.v1";
  const samples = [
    ["北京南","上海虹桥","Beijingnan","Shanghai Hongqiao","G1","08:00","二等座","磁纸蓝票","2022版"],
    ["广州","北京西","Guangzhou","Beijingxi","T16","16:30","硬卧","软纸红票","2000版"],
    ["成都东","重庆北","Chengdudong","Chongqingbei","D5102","10:15","一等座","磁纸蓝票","2011版"],
    ["哈尔滨","满洲里","Harbin","Manzhouli","K7091","18:25","软卧","软纸蓝票","通用版"]
  ];
  function option(v) {
    const node=document.createElement("option"); node.value=v; node.textContent=v||"不显示"; return node;
  }
  function createField(d, grid) {
    const label=document.createElement("label"); label.className="ticket-field"+(d.wide?" wide":"");
    const title=document.createElement("span"); title.textContent=d.label; label.append(title);
    const node=document.createElement(d.options?"select":d.type==="textarea"?"textarea":"input");
    if(d.options) d.options.forEach(v=>node.append(option(v)));
    else if(node.tagName==="INPUT") node.type=d.type || "text";
    if(d.items){
      const dl=document.createElement("datalist"); dl.id="tk-options-"+d.key;
      d.items.forEach(v=>dl.append(option(v))); editor.append(dl); node.setAttribute("list",dl.id);
    }
    if(d.list)node.setAttribute("list",d.list);
    if(d.placeholder)node.placeholder=d.placeholder;
    if(d.required)node.required=true;
    node.id="tk-"+d.key; node.name=d.key;
    if(node.type==="number"){node.min=d.min; node.max=d.max; node.step=d.step;}
    else if(!d.options)node.maxLength=d.max||45;
    label.append(node); grid.append(label); inputs.set(d.key,node);
  }
  for(const [name,open,fields] of groups) {
    const block=document.createElement("details"), heading=document.createElement("summary"), grid=document.createElement("div");
    block.className="ticket-group"; block.open=open; heading.textContent=name; grid.className="ticket-fields";
    fields.forEach(d=>createField(d,grid)); block.append(heading,grid); editor.append(block);
  }
  const stationList=document.createElement("datalist");stationList.id="ticket-stations"; editor.append(stationList);
  let stationNames=[...new Set(samples.flatMap(row=>row.slice(0,2)))], stationLoad;
  function updateStations(term){
    const found=stationNames.filter(name=>!term || name.includes(term)).slice(0,70);
    stationList.replaceChildren(...found.map(option));
  }
  function stationFocus(e){
    if(e.target.list!==stationList)return;
    updateStations(e.target.value);
    if(!stationLoad)stationLoad=fetch("data/ticket-station-names.json").then(r=>{
      if(!r.ok)throw new Error("station index");
      return r.json();
    }).then(data=>{
      stationNames=[...new Set(data.rows.map(row=>row[0]))]; updateStations(e.target.value);
    }).catch(()=>{stationLoad=null;});
  }
  editor.addEventListener("focusin",stationFocus);
  function normalize(raw) {
    const out={...defaults};
    for(const d of defs){
      if(!raw||typeof raw[d.key]!=="string")continue;
      const val=raw[d.key];
      if(d.options && !d.options.includes(val))continue;
      if(d.type==="date" && val && !/^\d{4}-\d{2}-\d{2}$/.test(val))continue;
      if(d.type==="time" && val && !/^([01]\d|2[0-3]):[0-5]\d$/.test(val))continue;
      if(d.type==="number"&&val && (!Number.isFinite(+val)||+val<d.min||+val>d.max))continue;
      out[d.key]=val.slice(0,d.type==="number"?12:d.options?80:d.max||45);
    }
    return out;
  }
  function render() {
    pending=false;
    ticketArt.draw(canvas,state,back);
    canvas.setAttribute("aria-label",(back?"纪念票背面":"模拟纪念票")+"，"+state.from+"至"+state.to+"，"+state.train+"次，"+state.date+" "+state.time);
    $("flip-ticket").textContent=back?"查看正面":"查看背面";
    $("flip-ticket").setAttribute("aria-pressed",String(back));
    const computer=state.family==="计算机客票", japanese=state.family==="JR 风格旅行票";
    inputs.get("edition").closest("label").hidden=!computer;
    inputs.get("paper").closest("label").hidden=!computer;
    inputs.get("frame").closest("label").hidden=!computer;
    inputs.get("arrow").closest("label").hidden=!computer;
    inputs.get("showQR").closest("label").hidden=!computer;
    inputs.get("qrData").closest("label").hidden=!computer || state.showQR!=="显示纪念二维码";
    inputs.get("showBarcode").closest("label").hidden=!computer || state.showQR==="显示纪念二维码";
    inputs.get("japanKind").closest("label").hidden=!japanese;
    inputs.get("international").closest("label").hidden=japanese;
    inputs.get("cornerInfo").closest("label").hidden=japanese;
    inputs.get("displayTop").closest("label").hidden=japanese;
    inputs.get("showPassenger").closest("label").hidden=japanese;
    inputs.get("alias").closest("label").hidden=japanese || state.showPassenger!=="显示姓名和证件尾号";
    inputs.get("idType").closest("label").hidden=japanese || state.showPassenger!=="显示姓名和证件尾号";
    inputs.get("idTail").closest("label").hidden=japanese || state.showPassenger!=="显示姓名和证件尾号";
  }
  function schedule(){ if(!pending){pending=true;requestAnimationFrame(render);} }
  function load(raw,side=false){
    state=normalize(raw);back=side; inputs.forEach((node,k)=>{node.value=state[k];}); render();
  }
  function announce(s){status.textContent=s;}
  function ticketReady(){
    const invalid=Array.from(editor.elements).find(n=>n.willValidate && !n.checkValidity());
    if(!invalid)return true;
    invalid.closest("details").open=true;invalid.focus();invalid.reportValidity();announce("请检查"+invalid.closest("label").querySelector("span").textContent+"。");return false;
  }
  function update(e){
    const n=e.target,k=n.name;if(!inputs.has(k))return;
    state[k]=n.value;
    if(k==="prefix" && n.value!=="自定义"){
      state.train=n.value+state.train.replace(/^[A-Za-z]+/,"");inputs.get("train").value=state.train;
    }
    if(k==="train"){
      const p=state.train.toUpperCase().match(/^[A-Z]/)?.[0];
      state.prefix=defs.find(d=>d.key==="prefix").options.includes(p)?p:"自定义";
      inputs.get("prefix").value=state.prefix;
    }
    if(k==="from"||k==="to"){
      const foreign=k+"Foreign";
      const sample=samples.find(row=>row[0]===n.value || row[1]===n.value);
      state[foreign]=sample?sample[sample[0]===n.value?2:3]:""; inputs.get(foreign).value=state[foreign];
    }
    if(n.list===stationList)updateStations(n.value);
    if(n.type==="number"&&!n.validity.valid){announce("请检查"+n.closest("label").querySelector("span").textContent+"的范围。");return;}
    $("ticket-transfer").hidden=true;announce("");schedule();
  }
  editor.addEventListener("input",update);
  editor.addEventListener("submit",e=>e.preventDefault());
  $("flip-ticket").onclick=()=>{
    back=!back;render();
    if(canvas.animate && !window.matchMedia("(prefers-reduced-motion: reduce)").matches){
      canvas.animate([{transform:"scaleX(.94)",opacity:.62},{transform:"scaleX(1)",opacity:1}],{duration:180});
    }
  };
  function setZoom(value){
    zoom=Math.min(1.8,Math.max(.6,Math.round(value*10)/10));
    canvas.style.width=(zoom*100)+"%";$("zoom-value").textContent=Math.round(zoom*100)+"%";
    $("zoom-out").disabled=zoom<=.6;$("zoom-in").disabled=zoom>=1.8;
  }
  $("zoom-out").onclick=()=>setZoom(zoom-.2);$("zoom-in").onclick=()=>setZoom(zoom+.2);
  let sampleIndex=0;
  $("sample-ticket").onclick=()=>{
    const row=samples[++sampleIndex%samples.length];
    const [from,to,fromForeign,toForeign,train,time,seatClass,paper,edition]=row;
    const serial=new Uint32Array(1);crypto.getRandomValues(serial);
    load({...defaults,from,to,fromForeign,toForeign,train,time,seatClass,paper,edition,issue:"ATLAS "+String(serial[0]%1000000).padStart(6,"0")});
    $("ticket-transfer").hidden=true; announce("已换用虚构示例行程。");
  };
  $("reset-ticket").onclick=()=>{
    const url=new URL(location.href);url.hash="";history.replaceState(null,"",url);
    load(defaults);$("ticket-transfer").hidden=true;announce("已恢复默认纪念票样。");
  };
  $("save-both").onclick=()=>{
    if(!ticketReady())return;
    const data={...state};
    for(const side of [false,true]){
      const output=document.createElement("canvas");ticketArt.draw(output,data,side);
      output.toBlob(blob=>{
        if(!blob){announce("图像生成失败，请重试。");return;}
        const url=URL.createObjectURL(blob),link=document.createElement("a");
        link.href=url;link.download=[data.date,safeName(data.from),safeName(data.to),side?"背面":"正面","纪念票"].join("-")+".png";
        document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);
      },"image/png");
    }
    announce("正在保存正反两面 PNG；证件信息仅使用你手动填写的尾四位。");
  };
  function safeName(s){return s.replace(/[^\p{L}\p{N}-]/gu,"").slice(0,24);}
  let imageUrl="";
  $("save-ticket").onclick=()=>{
    if(!ticketReady())return;render();
    canvas.toBlob(blob=>{
      if(!blob){announce("图像生成失败，请重试。");return;}
      if(imageUrl)URL.revokeObjectURL(imageUrl);
      imageUrl=URL.createObjectURL(blob);
      const link=document.createElement("a");link.href=imageUrl;link.download=[state.date,safeName(state.from),safeName(state.to),back?"背面":"正面","纪念票"].join("-")+".png";
      document.body.append(link);link.click();link.remove();
      const area=$("ticket-transfer"), pic=new Image();pic.alt="可长按保存的模拟票样图像";pic.src=imageUrl;
      const details=document.createElement("details"), summary=document.createElement("summary");summary.textContent="手机长按保存图像";
      details.append(summary,pic);area.replaceChildren(details);area.hidden=false;announce("PNG 已生成。");
    },"image/png");
  };
  function shareURL(){
    const data={};
    defs.forEach(d=>{if(d.key==="date"||state[d.key]!==defaults[d.key])data[d.key]=state[d.key];});
    delete data.alias;delete data.idTail;delete data.idType;delete data.country;delete data.qrData;
    const url=new URL(location.href);url.search="";url.hash="ticket="+encodeURIComponent(JSON.stringify({v:1,data,back}));
    return url.href;
  }
  $("share-ticket").onclick=async()=>{
    if(!ticketReady())return;
    const href=shareURL();
    try{await navigator.clipboard.writeText(href);$("ticket-transfer").hidden=true;announce("已复制票面链接，昵称和证件尾号已省略。");}
    catch{
      const input=document.createElement("input");input.value=href;input.readOnly=true;input.setAttribute("aria-label","票面分享链接");
      const area=$("ticket-transfer");area.replaceChildren(input);area.hidden=false;input.select();announce("请复制选中的链接，昵称和证件尾号已省略。");
    }
  };
  function shareLoad(){
    if(!location.hash.startsWith("#ticket=")){load(defaults);return;}
    try{
      if(location.hash.length>30000)throw new Error("size");
      const content=JSON.parse(decodeURIComponent(location.hash.slice(8)));
      if(content?.v!==1||!content.data||Array.isArray(content.data)||typeof content.data!=="object")throw new Error("format");
      load(content.data,content.back===true);announce("已载入分享的票面。");
    }catch{load(defaults);announce("分享链接无效，已显示示例票面。");}
  }
  function listItem(item,i){
    const li=document.createElement("li"), button=document.createElement("button"), remove=document.createElement("button");
    li.append(document.createTextNode(item.data.from+" → "+item.data.to+" · "+item.data.train+(item.back?"（背）":"（正）")));
    button.type=remove.type="button";button.textContent="编辑";remove.textContent="移除";
    button.onclick=()=>{load(item.data,item.back);announce("已载入清单中的票面。");};
    remove.onclick=()=>{basket.splice(i,1);saveBasket();};
    li.append(button,remove);return li;
  }
  function showBasket(){
    $("list-count").textContent=String(basket.length);$("list-empty").hidden=!!basket.length;
    $("list-items").replaceChildren(...basket.map(listItem));$("clear-list").disabled=!basket.length;
  }
  function saveBasket(){
    try{localStorage.setItem(key,JSON.stringify(basket));}catch{announce("本次清单仍可打印，浏览器未保存清单。");}
    showBasket();
  }
  $("add-ticket").onclick=()=>{
    if(!ticketReady())return;
    if(basket.length>=80){announce("单份清单最多收录 80 个票面，请先打印或移除票面。");return;}
    basket.push({data:{...state},back});announce("已加入本机打印清单。");saveBasket();
  };
  $("clear-list").onclick=()=>{basket=[];saveBasket();announce("已清空本机打印清单。");};
  function preparePrint(){
    const sheets=$("print-sheets"),items=basket.length?basket:[{data:state,back}];
    const orientation=$("print-orientation").value, ticketWidth=$("print-width").value;
    const landscape=orientation==="横向", wide=Number(ticketWidth)>86;
    const perPage=landscape?(wide?6:9):8;
    const signature=JSON.stringify({items,orientation,ticketWidth});
    document.body.classList.toggle("ticket-print-landscape",landscape);
    document.body.classList.toggle("ticket-print-wide",wide);
    sheets.style.setProperty("--ticket-width",ticketWidth+"mm");
    if(sheets.childElementCount && sheets.dataset.signature===signature)return;
    sheets.dataset.signature=signature; sheets.replaceChildren();let page;
    items.forEach((item,i)=>{
      if(i%perPage===0){page=document.createElement("div");page.className="ticket-print-page";sheets.append(page);}
      const out=document.createElement("canvas");ticketArt.draw(out,item.data,item.back,.5);page.append(out);
    });
  }
  window.addEventListener("beforeprint",preparePrint);
  window.addEventListener("afterprint",()=>{$("print-sheets").replaceChildren();document.body.classList.remove("ticket-print-landscape","ticket-print-wide");});
  $("print-tickets").onclick=()=>{if(!basket.length&&!ticketReady())return;preparePrint();window.print();};
  try{const stored=JSON.parse(localStorage.getItem(key));if(Array.isArray(stored))basket=stored.slice(0,80).filter(item=>item && typeof item.data==="object").map(item=>({data:normalize(item.data),back:item.back===true}));}catch{}
  shareLoad();showBasket();setZoom(1);addEventListener("hashchange",shareLoad);
})();
