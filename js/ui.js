"use strict";
/* js/ui.js — 渲染、Toast、立绘、聊天历史、设置界面 */
let mobileMode=false;
let currentMobileView="chat";
/* ============ Toast ============ */
let toastContainer=null;
const toastMap=new Map();
function ensureToastContainer(){
  if(!toastContainer){toastContainer=document.createElement("div");toastContainer.className="toast-container";document.body.appendChild(toastContainer);}
  return toastContainer;
}
function positionToastContainer(){
  const container=ensureToastContainer();
  const composer=document.querySelector(".composer");
  let bottom=20;
  if(composer){const rect=composer.getBoundingClientRect();if(rect.top<window.innerHeight&&rect.bottom>0)bottom=window.innerHeight-rect.top+12;}
  container.style.bottom=bottom+"px";
}
window.addEventListener("resize",positionToastContainer);
function showToast(text,type){
  const container=ensureToastContainer();
  const key=(type||"info")+"::"+text;
  const existing=toastMap.get(key);
  if(existing){
    existing.count++;
    existing.el.querySelector(".toast-text").textContent=text+" ×"+existing.count;
    clearTimeout(existing.timer);
    existing.timer=setTimeout(()=>removeToast(key),2800);
    positionToastContainer();
    return;
  }
  if(container.children.length>=3){const firstKey=container.firstElementChild.dataset.key;if(firstKey)removeToast(firstKey);}
  const el=document.createElement("div");
  el.className="toast "+(type==="error"?"toast-error":"toast-info");
  el.dataset.key=key;
  el.innerHTML='<span class="toast-text">'+escapeHtml(text)+'</span>';
  el.addEventListener("click",()=>removeToast(key));
  container.appendChild(el);
  const timer=setTimeout(()=>removeToast(key),2800);
  toastMap.set(key,{el:el,count:1,timer:timer});
  positionToastContainer();
}
function removeToast(key){
  const entry=toastMap.get(key);if(!entry)return;
  clearTimeout(entry.timer);
  entry.el.classList.add("toast-out");
  setTimeout(()=>{if(entry.el.parentNode)entry.el.parentNode.removeChild(entry.el);},220);
  toastMap.delete(key);
}
function addSystemNote(text){showToast(text);}

/* ============ 聊天历史 ============ */
function normalizeCollapse(){
  const interactive=state.chatHistory.filter(x=>x.type!=="sys-note");
  const keep=interactive.slice(-2).map(x=>x.id);
  state.chatHistory.forEach(x=>{if(x.type==="sys-note")return;x.collapsed=keep.indexOf(x.id)<0;});
}
function collapseAllTurns(){state.chatHistory.forEach(x=>{if(x.type!=="sys-note")x.collapsed=true;});saveAll();renderChatHistory();}
function expandRecentTurns(){normalizeCollapse();saveAll();renderChatHistory("bottom");}
function expandAllTurns(){state.chatHistory.forEach(x=>{if(x.type!=="sys-note")x.collapsed=false;});saveAll();renderChatHistory();}
function toggleTurn(id,ev){
  if(ev&&ev.target&&ev.target.closest("button"))return;
  const item=state.chatHistory.find(x=>x.id===id);if(!item||item.type==="sys-note")return;
  item.collapsed=!item.collapsed;saveAll();renderChatHistory();
}
function renderTurnBody(turn){
  let html="";
  if(turn.narration&&turn.narration.length)turn.narration.forEach(n=>{html+='<div class="msg narr">`'+escapeHtml(n)+'`</div>';});
    if(turn.dialogues&&turn.dialogues.length)turn.dialogues.forEach(d=>{
      html+='<div class="msg dialogue"><div class="speaker">▷ '+escapeHtml(d.speaker||"Alex")+' | '+escapeHtml(d.time)+'</div><div class="line">「'+escapeHtml(d.text)+'」</div></div>';
    if(d.action)html+='<div class="msg action">`'+escapeHtml(d.action)+'`</div>';
  });
  if(turn.innerOs&&turn.innerOs.length)html+='<div class="msg inner-os">'+escapeHtml(turn.innerOs.join("\n"))+'</div>';
  return html;
}
function canRegen(item){return item.type!=="sys-note"&&item.type!=="move";}
function makeSummary(item){
  const firstD=item.turn&&item.turn.dialogues&&item.turn.dialogues[0]?item.turn.dialogues[0]:null;
  const first=firstD?firstD.text:"……";
  const spk=firstD?(firstD.speaker||"Alex"):"Alex";
  let action=item.payload&&item.payload.label?item.payload.label:(item.userInput?"你："+item.userInput:"……");
  if(item.userInput&&item.type!=="invite"&&item.type!=="date")action="你："+item.userInput;
  return (action.length>16?action.slice(0,16)+"…":action)+" ｜ "+spk+"：「"+(first.length>16?first.slice(0,16)+"…":first)+"」";
}
function renderChatHistory(scrollMode){
  const log=document.getElementById("chatLog");const oldTop=log.scrollTop;log.innerHTML="";
  if(!state.chatHistory.length){log.innerHTML='<div class="sys-note">还没有聊天记录。</div>';return;}
  state.chatHistory.forEach(item=>{
    if(item.type==="sys-note"){
      const div=document.createElement("div");div.className="sys-note";
      div.textContent=(item.turn&&item.turn.text)||item.text||"";
      log.appendChild(div);return;
    }
    const card=document.createElement("div");
    card.className="turn-card"+(item.collapsed?" collapsed":"");
    card.dataset.id=item.id;
    card.innerHTML='<div class="turn-header" onclick="toggleTurn(\''+item.id+'\',event)">'+
      '<div class="turn-summary"><span class="turn-time">'+escapeHtml(item.dayLabel+" "+item.timeLabel)+'</span><span class="turn-brief">'+escapeHtml(makeSummary(item))+'</span></div>'+
      '<div class="turn-actions"><button class="btn tiny" onclick="toggleTurn(\''+item.id+'\',event)">'+(item.collapsed?"展开":"收起")+'</button>'+
      (canRegen(item)?'<button class="btn tiny" onclick="regenerateTurn(\''+item.id+'\',event)">'+(item.regenerating?"生成中…":"↻ 重生成")+'</button>':'')+'</div></div>'+
      '<div class="turn-body">'+(item.userInput&&item.type!=="invite"&&item.type!=="date"?'<div class="sys-note" style="text-align:left">你：'+escapeHtml(item.userInput)+'</div>':'')+renderTurnBody(item.turn||{})+'</div>';
    log.appendChild(card);
  });
  if(state._thinking){const div=document.createElement("div");div.className="sys-note";div.textContent="Alex 思考中…";log.appendChild(div);}
  if(scrollMode==="bottom")log.scrollTop=log.scrollHeight;
  else if(scrollMode){const t=log.querySelector('[data-id="'+scrollMode+'"]');if(t)t.scrollIntoView({block:"center",behavior:"smooth"});}
  else log.scrollTop=oldTop;
}
function pushTurn(type,turn,opts){
  const item={id:makeId(),type:type,dayLabel:state.season+state.day+"日",timeLabel:TIME_LABEL(state.minutes/60),
    userInput:(opts&&opts.userInput)||"",payload:(opts&&opts.payload)||{},turn:turn,variantIndex:0,collapsed:false,regenerating:false};
  state.chatHistory.push(item);
  if(type!=="event"&&typeof state._eventAge==="number") state._eventAge++;
  normalizeCollapse();item.collapsed=false;saveAll();renderChatHistory("bottom");return item;
}

/* ============ 渲染 ============ */
function renderAll(){checkMapUnlocks();checkAchievements();renderStatusBar();renderSceneSub();renderPortraitControls();renderTab();updateMapDot();renderQuickRow();}
function renderStatusBar(){
  let inviteChip="";
  if(state.activeInvite&&state.activeInvite.accepted&&!state.activeInvite.met){
    inviteChip='<span class="chip">约会：<b>'+state.activeInvite.location+' '+fmtTime(state.activeInvite.startMinutes)+'</b></span>';
  }
  const fest=getFestivalDay(state);
  const festChip=fest?'<span class="chip">节日：<b>'+fest.name+'</b></span>':"";
  document.getElementById("statusBar").innerHTML=
    '<span class="chip"><b>'+state.season+state.day+'日</b> · '+TIME_LABEL(state.minutes/60)+' '+fmtTime(state.minutes)+' · '+state.weather+' · '+state.location+'</span>'+festChip+
    '<span class="chip">Alex：<b>'+getAlexLocationText()+'</b></span>'+
    '<span class="chip"><b>'+state.heart+'心</b> | '+state.affection+'/3500 | '+state.relationship+'</span>'+
    '<span class="chip">今日对话：<b>'+(state.talkedToday?"是":"否")+'</b> | 本周礼物：<b>'+state.giftsThisWeek+'/2</b></span>'+inviteChip+
    '<span class="chip">模式：<b>'+(settings.mode==="api"?"AI "+(settings.modelSelect||settings.modelInput):"本地剧情")+'</b></span>'+
    '<button class="chip-btn" id="btnMode" onclick="toggleMode()">'+(mobileMode?"桌面版":"手机版")+'</button>';
}
function renderSceneSub(){
  const f=getFestivalDay(state);
  document.getElementById("sceneSub").textContent=state.season+"季"+state.day+"日 "+TIME_LABEL(state.minutes/60)+" · "+state.weather+" · "+state.location+(f?" · "+f.name:"")+" · Alex在"+getAlexLocationText();
}
function curPortraitChar(){return state.activeChar||"alex";}
function renderPortraitControls(){
  const charRow=CHAR_IDS.map(c=>'<button class="btn small '+(state.activeChar===c?"active":"")+'" onclick="setActiveChar(\''+c+'\')">'+CHAR_LABEL[c]+'</button>').join("");
  const exprRow=EXPRESSIONS.map(e=>'<button class="btn small '+(((state.expressions&&state.expressions[curPortraitChar()])||"normal")===e?"active":"")+'" onclick="setExpression(\''+e+'\')">'+EXP_LABEL[e]+'</button>').join("");
  document.getElementById("exprButtons").innerHTML='<div class="exp-row">'+charRow+'</div><div class="exp-row">'+exprRow+'</div>';
  applyExpressionFilter();
}
function setExpression(exp){
  if(!state.expressions)state.expressions={alex:"normal",george:"normal",evelyn:"normal"};
  state.expressions[curPortraitChar()]=exp;
  saveAll();renderPortraitControls();
}

const CHAR_IDS=["alex","george","evelyn"];
const CHAR_LABEL={alex:"Alex",george:"乔治",evelyn:"艾芙琳"};
const portraitUrls={
  alex:store.get("stardew_alex_portrait_alex")||store.get("stardew_alex_portrait")||"",
  george:store.get("stardew_alex_portrait_george")||"",
  evelyn:store.get("stardew_alex_portrait_evelyn")||""
};
if(portraitUrls.alex&&store.get("stardew_alex_portrait")){store.set("stardew_alex_portrait_alex",portraitUrls.alex);store.remove("stardew_alex_portrait");}
let blendEnabled=true;
const portraitFileEl=document.getElementById("portraitFile");
const portraitImgEl=document.getElementById("portraitImg");
const portraitPhEl=document.getElementById("portraitPlaceholder");
function initPortrait(){
  const url=portraitUrls[curPortraitChar()]||"";
  if(url){portraitImgEl.src=url;portraitImgEl.style.display="block";portraitPhEl.style.display="none";portraitImgEl.classList.toggle("blend",blendEnabled);applyExpressionFilter();}
  else{portraitImgEl.style.display="none";portraitPhEl.style.display="block";}
}
function applyExpressionFilter(){
  if(portraitImgEl.style.display==="none")return;
  const map={normal:"brightness(1) contrast(1)",smile:"brightness(1.04) saturate(1.08)",awkward:"brightness(.97) saturate(.92) translateX(2px)",serious:"contrast(1.08) brightness(.98)",sad:"grayscale(.25) brightness(.92)",shy:"brightness(1.02) sepia(.12) saturate(.95)"};
  portraitImgEl.style.filter=map[((state.expressions&&state.expressions[curPortraitChar()])||"normal")]||"";
}
function setActiveChar(id){
  if(CHAR_IDS.indexOf(id)<0)return;
  state.activeChar=id;saveAll();
  renderPortraitControls();initPortrait();
}
portraitFileEl.addEventListener("change",function(e){
  const file=e.target.files&&e.target.files[0];if(!file)return;
  const reader=new FileReader();
  reader.onload=function(){
    const img=new Image();
    img.onload=function(){
      try{
        const maxW=1000;
        let w=img.naturalWidth,h=img.naturalHeight;
        if(w>maxW){h=Math.round(h*maxW/w);w=maxW;}
        const canvas=document.createElement("canvas");
        canvas.width=w;canvas.height=h;
        canvas.getContext("2d").drawImage(img,0,0,w,h);
        const dataUrl=canvas.toDataURL("image/png");
        portraitUrls[curPortraitChar()]=dataUrl;
        const ok=store.set("stardew_alex_portrait_"+curPortraitChar(),dataUrl);
        if(!ok) showToast("立绘太大，无法保存到本地（刷新后需重新导入）。本次仍可使用。","error");
        initPortrait();
      }catch(err){
          portraitUrls[curPortraitChar()]=reader.result;
          try{store.set("stardew_alex_portrait_"+curPortraitChar(),portraitUrls[curPortraitChar()]);}catch(e2){}
        initPortrait();
      }
    };
    img.onerror=function(){showErr("图片读取失败，请换一张 JPG/PNG 再试。");};
    img.src=reader.result;
  };
  reader.onerror=function(){showErr("图片读取失败，请换一张 JPG/PNG 再试。");};
  reader.readAsDataURL(file);
});
function toggleBlend(){blendEnabled=!blendEnabled;portraitImgEl.classList.toggle("blend",blendEnabled);document.getElementById("btnBlend").textContent="白底融合："+(blendEnabled?"开":"关");}
function cutoutWhiteBg(){
  if(!portraitImgEl.src){showToast("请先导入立绘。");return;}
  if(!portraitImgEl.naturalWidth||!portraitImgEl.naturalHeight){showToast("图片还没加载完，稍等再试。");return;}
  try{
    const canvas=document.createElement("canvas");
    const w=portraitImgEl.naturalWidth,h=portraitImgEl.naturalHeight;
    canvas.width=w;canvas.height=h;
    const ctx=canvas.getContext("2d");ctx.drawImage(portraitImgEl,0,0,w,h);
    const data=ctx.getImageData(0,0,w,h);
    for(let i=0;i<data.data.length;i+=4){
      const r=data.data[i],g=data.data[i+1],b=data.data[i+2];
      if(r>238&&g>238&&b>238)data.data[i+3]=0;
    }
    ctx.putImageData(data,0,0);
      portraitUrls[curPortraitChar()]=canvas.toDataURL("image/png");
      const ok=store.set("stardew_alex_portrait_"+curPortraitChar(),portraitUrls[curPortraitChar()]);
    if(!ok) showToast("抠图结果太大，无法保存到本地（刷新后需重新导入）。本次仍可使用。","error");
    initPortrait();
  }catch(err){showErr("自动抠图在当前浏览器受限，可直接使用白底融合。");}
}
function resetPortrait(){portraitUrls[curPortraitChar()]="";store.remove("stardew_alex_portrait_"+curPortraitChar());initPortrait();}

let activeTab="map";
document.getElementById("tabs").addEventListener("click",function(e){
  const btn=e.target.closest(".tab");if(!btn)return;
  activeTab=btn.dataset.tab;
  document.querySelectorAll(".tab").forEach(t=>t.classList.toggle("active",t===btn));
  if(activeTab==="map"){state.mapSeen=state.unlockedLocations.slice();saveAll();updateMapDot();}
  renderTab();
});
function renderTab(){
  const body=document.getElementById("tabBody");
  if(activeTab==="map")body.innerHTML=renderMapTab();
  else if(activeTab==="gift")body.innerHTML=renderGiftTab();
  else if(activeTab==="farm")body.innerHTML=renderFarmTab();
  else if(activeTab==="family")body.innerHTML=renderFamilyTab();
  else if(activeTab==="events")body.innerHTML=renderEventsTab();
  else if(activeTab==="album")body.innerHTML=renderAlbumTab();
  else body.innerHTML=renderSaveTab();
}
function renderMapTab(){
  const cur=state.location,alexLoc=getAlexScheduleLocation();
  const cluster=["河间大道","狗窝","Alex家"];
  let html='<div class="section-title">地图</div><div class="small-text">地图会随红心、季节和剧情解锁新地点。Alex 当前在：<b>'+getAlexLocationText()+'</b></div><div class="map-grid" style="margin-top:8px;">';
  Object.keys(LOCATIONS).forEach(k=>{
    const unlocked=state.unlockedLocations.indexOf(k)>=0,isCurrent=cur===k;
    const reallyHere=unlocked&&alexLoc===k;
    const nearbyHere=unlocked&&!reallyHere&&cluster.indexOf(alexLoc)>=0&&cluster.indexOf(k)>=0;
    if(!unlocked)html+='<div class="map-card locked"><div class="map-head"><b>？？？</b><span class="tag">未解锁</span></div><div class="small-text">线索：'+escapeHtml(LOCATIONS[k].hint)+'</div></div>';
    else html+='<div class="map-card"><div class="map-head"><b>'+escapeHtml(k)+'</b>'+
      (isCurrent?'<span class="tag current">当前位置</span>':'')+
      (reallyHere?'<span class="tag alex">Alex在这里</span>':'')+
      (nearbyHere?'<span class="tag alex">Alex在附近</span>':'')+
      '</div><div class="small-text">'+escapeHtml(getLocationDesc(k))+'</div><div style="margin-top:6px;">'+
      (!isCurrent?'<button class="btn small primary" onclick="moveTo(\''+k+'\')">前往</button>':'<span class="small-text">你就在这里</span>')+
      '</div></div>';
  });
  return html+'</div>';
}

function renderGiftTab(){
  const inv=state.inventory||{};
  const owned=Object.keys(GIFTS).filter(k=>(inv[k]||0)>0);
  let html='<div class="section-title">背包 · 送礼：'+state.giftsThisWeek+'/2</div>';
  const invLines=Object.keys(inv).filter(k=>(inv[k]||0)>0).map(k=>escapeHtml(k)+' ×'+inv[k]);
  html+='<div class="small-text">持有：'+(invLines.length?invLines.join('、'):'（空）')+'</div>';
  html+='<div class="small-text" style="margin-top:6px">金钱：'+state.money+' 金</div>';
  html+='<div class="section-title">送礼</div>';
  if(owned.length){
    html+='<div class="field"><label>选择要送的礼物</label><select id="giftSelect">'+owned.map(i=>'<option value="'+i+'">'+i+'（'+GIFTS[i].level+'）</option>').join("")+'</select></div><button class="btn primary" onclick="giveGift()">送出礼物</button>';
  }else{
    html+='<div class="small-text">背包里还没有礼物。去杂货店买，或到野外采集。</div>';
  }
  html+='<div class="section-title">杂货店</div>';
  if(state.location==="鹈鹕镇"){
    html+='<div class="small-text">在鹈鹕镇杂货店可购买：</div>';
    SHOP.forEach(it=>{
      if(it.cond&&!it.cond(state))return;
      html+='<div class="list-item"><div><div><b>'+escapeHtml(it.name)+'</b></div><div class="meta">'+it.price+' 金</div></div><button class="btn small primary" onclick="buyItem(\''+it.name+'\')">购买</button></div>';
    });
  }else{
    html+='<div class="small-text">杂货店在【鹈鹕镇】。去那里才能购买。</div>';
  }
  const table=FORAGE[state.location];
  html+='<div class="section-title">采集</div>';
  if(table){
    html+='<div class="small-text">这里可以采到：'+table.map(x=>escapeHtml(x.name)).join('、')+'</div><button class="btn primary" onclick="forage()">采集（-30分钟 -5体力）</button>';
  }else{
    html+='<div class="small-text">这里没有可采集的东西。</div>';
  }
  return html;
}

function renderFarmTab(){
  const stages=["荒地","清理中","初步种植","稳定运转"],pct=Math.min(100,(state.farmStage/3)*100);
  return '<div class="section-title">轻量农场进度：'+stages[state.farmStage]+'</div><div class="progress"><i style="width:'+pct+'%"></i></div><div class="small-text">体力：'+state.stamina+'/100 ｜ 亚健康：'+(state.subHealth?"是（劳作耗时更长）":"否")+' ｜ 金钱：'+state.money+'</div><div class="section-title">劳作</div><button class="btn primary" onclick="doFarmWork(30)">清理/翻地（-30体力）</button><button class="btn" style="margin-top:6px" onclick="rest()">休息恢复体力</button>';
}

function renderEventsTab(){
  return '<div class="section-title">红心事件追踪</div><div class="small-text">当前好感：'+state.affection+'/3500（'+state.heart+'心 · '+state.relationship+'）</div>'+
    HEART_EVENTS.map(ev=>{const done=state.triggeredEvents.indexOf(ev.id)>=0,can=!done&&state.heart>=ev.heart&&ev.cond(state);
    return '<div class="list-item"><div><div><b>'+ev.title+'</b> '+(done?"✅":"")+'</div><div class="meta">条件：'+ev.hint+'</div></div><button class="btn small '+(can?"primary":"")+'" '+(done||!can?"disabled":"")+' onclick="tryTriggerHeartEvent(\''+ev.id+'\')">'+(done?"已完成":(can?"触发":"未满足"))+'</button></div>';}).join("")+
    '<div class="section-title">关系推进</div><button class="btn '+(state.heart>=8&&!state.bouquet?"primary":"")+'" '+(state.heart<8||state.bouquet?"disabled":"")+' onclick="giveBouquet()">8心：送花束确认恋爱</button>'+
    '<button class="btn '+(state.dating&&state.heart>=10&&(state.inventory["美人鱼吊坠"]||0)>=1&&!state.proposed&&!state.married?"primary":"")+'" '+(state.dating&&state.heart>=10&&(state.inventory["美人鱼吊坠"]||0)>=1&&!state.proposed&&!state.married?"":"disabled")+' onclick="propose()" style="margin-top:6px">10心：求婚（需美人鱼吊坠）</button>';
}

function renderSaveTab(){
  return '<div class="section-title">存档操作</div><button class="btn primary" onclick="exportSave()">导出存档 JSON</button><button class="btn" style="margin-left:6px" onclick="document.getElementById(\'importFile\').click()">导入存档</button><input type="file" id="importFile" accept=".json,application/json" style="display:none" onchange="importSave(event)"><button class="btn danger" style="margin-top:8px" onclick="resetGame()">重置游戏</button><div class="section-title">当前摘要</div><div class="small-text">时间：'+state.season+state.day+'日 '+fmtTime(state.minutes)+'<br>地点：'+state.location+'<br>好感：'+state.affection+'/3500（'+state.heart+'心）<br>已解锁地点：'+state.unlockedLocations.length+'<br>日记数：'+(state.diaryEntries?state.diaryEntries.length:0)+'<br>历史轮次：'+state.chatHistory.filter(x=>x.type!=="sys-note").length+'</div>';
}
function exportSave(){
  const blob=new Blob([JSON.stringify(state,null,2)],{type:"application/json"});
  const a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download="alex_save_"+state.season+state.day+".json";a.click();
}
function importSave(e){
  const f=e.target.files&&e.target.files[0];if(!f)return;
  const r=new FileReader();
  r.onload=function(){
    try{
      const imported=JSON.parse(r.result);
      if(!imported||typeof imported!=="object"){showToast("存档文件损坏。","error");return;}
      const oldVersion=imported.schemaVersion||1;
      state=imported;
      ensureStateDefaults();
      normalizeCollapse();
      saveAll();
      renderAll();
      renderChatHistory("bottom");
      const msg=oldVersion<state.schemaVersion?"（已从 v"+oldVersion+" 迁移到 v"+state.schemaVersion+"）":"";
      showToast("存档已导入。"+msg);
    }catch(err){showToast("存档读取失败。","error")}
  };r.readAsText(f);
}
function resetGame(){
  if(!confirm("确定重置当前存档吗？"))return;
  state=JSON.parse(JSON.stringify(DEFAULT_STATE));saveAll();renderAll();startOpening();
}

/* ============ 设置与日志 ============ */
function openSettings(){
  document.getElementById("cfgMode").value=settings.mode;
  document.getElementById("cfgPreset").value=settings.preset;
  document.getElementById("cfgBase").value=settings.base;
  document.getElementById("cfgKey").value=settings.key;
  document.getElementById("cfgProxy").value=settings.proxy;
  document.getElementById("cfgModelInput").value=settings.modelInput;
  document.getElementById("cfgPriceIn").value=settings.priceIn;
  document.getElementById("cfgPriceOut").value=settings.priceOut;
  document.getElementById("cfgBalance").value=settings.balance;
  document.getElementById("cfgTemp").value=settings.temp;
  document.getElementById("cfgUserProfile").value=settings.userProfile||"";
  const sel=document.getElementById("cfgModelSelect");
  sel.innerHTML=(settings.fetchedModels||[]).map(m=>'<option value="'+m+'">'+m+'</option>').join("");
  if(settings.modelSelect)sel.value=settings.modelSelect;
  document.getElementById("apiStatusText").textContent=settings.balance?"当前记录余额："+settings.balance:"余额与价格多数站点需手动填写。";
  document.getElementById("settingsModal").classList.add("open");
}
function closeSettings(){document.getElementById("settingsModal").classList.remove("open");}
function applyPreset(){
  const p=document.getElementById("cfgPreset").value;
  if(p==="siliconflow"){document.getElementById("cfgBase").value="https://api.siliconflow.cn/v1";document.getElementById("cfgModelInput").value="deepseek-ai/DeepSeek-V3";}
  else if(p==="deepseek"){document.getElementById("cfgBase").value="https://api.deepseek.com/v1";document.getElementById("cfgModelInput").value="deepseek-chat";}
}
function saveSettings(){
  settings.mode=document.getElementById("cfgMode").value;
  settings.preset=document.getElementById("cfgPreset").value;
  settings.base=document.getElementById("cfgBase").value.trim();
  settings.key=document.getElementById("cfgKey").value.trim();
  settings.proxy=document.getElementById("cfgProxy").value.trim();
  settings.modelSelect=document.getElementById("cfgModelSelect").value;
  settings.modelInput=document.getElementById("cfgModelInput").value.trim();
  settings.priceIn=Number(document.getElementById("cfgPriceIn").value)||0;
  settings.priceOut=Number(document.getElementById("cfgPriceOut").value)||0;
  settings.balance=document.getElementById("cfgBalance").value.trim();
  settings.temp=Number(document.getElementById("cfgTemp").value)||0.85;
  settings.userProfile=document.getElementById("cfgUserProfile").value.trim()||SETTINGS_DEFAULT.userProfile;
  saveAll();closeSettings();renderStatusBar();
  showToast("设置已保存。");
}
function fetchModels(){
  const base=document.getElementById("cfgBase").value.trim().replace(/\/+$/,""),key=document.getElementById("cfgKey").value.trim(),proxy=document.getElementById("cfgProxy").value.trim();
  let url=base+"/models";if(proxy)url=proxy+encodeURIComponent(url);
  const st=document.getElementById("apiStatusText");st.textContent="正在拉取模型列表…";
  fetch(url,{headers:{Authorization:"Bearer "+key}})
    .then(res=>{if(!res.ok)throw new Error("HTTP "+res.status);return res.json();})
    .then(json=>{const list=((json.data)||[]).map(x=>x.id).filter(Boolean);settings.fetchedModels=list;const sel=document.getElementById("cfgModelSelect");sel.innerHTML=list.map(m=>'<option value="'+m+'">'+m+'</option>').join("");if(list.length)settings.modelSelect=list[0];st.textContent="已拉取 "+list.length+" 个模型。价格与余额可在左侧手动填写。";})
    .catch(err=>{st.textContent="拉取失败："+String(err.message||err).slice(0,80)+"（可手动填模型ID）";});
}

/* ============ 家人 / 回忆 / 快捷栏 ============ */
function renderFamilyTab(){
  const aff=state.npcAffection||{},talked=state.npcTalked||{};
  function row(id){
    const npc=NPCS[id];
    const a=aff[id]||0;
    const pct=Math.min(100,a/500*100);
    const atHome=state.location==="Alex家";
    const t=talked[id];
    return '<div class="list-item"><div style="flex:1;min-width:0"><div><b>'+npc.name+'</b> <span class="tag">'+npc.role+'</span></div><div class="progress"><i style="width:'+pct+'%"></i></div><div class="meta">好感：'+a+'/500'+(t?' · 今天已聊过':'')+'</div></div><button class="btn small '+(atHome&&!t?"primary":"")+'" '+(atHome&&!t?"":"disabled")+' onclick="talkToNpc(\''+id+'\')">'+(t?"已聊过":"说话")+'</button></div>';
  }
  return '<div class="section-title">家人</div><div class="small-text">乔治和艾芙琳住在【Alex家】。多去陪他们聊聊天吧。</div>'+row("george")+row("evelyn");
}
function renderAlbumTab(){
  let html='<div class="section-title">成就</div>';
  html+=ACHIEVEMENTS.map(a=>{
    const done=state.achievements.indexOf(a.id)>=0;
    return '<div class="list-item"><div><div><b>'+(done?"✅":"🔒")+' '+a.name+'</b></div><div class="meta">'+a.desc+'</div></div></div>';
  }).join("");
  html+='<div class="section-title">回忆册</div>';
  const evTitles=(state.triggeredEvents||[]).map(id=>{const ev=HEART_EVENTS_BY_ID[id];return ev?ev.title:id;});
  html+='<div class="small-text"><b>已触发事件：</b>'+(evTitles.length?evTitles.join('、'):'无')+'</div>';
  const festNames=(state.festivalAttended||[]).map(id=>{const f=FESTIVALS.filter(x=>x.id===id)[0];return f?f.name:id;});
  html+='<div class="small-text" style="margin-top:6px"><b>参加过的节日：</b>'+(festNames.length?festNames.join('、'):'无')+'</div>';
  const dateLocs=[];(state.inviteHistory||[]).forEach(x=>{if(x&&x.loc&&dateLocs.indexOf(x.loc)<0)dateLocs.push(x.loc);});
  html+='<div class="small-text" style="margin-top:6px"><b>约会过的地点：</b>'+(dateLocs.length?dateLocs.join('、'):'无')+'</div>';
  html+='<div class="small-text" style="margin-top:6px"><b>送过的礼物：</b>'+((state.giftedTypes||[]).length?state.giftedTypes.join('、'):'无')+'</div>';
  html+='<div class="small-text" style="margin-top:6px"><b>日记：</b>'+((state.diaryEntries||[]).length)+' 篇</div>';
  return html;
}
function renderQuickRow(){
  const festBtn=document.getElementById("btnFestival");
  const marriedBtn=document.getElementById("btnMarried");
  if(festBtn)festBtn.style.display=getFestival(state)?"":"none";
  if(marriedBtn)marriedBtn.style.display=state.married?"":"none";
}

/* ============ 手机端模式切换 ============ */
function applyMode(){
  const saved=store.get("stardew_alex_mode");
  if(saved==="mobile"||saved==="desktop")mobileMode=(saved==="mobile");
  else mobileMode=(window.innerWidth<=820);
  document.body.classList.toggle("mobile",mobileMode);
  renderStatusBar();
  switchMobileView(currentMobileView);
}
function toggleMode(){
  mobileMode=!mobileMode;
  store.set("stardew_alex_mode",mobileMode?"mobile":"desktop");
  applyMode();
}
function switchMobileView(view){
  if(view!=="chat"&&view!=="portrait"&&view!=="tabs")view="chat";
  currentMobileView=view;
  document.querySelectorAll(".layout .panel").forEach(p=>p.classList.remove("view-active"));
  const map={chat:".chat-panel",portrait:".portrait-panel",tabs:".tabs-panel"};
  const target=document.querySelector(map[view]);
  if(target)target.classList.add("view-active");
  document.querySelectorAll(".mn-btn").forEach(b=>b.classList.toggle("active",b.dataset.view===view));
  if(view==="portrait")renderPortraitControls();
  if(view==="tabs")renderTab();
}
