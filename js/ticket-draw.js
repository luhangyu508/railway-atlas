"use strict";

const ticketArt = (() => {
  const width = 1200, height = 700, canvasHeight = 820, yScale = canvasHeight / height;
  const palettes = {
    blue: ["#d3eaf0","#69a8b8","#183f4a"],
    red: ["#f6ddd0","#c99081","#572d29"],
    blank: ["#fffdf6","#bea47c","#493a2c"],
    card: ["#e0c59b","#ae865e","#473826"],
    japan: ["#e4edcf","#91ad7e","#31482e"]
  };
  const font = '"PingFang SC","Microsoft YaHei","Noto Sans CJK SC",sans-serif';
  function text(c, value, x, y, size, max, options = {}) {
    c.save();
    c.font = (options.weight || 500) + " " + (size / yScale) + "px " + (options.family || font);
    c.textAlign = options.align || "left";
    c.fillStyle = options.color || "#213a37";
    c.fillText(String(value || ""),x,y,max);
    c.restore();
  }
  function rule(c,x,y,endX,endY,color,dash=[]) {
    c.save(); c.strokeStyle=color; c.lineWidth=2; c.setLineDash(dash);
    c.beginPath(); c.moveTo(x,y); c.lineTo(endX,endY); c.stroke(); c.restore();
  }
  function background(c, paper, ink, s) {
    c.fillStyle=paper[0]; c.fillRect(0,0,width,height);
    c.save();
    c.strokeStyle=paper[1]; c.globalAlpha=.17; c.lineWidth=1.2;
    if (!s.paper.includes("无底色")) {
      for (let j=-1;j<37;j++) {
        c.beginPath();
        for (let x=0;x<=width;x+=6) {
          const y=j*22+Math.sin(x/43+j*.30)*12+Math.cos(x/96-j*.30)*5;
          if (x) c.lineTo(x,y); else c.moveTo(x,y);
        }
        c.stroke();
      }
      c.translate(160,242); c.rotate(-.23);
      for(let y=-140;y<690;y+=143) for(let x=-180;x<1200;x+=228)
        text(c,"中国铁路图鉴",x,y,17,142,{color:ink,weight:600});
    }
    c.restore();
    if(s.paper.includes("磁纸") && s.family==="计算机客票"){
      c.save();c.fillStyle=paper[1];c.globalAlpha=.33;c.fillRect(0,0,12,height);c.restore();
    }
  }
  function labeled(c,label,value,x,y,w,ink) {
    text(c,label,x,y,19,w,{color:ink});
    text(c,value,x,y+43,36,w,{color:ink,weight:650});
  }
  function notice(c,s,ink,y) {
    const mode=s.adAlign || "左对齐";
    const align = {"左对齐":"left","居中":"center","右对齐":"right"}[mode] || "left";
    const x = {left:48,center:490,right:930}[align];
    const width=902;
    if (s.adBorder==="显示") {
      c.save(); c.setLineDash([6,6]); c.strokeStyle=ink; c.lineWidth=1.3;
      c.strokeRect(38,y-25,width,39); c.restore();
    }
    const msg=String(s.adText||"").replace(/\s+/g," ").trim();
    if(mode.includes("铺开") && msg.length>1){
      const letters=Array.from(msg), usable=width-24;
      c.save(); c.font="500 "+(19/yScale)+"px "+font;
      const natural=letters.reduce((sum,ch)=>sum+c.measureText(ch).width,0);
      const gap=mode==="最优铺开"?Math.max(0,Math.min(18,(usable-natural)/(letters.length-1))):Math.max(0,(usable-natural)/(letters.length-1));
      let at=mode==="靠边铺开"?48:((width-natural-gap*(letters.length-1))/2+38);
      for(const ch of letters){
        text(c,ch,at,y+1,19,34,{color:ink});
        at+=c.measureText(ch).width+gap;
      }
      c.restore();
    }else text(c,msg,x,y+1,21,width-30,{align,color:ink});
  }
  function stamp(c,s,ink,y,x=1060) {
    c.save(); c.translate(x,y); c.rotate(-.105);
    c.strokeStyle=ink; c.lineWidth=2; c.strokeRect(-82,-36,164,67);
    text(c,"纪 念 票",0,-5,23,142,{align:"center",weight:750,color:ink});
    text(c,"SOUVENIR",0,16,13,130,{align:"center",weight:600,color:ink});
    c.restore();
  }
  function decorativeBars(c,s,ink,y=552) {
    if(s.showBarcode!=="显示纪念条纹")return;
    const widths=[2,4,1,3,2,5,1,2,4,1,3,2,1,5,2,3,1,4,2,1,3,5,1,2,4,1,3,2,5,1,2,4];
    let x=987; const top=y, height=32;
    c.save(); c.fillStyle="#fffdf8"; c.fillRect(x-5,top-3,174,height+5);
    c.fillStyle=ink;
    widths.forEach((w,i)=>{if(i%2===0)c.fillRect(x,top,w,height);x+=w+2;});
    text(c,"SAMPLE · 非机器码",1070,top+47,12,170,{align:"center",color:ink,weight:650});
    c.restore();
  }
  function drawQr(c,s,ink) {
    if(s.showQR!=="显示纪念二维码" || !s.qrData || typeof window.qrcode!=="function")return;
    try{
      const qr=window.qrcode(0,"M");qr.addData(String(s.qrData).slice(0,180));qr.make();
      const count=qr.getModuleCount(), size=90, x=987, y=525, qrHeight=size/yScale, cellX=size/count, cellY=qrHeight/count;
      c.save();c.fillStyle="#fff";c.fillRect(x-3,y-3,size+6,qrHeight+6);c.fillStyle=ink;
      for(let row=0;row<count;row++)for(let col=0;col<count;col++)if(qr.isDark(row,col))
        c.fillRect(x+col*cellX,y+row*cellY,Math.ceil(cellX),Math.ceil(cellY));
      text(c,"纪念二维码",1032,y+qrHeight+18,13,120,{align:"center",color:ink,weight:650});
      c.restore();
    }catch{
      text(c,"二维码内容过长",1032,620,13,130,{align:"center",color:ink});
    }
  }
  function ticketInfo(c,s,ink) {
    const top=[];
    if(s.cornerInfo==="售票处"||s.cornerInfo==="售票处 + 检票口")if(s.seller)top.push("售票处 "+s.seller);
    if(s.cornerInfo==="检票口"||s.cornerInfo==="售票处 + 检票口")if(s.gate)top.push("检票口 "+s.gate);
    if(top.length)text(c,top.join(" · "),1154,104,18,550,{align:"right",color:ink});
  }
  function drawCard(c,s,ink,paper) {
    c.save();c.lineWidth=5;c.strokeStyle=paper[1];c.strokeRect(27,24,width-54,height-48);
    c.setLineDash([5,6]);c.lineWidth=2;rule(c,940,70,940,630,paper[1],[5,6]);c.restore();
    text(c,"铁路乘车纪念卡",60,107,35,785,{weight:750,color:ink});
    text(c,"卡片式客票 · 纪念票样",60,144,18,700,{color:ink});
    text(c,s.issue,910,105,20,220,{align:"right",color:ink});
    rule(c,56,167,918,167,paper[1]);
    text(c,s.from||"始发站",258,265,66,390,{align:"center",weight:750,color:ink});
    text(c,s.to||"终到站",723,265,66,390,{align:"center",weight:750,color:ink});
    text(c,"→",490,254,42,80,{align:"center",weight:700,color:ink});
    text(c,s.fromForeign,258,300,21,370,{align:"center",color:ink});
    text(c,s.toForeign,723,300,21,370,{align:"center",color:ink});
    text(c,[s.date,s.time,s.train].filter(Boolean).join("    "),60,370,34,820,{weight:700,color:ink});
    rule(c,58,392,918,392,paper[1]);
    text(c,[s.seatClass,s.coach&&s.coach+"车",s.seatMode==="指定座位"?s.seat:s.seatMode,s.berth].filter(Boolean).join("  ·  "),60,444,28,820,{color:ink});
    text(c,[s.price&&"￥"+Number(s.price).toFixed(2),s.category,s.validity==="不显示"?"":s.validity].filter(Boolean).join("    "),60,495,24,820,{color:ink});
    text(c,[s.via&&"经由 "+s.via,s.seller&&"售票 "+s.seller,s.gate&&"检票 "+s.gate].filter(Boolean).join(" · "),60,538,19,820,{color:ink});
    text(c,"纪念票样 · 不可乘车或报销",60,601,18,810,{color:ink,weight:650});
    text(c,"票根留存联",1050,148,24,180,{align:"center",weight:700,color:ink});
    text(c,s.train,1050,235,40,178,{align:"center",weight:700,color:ink});
    text(c,s.date,1050,282,18,178,{align:"center",color:ink});
    text(c,s.from,1050,352,23,180,{align:"center",color:ink});
    text(c,"↓",1050,393,24,60,{align:"center",color:ink});
    text(c,s.to,1050,438,23,180,{align:"center",color:ink});
    stamp(c,s,ink,540,1050);
  }
  function drawTypeII(c,s,ink,paper) {
    c.save();c.strokeStyle=paper[1];c.lineWidth=3;c.strokeRect(30,26,width-60,height-52);
    c.strokeRect(42,38,width-84,height-76);c.restore();
    text(c,"铁路旅客硬纸票",62,102,34,600,{weight:750,color:ink,family:'"Songti SC","SimSun",serif'});
    text(c,"II型 · 1984纪念样式",1138,100,20,440,{align:"right",color:ink});
    text(c,s.issue,62,143,18,360,{color:ink});
    rule(c,58,164,1140,164,paper[1]);
    text(c,s.from||"始发站",70,250,58,480,{weight:750,color:ink,family:'"Songti SC","SimSun",serif'});
    text(c,"—",570,246,38,70,{align:"center",color:ink});
    text(c,s.to||"终到站",640,250,58,480,{weight:750,color:ink,family:'"Songti SC","SimSun",serif'});
    text(c,[s.date,s.time,s.train].filter(Boolean).join("   "),66,316,28,1065,{weight:650,color:ink});
    rule(c,60,338,1138,338,paper[1]);
    text(c,"席别",67,383,18,220,{color:ink});text(c,s.seatClass||"—",67,425,30,310,{weight:700,color:ink});
    text(c,"车厢与席位",410,383,18,300,{color:ink});
    text(c,[s.coach&&s.coach+"车",s.seat,s.berth,s.seatMode==="指定座位"?"":"无座"].filter(Boolean).join(" ")||"—",410,425,27,420,{weight:650,color:ink});
    text(c,"票价",870,383,18,180,{color:ink});text(c,s.price?"￥"+Number(s.price).toFixed(2):"—",870,425,30,260,{weight:700,color:ink});
    rule(c,60,450,1138,450,paper[1]);
    text(c,[s.via&&"经由 "+s.via,s.seller&&"售票处 "+s.seller,s.gate&&"检票口 "+s.gate].filter(Boolean).join("    ·    "),67,499,20,1060,{color:ink});
    text(c,[s.validity==="不显示"?"":s.validity,s.refundText==="不显示"?"":s.refundText,s.extra].filter(Boolean).join("    "),67,541,19,1060,{color:ink});
    text(c,s.adText,67,591,20,900,{color:ink});
    text(c,"纪念样式 · 非铁路客票",1130,629,16,560,{align:"right",color:ink,weight:700});
  }
  function routeStub(c,s,ink,paper,japanese) {
    const card=s.family==="卡片式客票";
    const left=55, edge=910;
    c.save();
    if(card){c.lineWidth=5; c.strokeStyle=paper[1]; c.strokeRect(31,93,860,533);}
    if(japanese){c.fillStyle=paper[1]; c.globalAlpha=.22; c.fillRect(40,97,850,74);}
    c.restore();
    const title=japanese?s.japanKind:card?"铁路旅客纪念票":"铁路旅客票";
    text(c,title,left+22,153,40,710,{weight:700,color:ink,family:japanese?font:'"Songti SC","SimSun",serif'});
    text(c,s.issue,870,151,21,200,{align:"right",color:ink});
    rule(c,left,179,870,179,paper[1]);
    text(c,s.from||"始发站",252,268,62,377,{align:"center",weight:700,color:ink});
    text(c,s.to||"终到站",677,268,62,373,{align:"center",weight:700,color:ink});
    text(c,"→",465,257,38,52,{align:"center",color:ink});
    text(c,s.fromForeign,252,309,21,350,{align:"center",color:ink});
    text(c,s.toForeign,677,309,21,340,{align:"center",color:ink});
    text(c,[s.through==="普通车票"?"":s.through,s.via && "经由 "+s.via,s.viaType].filter(Boolean).join(" · "),465,351,21,740,{align:"center",color:ink});
    text(c,[s.date,s.time,s.train].filter(Boolean).join("    "),left+20,410,36,771,{weight:650,color:ink});
    const seat=s.seatMode==="指定座位"?s.seat+s.berth:s.seatMode;
    text(c,[s.seatClass,s.coach && s.coach+"车",s.deck,seat,s.climate].filter(Boolean).join("   "),left+20,468,31,776,{color:ink});
    const cost=s.price!==""?Number(s.price).toFixed(2):"";
    const identity=!japanese&&s.showPassenger==="显示姓名和证件尾号"?[s.alias,s.idTail&&"•••• "+s.idTail].filter(Boolean).join(" "):"";
    text(c,[cost && "¥ "+cost,s.category,s.payment,identity].filter(Boolean).join("   "),left+20,515,27,776,{color:ink});
    text(c,[s.gate && "检票 "+s.gate,s.seller,s.extra].filter(Boolean).join("  ·  "),left+20,549,20,775,{color:ink});
    text(c,s.adText,left+20,603,25,776,{color:ink});
    rule(c,edge+14,100,edge+14,631,paper[1],[6,7]);
    text(c,japanese?"旅の記念":card?"乘车纪念联":"票根留存联",1040,169,26,175,{align:"center",weight:700,color:ink});
    text(c,s.train,1040,260,46,185,{align:"center",weight:700,color:ink});
    text(c,s.date,1040,306,21,185,{align:"center",color:ink});
    text(c,s.from,1040,362,25,185,{align:"center",color:ink});
    text(c,"↓",1040,401,24,70,{align:"center",color:ink});
    text(c,s.to,1040,448,25,185,{align:"center",color:ink});
    stamp(c,s,ink,532);
  }
  function draw(canvas,s,back,scale=1) {
    canvas.width=Math.round(width*scale); canvas.height=Math.round(canvasHeight*scale);
    const c=canvas.getContext("2d");
    if(!c) return;
    c.scale(scale,scale*yScale);
    const card=s.family==="卡片式客票", old84=s.family==="II 型客票（1984）", japan=s.family==="JR 风格旅行票";
    const paper=japan?palettes.japan:card?palettes.card:old84?["#f1e2c2","#a56537","#56351f"]:s.paper.includes("无底色")?palettes.blank:s.paper.includes("红")?palettes.red:palettes.blue;
    const ink=paper[2];
    background(c,paper,ink,s);
    c.save(); c.translate(Number(s.shiftX)||0, Number(s.shiftY)||0);
    const label=s.family==="计算机客票"?s.edition+" · "+s.paper:s.family;
    const header=japan?"JR 风格旅行纪念票":s.displayTop==="不显示"?"":s.displayTop==="售票站"&&s.seller?s.seller+" 售":s.displayTop==="检票口"&&s.gate?"检票口 "+s.gate:"中国铁路图鉴 · 纪念票样";
    text(c,back?"车票背面":header,47,58,30,552,{weight:700,color:ink});
    text(c,label,width-47,57,20,520,{align:"right",color:ink});
    rule(c,46,82,1154,82,paper[1]);
    if(back){
      text(c,japan?"ご旅行の記録":"乘车纪念",60,173,65,1040,{weight:700,color:ink});
      text(c,s.from+"  →  "+s.to,62,232,39,1030,{color:ink});
      const raw=s.backText || "留一张纪念票，记下这一程。";
      let line="",ln=0;
      c.font=(30/yScale)+"px "+font;
      for(const ch of Array.from(raw+"\n")){
        if(ch==="\n" || c.measureText(line+ch).width>1000){
          if(ln<7)text(c,line,65,309+ln++*42,30,1020,{color:ink}); line=ch==="\n"?"":ch;
        }else line+=ch;
      }
      rule(c,60,610,1136,610,paper[1]);
    } else if(card){
      drawCard(c,s,ink,paper);
    } else if(old84){
      drawTypeII(c,s,ink,paper);
    } else if(japan){
      routeStub(c,s,ink,paper,true);
    } else {
      text(c,s.issue || "ATLAS 0001",50,125,25,440,{color:"#98443e",weight:650});
      const cutoff=Number(s.edition.slice(0,4))||2022;
      const period=s.edition==="和谐号版"?"过渡":cutoff<2007?"早期":cutoff<2015?"过渡":"现代";
      const date=s.date.replaceAll("-",".");
      const designation=japan?(s.japanKind||"乗車券"):s.category==="全价票"?"旅客车票":s.category;
      text(c,designation,1148,125,24,515,{align:"right",color:ink});
      const stationStyle=s.stationStyle==="衬线体" || period==="早期"?'"Songti SC","SimSun",serif':font;
      const stationY=period==="早期"?246:230;
      if(period==="过渡"){c.save();c.fillStyle=paper[1];c.globalAlpha=.23;c.fillRect(43,144,1110,9);c.restore();}
      if(cutoff<=2000){rule(c,46,144,1153,144,paper[1]);rule(c,46,149,1153,149,paper[1]);}
      if(["1996版","1997版"].includes(s.edition)){
        rule(c,48,154,48,632,paper[1],[3,5]);text(c,"纪念票样",1138,290,17,160,{align:"right",color:ink});
      }else if(["2006版","2007版"].includes(s.edition)){
        c.save();c.fillStyle=paper[1];c.globalAlpha=.18;c.fillRect(46,156,9,476);c.restore();
        text(c,"客票纪念样式",1135,297,15,170,{align:"right",color:ink});
      }else if(["2009版","和谐号版"].includes(s.edition)){
        c.save();c.setLineDash([2,5]);rule(c,55,157,1145,157,paper[1],[2,5]);c.restore();
      }else if(["2011版","2015版","2022版","通用版"].includes(s.edition)){
        text(c,"旅客信息",68,365,15,160,{color:ink,weight:650});
      }
      if(s.edition==="和谐号版")text(c,"动车组纪念样式",600,127,19,250,{align:"center",color:ink});
      text(c,s.from||"始发站",287,stationY,76,471,{align:"center",weight:750,color:ink,family:stationStyle});
      text(c,s.to||"终到站",915,stationY,76,471,{align:"center",weight:750,color:ink,family:stationStyle});
      text(c,s.train||"—",600,197,36,161,{align:"center",weight:750,color:ink});
      text(c,s.arrow==="旧式" || period==="早期"?"━━▶":"⟶",600,249,50,126,{align:"center",color:ink});
      text(c,s.fromForeign,287,279,24,445,{align:"center",color:ink});
      text(c,s.toForeign,915,279,24,445,{align:"center",color:ink});
      const via=[s.through==="普通车票"?"":s.through,s.via && (s.through==="新版通票"?"中转 ":"经由 ")+s.via,s.via?s.viaType:"",s.deadhead==="是"?"回送":"",s.hk==="是"?"香港西九龍發售":"",s.international!=="无"?s.international:""].filter(Boolean).join(" · ");
      text(c,via,600,318,21,1095,{align:"center",color:ink});
      rule(c,47,340,1154,340,paper[1],period==="早期"?[]:[4,6]);
      const seat=s.seatMode==="指定座位"?s.seat+s.berth:s.seatMode;
      labeled(c,"乘车日期",date || "—",49,378,293,ink);
      labeled(c,"开车",s.time || "—",375,378,176,ink);
      labeled(c,"车厢 · 座位",[s.coach?s.coach+"车":"",s.deck,seat].filter(Boolean).join(" "),582,378,352,ink);
      labeled(c,"席别",s.seatClass || "—",958,378,197,ink);
      const price=s.price!=="" && Number.isFinite(Number(s.price))?Number(s.price).toFixed(2):"—";
      text(c,price==="—"?"":(japan?"¥ ":"￥")+price,47,492,46,375,{color:ink,weight:750});
      text(c,[s.climate,s.payment,s.category==="全价票"?"":s.category].filter(Boolean).join(" · "),426,487,25,511,{color:ink});
      const passengerVisible=s.showPassenger==="显示姓名和证件尾号";
      const identity=passengerVisible&&s.alias?("乘车人 "+s.alias+"　"):"";
      const mask=passengerVisible&&s.idTail? s.country+" "+s.idType+" •••• "+s.idTail:"";
      text(c,identity+mask,49,540,26,887,{color:ink});
      text(c,[s.seller && s.seller+" 售",s.gate && "检票 "+s.gate,s.validity!=="不显示"&&s.validity,s.refundText!=="不显示"&&s.refundText,s.extra].filter(Boolean).join(" · "),49,580,21,899,{color:ink});
      ticketInfo(c,s,ink);notice(c,s,ink,621);
      const qrVisible=s.showQR==="显示纪念二维码"&&!!s.qrData;
      stamp(c,s,ink,qrVisible?475:515,qrVisible?1105:1060);
      if(qrVisible)drawQr(c,s,ink);
      else decorativeBars(c,s,ink);
    }
    if(!back&&(card||old84))ticketInfo(c,s,ink);
    c.restore();
    c.fillStyle=ink; c.fillRect(0,659,width,41);
    if(s.frame==="显示"||card){c.strokeStyle=paper[1];c.lineWidth=2;c.strokeRect(14,14,width-28,630);}
    text(c,"模拟票样  ·  不可乘车或报销",39,687,22,550,{weight:650,color:"#fff"});
    const footer=[s.mark,s.machine,s.settle,s.customId].filter(Boolean).join("  /  ");
    text(c,footer || "CHINA RAILWAY ATLAS",1161,686,18,570,{align:"right",color:"#fff"});
  }
  return {draw};
})();
