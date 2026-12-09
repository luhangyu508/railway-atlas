"use strict";

const ticketArt = (() => {
  const W = 1600, H = 1000;
  const sans = '"PingFang SC","Microsoft YaHei","Noto Sans CJK SC",sans-serif';
  const serif = '"Songti SC","STSong","SimSun",serif';

  function roundedRect(c, x, y, w, h, r) {
    c.beginPath(); c.moveTo(x+r,y); c.arcTo(x+w,y,x+w,y+h,r); c.arcTo(x+w,y+h,x,y+h,r);
    c.arcTo(x,y+h,x,y,r); c.arcTo(x,y,x+w,y,r); c.closePath();
  }
  function fitText(c, value, x, y, size, max, options = {}) {
    c.save(); c.font = `${options.weight || 500} ${size}px ${options.family || sans}`;
    c.textAlign = options.align || "left"; c.textBaseline = "alphabetic";
    c.fillStyle = options.color || "#14211f"; c.globalAlpha = options.alpha ?? 1;
    c.fillText(String(value ?? ""), x, y, max); c.restore();
  }
  function background(c, style) {
    if (style === "红色斜纹纪念票") {
      c.fillStyle = "#fff"; c.fillRect(0,0,W,H);
      c.save(); c.beginPath(); c.rect(64,70,W-128,H-140); c.clip();
      const g = c.createLinearGradient(64,70,W-64,H-70); g.addColorStop(0,"#fffafa"); g.addColorStop(.5,"#fff6f8"); g.addColorStop(1,"#fffafa");
      c.fillStyle=g; c.fillRect(64,70,W-128,H-140);
      c.strokeStyle="#e48aa4"; c.lineWidth=3; c.globalAlpha=.68;
      for(let x=-H;x<W+H;x+=17){c.beginPath();c.moveTo(x,70);c.lineTo(x+H-140,H-70);c.stroke();}
      c.strokeStyle="#ee9bb1"; c.lineWidth=1.1; c.globalAlpha=.45;
      for(let row=0;row<24;row++){
        c.beginPath();
        const base=76+row*38;
        for(let x=64;x<=W-64;x+=9){const y=base+Math.sin(x/28+row*.8)*8+Math.sin(x/11+row*.3)*2;if(x===64)c.moveTo(x,y);else c.lineTo(x,y);}
        c.stroke();
      }
      c.restore();
      c.save(); c.strokeStyle="#d9879d"; c.lineWidth=2; c.strokeRect(64,70,W-128,H-140); c.restore();
      fitText(c,"中国铁路图鉴",W/2,H/2+65,150,W-300,{family:serif,weight:700,color:"#d87791",alpha:.085,align:"center"});
      fitText(c,"纪念票样",W/2,H/2+178,48,700,{family:serif,color:"#d87791",alpha:.11,align:"center"});
      return { ink:"#101012", accent:"#e990a6", blue:false };
    }

    c.save(); roundedRect(c,8,8,W-16,H-16,62);
    const edge=c.createLinearGradient(0,0,W,H); edge.addColorStop(0,"#6b9eaa"); edge.addColorStop(.25,"#d3e9ed"); edge.addColorStop(.55,"#83b3bf"); edge.addColorStop(1,"#d8edf0");
    c.fillStyle=edge; c.fill(); c.lineWidth=5; c.strokeStyle="#587f87"; c.stroke();
    c.beginPath(); roundedRect(c,22,22,W-44,H-44,48); c.clip();
    const paper=c.createLinearGradient(0,35,0,H-35); paper.addColorStop(0,"#d8eef3"); paper.addColorStop(.45,"#c4e4eb"); paper.addColorStop(1,"#a9d7e2");
    c.fillStyle=paper; c.fillRect(22,22,W-44,H-44);
    c.strokeStyle="#86b7c2"; c.lineWidth=1; c.globalAlpha=.34;
    for(let x=-H;x<W+H;x+=14){c.beginPath();c.moveTo(x,20);c.lineTo(x+H,H-20);c.stroke();}
    c.strokeStyle="#edf8fa"; c.globalAlpha=.5;
    for(let x=-H;x<W+H;x+=14){c.beginPath();c.moveTo(x,20);c.lineTo(x-H,H-20);c.stroke();}
    c.restore();
    c.save(); c.strokeStyle="#f7ffff"; c.lineWidth=3; roundedRect(c,29,29,W-58,H-58,39); c.stroke(); c.restore();
    fitText(c,"中国铁路图鉴",W/2,H/2+63,150,W-300,{family:serif,weight:700,color:"#398396",alpha:.09,align:"center"});
    fitText(c,"纪念票样",W/2,H/2+175,48,700,{family:serif,color:"#398396",alpha:.13,align:"center"});
    return { ink:"#101012", accent:"#fa8f97", blue:true };
  }
  function line(c,x1,y1,x2,y2,color,width=2,dash=[]) {
    c.save(); c.beginPath(); c.moveTo(x1,y1); c.lineTo(x2,y2); c.strokeStyle=color; c.lineWidth=width; c.setLineDash(dash); c.stroke(); c.restore();
  }
  function qr(c,payload,x,y,size,ink) {
    if(typeof window.qrcode!=="function") return;
    try {
      const code=window.qrcode(0,"M"); code.addData(payload); code.make();
      const n=code.getModuleCount(), cell=size/n;
      c.save(); c.fillStyle="#fff"; c.fillRect(x-8,y-8,size+16,size+16); c.fillStyle=ink;
      for(let r=0;r<n;r++) for(let col=0;col<n;col++) if(code.isDark(r,col)) c.fillRect(x+col*cell,y+r*cell,Math.ceil(cell),Math.ceil(cell));
      c.restore();
    } catch { fitText(c,"纪念码",x+size/2,y+size/2,22,100,{align:"center",color:ink}); }
  }
  function formatDate(raw) {
    const m=String(raw||"").match(/^(\d{4})-(\d{2})-(\d{2})$/);
    return m?`${m[1]}年${m[2]}月${m[3]}日`:"日期待填写";
  }
  function draw(canvas,s,scale=1) {
    canvas.width=W*scale; canvas.height=H*scale;
    const c=canvas.getContext("2d"); c.setTransform(scale,0,0,scale,0,0);
    const colors=background(c,s.ticketStyle), ink=colors.ink, accent=colors.accent;
    const left=118, right=1482;
    fitText(c,s.issue||"ATLAS 0001",left,180,92,710,{family:serif,color:accent,weight:500});
    fitText(c,`检票·${s.gate||"—"}`,right,178,58,570,{family:serif,align:"right"});

    fitText(c,s.from||"出发站",245,358,110,470,{family:serif,weight:600,align:"center"});
    fitText(c,s.fromForeign||"",245,410,42,440,{family:serif,align:"center"});
    fitText(c,s.train||"车次",800,356,91,470,{family:serif,weight:500,align:"center"});
    line(c,694,374,906,374,ink,4);
    fitText(c,s.to||"到达站",1325,358,104,520,{family:serif,weight:600,align:"center"});
    fitText(c,s.toForeign||"",1325,410,39,500,{family:serif,align:"center"});

    const dateTime=`${formatDate(s.date)} ${s.time||""}${s.time?"开":""}`;
    fitText(c,dateTime,left,520,58,805,{family:serif});
    const berth=[s.coach&&`${s.coach}车`,s.seat&&`${s.seat}号`,s.berth].filter(Boolean).join(" ");
    fitText(c,berth||"席位待填写",right,520,56,635,{family:serif,align:"right"});
    const fare=s.price?`￥${Number(s.price).toFixed(1)}元`:"票价待填写";
    fitText(c,fare,left,612,60,510,{family:serif});
    fitText(c,`（${s.category||"纪念"}）`,785,612,48,170,{family:serif,align:"center"});
    fitText(c,`（${s.payment||"网"}）`,950,612,48,170,{family:serif,align:"center"});
    fitText(c,[s.climate,s.seatClass].filter(Boolean).join(" ")||"席别待填写",right,612,570,{family:serif,align:"right"});

    fitText(c,"乘车纪念",left,708,62,470,{family:serif});
    const person=s.showPassenger==="显示纪念称呼"?`${s.alias||"纪念旅客"}   ${s.idTail?`••••${s.idTail}`:"••••••••••••"}`:"仅供纪念收藏";
    fitText(c,person,left+10,786,51,920,{family:serif});
    fitText(c,"中国铁路图鉴纪念票样 · 不可乘车或报销",left+12,837,25,940,{family:sans,color:"#3e4a48",weight:600});

    c.save(); c.strokeStyle=ink; c.lineWidth=3; c.setLineDash([14,12]); c.strokeRect(124,855,1018,90); c.restore();
    fitText(c,s.adText||"中国铁路祝您旅途愉快",633,894,39,960,{family:serif,align:"center"});
    fitText(c,"仅供纪念",633,929,23,850,{family:serif,align:"center"});
    const payload=`ATLAS-SOUVENIR|${s.issue||"ATLAS"}|${s.train||""}|${s.date||""}|${s.from||""}-${s.to||""}`;
    qr(c,payload,1246,756,202,ink);
    fitText(c,"纪念二维码",1347,982,21,240,{family:serif,align:"center"});
    fitText(c,s.serial||`ATLAS-${String(s.issue||"0001").replace(/[^A-Za-z0-9]/g,"")}`,left,982,33,850,{family:serif});
    fitText(c,"JM",820,982,34,110,{family:serif,align:"center"});
  }
  return { draw, width:W, height:H };
})();
