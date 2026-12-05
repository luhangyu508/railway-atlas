"use strict";

const ticketArt = (() => {
  const width = 1200, height = 700;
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
    c.font = (options.weight || 500) + " " + size + "px " + (options.family || font);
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
    if(s.frame==="显示" || s.family==="卡片式客票") {
      c.strokeStyle=paper[1]; c.lineWidth=2; c.strokeRect(14,14,width-28,height-28);
    }
  }
  function labeled(c,label,value,x,y,w,ink) {
    text(c,label,x,y,19,w,{color:ink});
    text(c,value,x,y+43,36,w,{color:ink,weight:650});
  }
  function notice(c,s,ink,y) {
    const align = {"左对齐":"left","居中":"center","右对齐":"right"}[s.adAlign] || "left";
    const x = {left:48,center:490,right:930}[align];
    if (s.adBorder==="显示") {
      c.save(); c.setLineDash([6,6]); c.strokeStyle=ink; c.lineWidth=1.3;
      c.strokeRect(38,y-25,902,39); c.restore();
    }
    const msg=s.adText.replace(/\s+/g," ").trim();
    if(s.adAlign.includes("铺开") && msg.length>1){
      const letters=Array.from(msg),step=Math.min(40,858/(letters.length-1));
      const left = s.adAlign==="靠边铺开"?48:490-step*(letters.length-1)/2;
      letters.forEach((ch,i)=>text(c,ch,left+i*step,y+1,19,20,{color:ink}));
    }else text(c,msg,x,y+1,21,871,{align,color:ink});
  }
  function stamp(c,s,ink,y) {
    c.save(); c.translate(1060,y); c.rotate(-.105);
    c.strokeStyle=ink; c.lineWidth=2; c.strokeRect(-82,-36,164,67);
    text(c,"纪 念 票",0,-5,23,142,{align:"center",weight:750,color:ink});
    text(c,"SOUVENIR",0,16,13,130,{align:"center",weight:600,color:ink});
    c.restore();
    if(s.symbol==="装饰方格") {
      // The crossed checkerboard is a decorative sample mark and carries no travel credential.
      for(let j=0;j<7;j++)for(let i=0;i<7;i++)if((i+j)%2===0&&i!==j){
        c.fillStyle=ink; c.fillRect(996+6*i,y+49+6*j,4,4);
      }
      text(c,"SAMPLE",1048,y+78,16,101,{color:ink,weight:700});
    } else text(c,"S A M P L E",1060,y+73,17,150,{align:"center",color:ink});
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
    text(c,[cost && "¥ "+cost,s.category,s.payment,s.alias].filter(Boolean).join("   "),left+20,515,27,776,{color:ink});
    text(c,[s.gate && "检票 "+s.gate,s.seller,s.extra,s.idTail && "•••• "+s.idTail].filter(Boolean).join("  ·  "),left+20,549,20,775,{color:ink});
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
    canvas.width=Math.round(width*scale); canvas.height=Math.round(height*scale);
    const c=canvas.getContext("2d");
    if(!c) return;
    c.scale(scale,scale);
    const oldCard=s.family==="卡片式客票" || s.family==="II 型客票（1984）";
    const japan=s.family==="JR 风格旅行票";
    const paper=japan?palettes.japan:oldCard?palettes.card:s.paper.includes("无底色")?palettes.blank:s.paper.includes("红")?palettes.red:palettes.blue;
    const ink=paper[2];
    background(c,paper,ink,s);
    c.save(); c.translate(Number(s.shiftX)||0, Number(s.shiftY)||0);
    const label=s.family==="计算机客票"?s.edition+" · "+s.paper:s.family;
    text(c,back?"车票背面": s.displayTop==="售票站"&&s.seller?s.seller+" 售":s.displayTop==="检票口"&&s.gate?"检票口 "+s.gate:"中国铁路图鉴",47,58,30,552,{weight:700,color:ink});
    text(c,label,width-47,57,20,520,{align:"right",color:ink});
    rule(c,46,82,1154,82,paper[1]);
    if(back){
      text(c,japan?"ご旅行の記録":"乘车纪念",60,173,65,1040,{weight:700,color:ink});
      text(c,s.from+"  →  "+s.to,62,232,39,1030,{color:ink});
      const raw=s.backText || "留一张纪念票，记下这一程。";
      let line="",ln=0;
      c.font="30px "+font;
      for(const ch of Array.from(raw+"\n")){
        if(ch==="\n" || c.measureText(line+ch).width>1000){
          if(ln<7)text(c,line,65,309+ln++*42,30,1020,{color:ink}); line=ch==="\n"?"":ch;
        }else line+=ch;
      }
      rule(c,60,610,1136,610,paper[1]);
    } else if(oldCard||japan){
      routeStub(c,s,ink,paper,japan);
    } else {
      text(c,s.issue || "ATLAS 0001",50,125,25,440,{color:"#98443e",weight:650});
      const cutoff=Number(s.edition.slice(0,4))||2022;
      const period=s.edition==="和谐号版"?"过渡":cutoff<2007?"早期":cutoff<2015?"过渡":"现代";
      const date=s.date.replaceAll("-",".");
      const designation=japan?(s.japanKind||"乗車券"):s.category==="全价票"?"旅客车票":s.category;
      text(c,designation,1148,125,24,515,{align:"right",color:ink});
      const stationStyle=s.stationStyle==="衬线体" || oldCard || period==="早期"?'"Songti SC","SimSun",serif':font;
      const stationY=period==="早期"||oldCard?246:230;
      if(period==="过渡"){c.save();c.fillStyle=paper[1];c.globalAlpha=.23;c.fillRect(43,144,1110,9);c.restore();}
      if(cutoff<=2000){rule(c,46,144,1153,144,paper[1]);rule(c,46,149,1153,149,paper[1]);}
      if(s.edition==="和谐号版")text(c,"动车组",600,127,21,140,{align:"center",color:ink});
      text(c,s.from||"始发站",287,stationY,76,471,{align:"center",weight:750,color:ink,family:stationStyle});
      text(c,s.to||"终到站",915,stationY,76,471,{align:"center",weight:750,color:ink,family:stationStyle});
      text(c,s.train||"—",600,197,36,161,{align:"center",weight:750,color:ink});
      text(c,s.arrow==="旧式" || period==="早期"?"━━▶":"⟶",600,249,50,126,{align:"center",color:ink});
      text(c,s.fromForeign,287,279,24,445,{align:"center",color:ink});
      text(c,s.toForeign,915,279,24,445,{align:"center",color:ink});
      const via=[s.through==="普通车票"?"":s.through,s.via && (s.through==="新版通票"?"中转 ":"经由 ")+s.via,s.via?s.viaType:"",s.deadhead==="是"?"回送":"",s.hk==="是"?"香港西九龍發售":""].filter(Boolean).join(" · ");
      text(c,via,600,318,21,1095,{align:"center",color:ink});
      rule(c,47,340,1154,340,paper[1],oldCard?[]:[4,6]);
      const seat=s.seatMode==="指定座位"?s.seat+s.berth:s.seatMode;
      labeled(c,"乘车日期",date || "—",49,378,293,ink);
      labeled(c,"开车",s.time || "—",375,378,176,ink);
      labeled(c,"车厢 · 座位",[s.coach?s.coach+"车":"",s.deck,seat].filter(Boolean).join(" "),582,378,352,ink);
      labeled(c,"席别",s.seatClass || "—",958,378,197,ink);
      const price=s.price!=="" && Number.isFinite(Number(s.price))?Number(s.price).toFixed(2):"—";
      text(c,price==="—"?"":(japan?"¥ ":"￥")+price,47,492,46,375,{color:ink,weight:750});
      text(c,[s.climate,s.payment,s.category==="全价票"?"":s.category].filter(Boolean).join(" · "),426,487,25,511,{color:ink});
      const identity=s.alias?("乘车人 "+s.alias+"　"):"";
      const mask=s.idTail? s.country+" "+s.idType+" •••• "+s.idTail:"";
      text(c,identity+mask,49,540,26,887,{color:ink});
      text(c,[s.seller && s.seller+" 售",s.gate && "检票 "+s.gate,s.extra].filter(Boolean).join(" · "),49,580,21,899,{color:ink});
      notice(c,s,ink,621);
      stamp(c,s,ink,515);
    }
    c.restore();
    c.fillStyle=ink; c.fillRect(0,659,width,41);
    text(c,"模拟票样  ·  不可乘车或报销",39,687,22,550,{weight:650,color:"#fff"});
    const footer=[s.mark,s.machine,s.settle,s.customId].filter(Boolean).join("  /  ");
    text(c,footer || "CHINA RAILWAY ATLAS",1161,686,18,570,{align:"right",color:"#fff"});
  }
  return {draw};
})();
