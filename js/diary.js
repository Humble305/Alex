"use strict";
/* js/diary.js — 本地日记生成、记忆注入与日记弹窗 */
/* ============ 本地日记生成 ============ */
function generateLocalDiaryContent(entry,v){
  v=v||0;
  const events=entry.events||[];
  const loc=entry.location||"河间大道";
  const weather=entry.weather||"晴";
  let giftName="",giftLevel="";
  const giftEv=events.filter(e=>e.indexOf("送Alex「")===0)[0];
  if(giftEv){const m=giftEv.match(/送Alex「(.+?)」（(.+?)）/);if(m){giftName=m[1];giftLevel=m[2];}}
  let dateLoc="",inviteLoc="",missedLoc="";
  events.forEach(e=>{
    let m;
    if((m=e.match(/^和Alex在(.+?)约会$/)))dateLoc=m[1];
    if((m=e.match(/^邀请Alex去(.+)$/)))inviteLoc=m[1];
    if((m=e.match(/^没去赴约：(.+)$/)))missedLoc=m[1];
  });
  let heartEvTitle="",heartEvId="";
  const evEv=events.filter(e=>e.indexOf("触发事件：")===0)[0];
  if(evEv){heartEvTitle=evEv.replace("触发事件：","");const found=HEART_EVENTS.filter(x=>x.title===heartEvTitle)[0];if(found)heartEvId=found.id;}
  let farmStage="";
  events.forEach(e=>{const m=e.match(/^农场劳作，进度到(.+)$/);if(m)farmStage=m[1];});
  const unlocked=[];events.forEach(e=>{const m=e.match(/^地图解锁：(.+)$/);if(m)unlocked.push(m[1]);});
  const hasIntro=events.some(e=>e.indexOf("初遇")>=0)||(entry.season==="春"&&entry.day===1);
  const hasTalk=events.some(e=>e.indexOf("和Alex说话")===0);
  const hasTrain=events.some(e=>e.indexOf("看Alex训练")>=0);
  const hasBouquet=events.some(e=>e.indexOf("送花束")>=0);
  const hasWedding=events.some(e=>e==="举行婚礼");
  const hasProposal=events.some(e=>e==="求婚成功");
  const festivalEv=events.filter(e=>e.indexOf("参加节日：")===0)[0];
  const festivalName=festivalEv?festivalEv.replace("参加节日：",""):"";
  const hasMarriedDaily=events.some(e=>e==="婚后日常");
  const npcNames=[];events.forEach(e=>{const m=e.match(/^和(.+?)说话$/);if(m&&m[1]!=="Alex")npcNames.push(m[1]);});

  let content="";
  if(heartEvId&&heartEvId==="e2")content=["海滩上阳光很亮，沙踩下去发软。我拿球扔过去，嘴上说不错，其实想问她信不信我能进职业队。她说信的时候，我愣了一下，没敢表现得太明显。今天风不大，球感还行。"][v%1];
  else if(heartEvId&&heartEvId==="e4")content=["今天在狗屋旁被她听见了那些话。父亲的事，我本来不想提。她没露出可怜我的样子，这让我松了口气。达斯迪趴在旁边，我把话题岔开了。有些事过去就过去，但今天确实有点不一样。"][v%1];
  else if(heartEvId&&heartEvId==="e5")content=["书柜前站了很久。那些书我一本都没读过，说出来的时候有点难听。她没笑我，也没急着安慰。我嘴上说真没用，心里却希望她能说点别的。光练球到底够不够，我也说不准。"][v%1];
  else if(heartEvId&&heartEvId==="e6")content=["今天为之前的态度道了歉。说出口比举重还累，但她没走，还愿意听。既然她给面子，我就不能一直像以前那样。重新开始训练，明天早点起。至少先把这口气撑住。"][v%1];
  else if(heartEvId&&heartEvId==="e8")content=["又到了我妈离开的日子。海滩上没别人，音乐盒响的时候我还是没忍住。她过来了，没多问，只坐在旁边。这件事我本来不打算让谁知道。现在被她看见，好像也没那么难堪。别告诉别人就行。"][v%1];
  else if(heartEvId&&heartEvId==="e10")content=["餐吧包间里灯很暖。我把话说了，没再绕。等她/他开口的时候，手心全是汗。无论答案是什么，至少这次我没躲。回来的路不算长，心里却一直静不下来。"][v%1];
  else if(heartEvId&&heartEvId==="e14")content=["里屋被收拾成看球的地方，电视亮着，几个人坐在一起。职业梦也许实现不了，但现在的日子不坏。她就在旁边。原来不用一直证明什么，也能过得挺踏实。这大概也算实现梦想的一种方式。"][v%1];
  else if(hasWedding)content=["今天在鹈鹕镇广场结了婚。阳光很好，乔治和艾芙琳坐在第一排，达斯迪也来了。我把戒指戴到她/他手上的时候，手其实在抖。以后就不是一个人了，这话我憋了很久，今天总算说出口。以后的日子，一起过。"][v%1];
  else if(hasProposal)content=["她/他今天在海滩上，把美人鱼吊坠递了过来。我愣了好一会儿，才想起来该说什么。原来被人坚定地选中的感觉是这样的。婚礼就定在三天后，我得把这件事好好记下来，不能搞砸。"][v%1];
  else if(festivalName)content=["今天是"+festivalName+"。和她/他一起去的时候，人很多，我一直没敢离得太远。这种热闹的日子，以前我都是一个人站在边上。今年不一样了，她/他就在我旁边。回来的时候手心还是热的。"][v%1];
  else if(hasMarriedDaily)content=["婚后的一天。早上起来，她/他已经在旁边，我假装还没醒，其实早醒了。搬来农场之后，日子好像一下子踏实下来。我做早饭，她/他收碗。这种再平常不过的事，放在以前我想都不敢想。"][v%1];
  else if(npcNames.length)content=["今天她/他和"+(npcNames[0]||"家人")+"说了会儿话。我装作不在意，其实竖着耳朵在听。家里人能接受她/他，我比谁都高兴，只是嘴上不肯说。看他们聊得来，我心里挺踏实。"][v%1];
  else if(missedLoc){
    const arr=[
      "昨天说好去"+missedLoc+"，没等到人。算了，也许她有事。今天训练都提不起劲，达斯迪倒一直趴着。下次见面我得问一句，但别显得太在意。说好了的事，总该有个交代。",
      "约好的"+missedLoc+"，最后没去成。我在那儿站了一阵，护腕都没心思系紧。算了，不发作。等她来的时候再问，总不能一直干等。"
    ];content=arr[v%arr.length];
  }else if(dateLoc){
    const arr=[
      "今天和她在"+dateLoc+"待了一阵。我嘴上说顺便，其实挺早就到了。她说话的时候，我没怎么抢话，倒觉得时间过得有点快。回来路上风还没停，今天算不错。",
      "去了"+dateLoc+"。我本来只打算露个面，结果待得比想的久。她看起来比平时精神一点，我也没泼冷水。下次要是有空，也许还能再走一趟。"
    ];content=arr[v%arr.length];
  }else if(inviteLoc){
    const arr=[
      "约好去"+inviteLoc+"，时间还没到。我嘴上说随便，其实把护腕系好了。别显得太急，也别迟到。到时候看看她来不来。",
      "今天跟她说好去"+inviteLoc+"。答得挺干脆，回头想想又有点在意。训练时多做了几组，把这事先压下去。到点就去，别让她等。"
    ];content=arr[v%arr.length];
  }else if(giftName){
    let react="这个确实合心意";
    if(giftLevel==="喜欢")react="算她会挑";
    else if(giftLevel==="一般")react="不算特别，但也是心意";
    else if(giftLevel==="不喜欢"||giftLevel==="讨厌")react="实在用不上，不过也不好当面说什么";
    const arr=[
      "她送了"+giftName+"。我嘴上随便应了一声，东西倒是收好了。"+react+"。别表现得太高兴，不过她居然记得，我确实有点意外。下次训练多来一组，就当没白收。",
      "今天收到"+giftName+"。"+react+"。我先放到一边，回头又拿起来看了一眼。这种被人记着的感觉不算坏，但我不想显得太在意。收好就行。"
    ];content=arr[v%arr.length];
  }else if(hasIntro){
    const arr=[
      "今天河间大道来了个新农夫。拖着大箱子，脸色淡，看着不像能干农活。我嘴上没客气，其实也说不清为什么多看了两眼。要是真留下来，明天说不定还会路过树下。先看看再说。",
      "新来的农夫站在路边，行李不轻。我先报了名字和住址，话说得随意，心里倒记了一下这张脸。她看起来有点累，不知道能撑几天。不过能来乡下，总比光说不做强。"
    ];content=arr[v%arr.length];
  }else if(farmStage){
    const arr=[
      "她农场那边到"+farmStage+"了。看着她忙来忙去，脸色还是偏淡，我提醒了别硬撑。重活本来可以喊我，我每天训练，力气够用。嘴上说得随意，其实有点担心。明天路过再问一句。",
      "农场进度到"+farmStage+"了。她一个人搬这搬那，我看了会儿，还是没忍住说了句别太拼。她应没应我没听清。反正我就在附近，真要帮忙也方便。"
    ];content=arr[v%arr.length];
  }else if(unlocked.length){
    const arr=[
      "今天去了"+unlocked[0]+"。路不算远，风里有点新味道。以后要是她想去，我也知道怎么走了。训练照旧，达斯迪也没闹。没什么大不了的，日子还长。",
      "地图上又多认得了"+unlocked[0]+"。地方不算新鲜，但有人一起去的话，大概会不一样。先记着路，回头她要问，我能带她走。"
    ];content=arr[v%arr.length];
  }else if(hasTalk||hasTrain||hasBouquet){
    const arr=[
      "今天在河间大道练球，达斯迪趴在狗窝旁。她路过时搭了几句话，我嘴上敷衍过去，实际都记得。农场活重，她看起来还是偏瘦。别硬撑就行，重活喊我一声也不是不行。",
      "照常训练。抛球、接球、再做一组，力气还在。她今天来过，说的话不多，倒让时间过得快了一点。晚上风有点凉，我收了护腕，想着明天她要经过，还可以再问一句农场怎么样。",
      "今天没什么大事，就是说话、训练、看看达斯迪。她来的时候我装得挺随意，其实注意力一直在那边。这样一天天过也不错，至少不用一个人练球。"
    ];content=arr[v%arr.length];
  }else{
    const arr=[
      "今天天气"+weather+"，在"+loc+"待了一阵。训练照旧，达斯迪也没闹。她来过的话，我会记得；没来，就先把明天的事想好。没什么大不了的，日子还长。",
      "平常的一天。做完训练，护腕松下来，风从河间大道那边吹过来。她要是明天路过，我大概还会问一句农场怎么样。别的不多想，先把眼前过好。"
    ];content=arr[v%arr.length];
  }

  const kws=[];
  if(heartEvId){(HEART_EVENT_KW[heartEvId]||[]).forEach(k=>kws.push(k));kws.push("心事件");}
  if(giftName){kws.push(giftName,giftLevel,"礼物");}
  if(dateLoc){kws.push(dateLoc,"约会");}
  else if(inviteLoc){kws.push(inviteLoc,"邀请");}
  if(missedLoc){kws.push(missedLoc,"失约");}
  if(hasIntro){kws.push("初遇","新农夫");}
  if(farmStage){kws.push("农场",farmStage);}
  if(unlocked.length){unlocked.forEach(x=>kws.push(x));kws.push("地图解锁");}
  if(hasTalk||hasTrain){kws.push("日常","训练");}
  if(hasBouquet)kws.push("花束","恋爱");
  if(hasWedding)kws.push("婚礼","结婚","家人");
  if(hasProposal)kws.push("求婚","美人鱼吊坠","海滩");
  if(festivalName)kws.push(festivalName,"节日");
  if(hasMarriedDaily)kws.push("婚后","日常","农场");
  npcNames.forEach(n=>kws.push(n,"家人"));
  kws.push(loc,entry.relationship||"初识");
  const seen={},out=[];
  kws.forEach(k=>{k=String(k||"").trim();if(!k||seen[k])return;seen[k]=1;out.push(k);});
  ["训练","达斯迪","河间大道"].forEach(fill=>{if(out.length<3&&!seen[fill]){seen[fill]=1;out.push(fill);}});
  return{content:content,keywords:out.slice(0,6)};
}

function createDiaryForEndedDay(ended){
  const entry={
    id:makeDiaryId(),year:ended.year,season:ended.season,day:ended.day,
    dayKey:ended.year+"-"+ended.season+"-"+ended.day,dayLabel:ended.season+ended.day+"日",
    weather:ended.weather,heart:ended.heart,relationship:ended.relationship,location:ended.location,
    events:ended.events.slice(),content:"",keywords:[],source:"local",variantIndex:0,collapsed:false,regenerating:false
  };
  const res=generateLocalDiaryContent(entry,0);
  entry.content=res.content;entry.keywords=res.keywords;
  (state.diaryEntries||[]).forEach(d=>{d.collapsed=true;});
  if(!Array.isArray(state.diaryEntries))state.diaryEntries=[];
  state.diaryEntries.push(entry);
  if(state.diaryEntries.length>60)state.diaryEntries=state.diaryEntries.slice(-60);
  if(settings.mode==="api"&&settings.key)rewriteDiaryWithAI(entry,false);
}

function localRegenerateDiary(entry){
  entry.variantIndex=(entry.variantIndex||0)+1;
  const res=generateLocalDiaryContent(entry,entry.variantIndex);
  entry.content=res.content;entry.keywords=res.keywords;entry.source="local";entry.regenerating=false;
  saveAll();renderDiaryList();
}
function regenerateDiary(id,ev){
  if(ev&&ev.stopPropagation)ev.stopPropagation();
  const entry=state.diaryEntries.find(x=>x.id===id);
  if(!entry||entry.regenerating)return;
  if(settings.mode==="api"&&settings.key)rewriteDiaryWithAI(entry,true);
  else{localRegenerateDiary(entry);showToast("日记已重新生成");}
}
function toggleDiary(id,ev){
  if(ev&&ev.stopPropagation)ev.stopPropagation();
  const entry=state.diaryEntries.find(x=>x.id===id);
  if(!entry)return;
  entry.collapsed=!entry.collapsed;saveAll();renderDiaryList();
}

/* ============ 长线记忆注入（事件上下文用 _eventAge 控制有效期） ============ */
function buildDiaryMemoryBlock(currentText){
  const entries=state.diaryEntries||[];
  const parts=[];
  parts.push("【Alex长期日记记忆库】");
  if(!entries.length){parts.push("暂无日记。");}
  else{
    const recent=entries.slice(-3).reverse();
    parts.push("最近日记：");
    recent.forEach(e=>parts.push("- "+e.dayLabel+"："+truncateText(e.content,120)+"（关键词："+(e.keywords||[]).join("、")+"）"));
    const old=entries.slice(0,-3);
    const evCtx=(state._eventAge<=2&&state.currentEvent)?state.currentEvent:"";
    const ctx=(currentText||"")+" "+(state.location||"")+" "+(state.weather||"")+" "+(state.relationship||"")+" "+evCtx;
    const scored=old.map(e=>{
      let score=0;
      (e.keywords||[]).forEach(k=>{if(k&&ctx.indexOf(k)>=0)score+=3;});
      if(e.location&&ctx.indexOf(e.location)>=0)score+=2;
      return{e:e,score:score};
    }).filter(x=>x.score>0).sort((a,b)=>b.score-a.score).slice(0,2);
    if(scored.length){
      parts.push("相关旧日记：");
      scored.forEach(x=>parts.push("- "+x.e.dayLabel+"："+truncateText(x.e.content,120)+"（关键词："+(x.e.keywords||[]).join("、")+"）"));
    }
  }
  const milestones=(state.triggeredEvents||[]).map(id=>{const ev=HEART_EVENTS_BY_ID[id];return ev?ev.title:id;}).join("、")||"无";
  parts.push("核心里程碑：已触发事件="+milestones+"；当前关系="+state.relationship+"（"+state.heart+"心）；当前地点="+state.location);
  const fam="家人好感：乔治"+(state.npcAffection?state.npcAffection.george:0)+"/艾芙琳"+(state.npcAffection?state.npcAffection.evelyn:0);
  const fest=getFestivalDay(state);
  parts.push("状态：婚姻="+(state.married?"已婚":"未婚")+"；"+fam+(fest?"；今日节日="+fest.name:""));
  if(state.activeInvite&&state.activeInvite.accepted&&!state.activeInvite.met)parts.push("当前约定：去"+state.activeInvite.location+" "+fmtTime(state.activeInvite.startMinutes));
  const shortMem=(state.memories||[]).slice(-8).map(m=>"- "+truncateText(m,60)).join("\n");
  if(shortMem){parts.push("短期记忆：");parts.push(shortMem);}
  parts.push("要求：回复前先扫描以上日记，保持时间、地点、事件、关系、承诺连续；自然体现记忆，不要机械复述，不编造未发生的事。");
  return parts.join("\n");
}

/* ============ 日记弹窗 UI ============ */
let diarySearchQuery="";
function openLogs(){
  const el=document.getElementById("logsContent");
  diarySearchQuery="";
  el.innerHTML='<div id="diaryStats" class="diary-stats"></div>'+
    '<div class="section-title">里程碑</div><div id="milestones" class="small-text"></div>'+
    '<div class="diary-toolbar"><input type="text" id="diarySearch" placeholder="搜索关键词/内容，如：海滩、礼物、狗屋" value="" oninput="onDiarySearch(this.value)"></div>'+
    '<div id="diaryList"></div>'+
    '<div class="section-title">短期记忆 / 每日摘要</div><div id="shortLogs" class="small-text"></div>';
  document.getElementById("logsModal").classList.add("open");
  renderDiaryList();
  renderShortLogs();
}
function closeLogs(){document.getElementById("logsModal").classList.remove("open");}
function onDiarySearch(v){diarySearchQuery=v||"";renderDiaryList();}
function renderMilestones(){
  const el=document.getElementById("milestones");if(!el)return;
  const titles=(state.triggeredEvents||[]).map(id=>{const ev=HEART_EVENTS_BY_ID[id];return ev?ev.title:id;}).join("、")||"无";
  let inv="无";
  if(state.activeInvite&&state.activeInvite.accepted&&!state.activeInvite.met)inv="去"+state.activeInvite.location+" "+fmtTime(state.activeInvite.startMinutes);
  el.innerHTML='关系：<b>'+escapeHtml(state.relationship)+'</b>（'+state.heart+'心）<br>已触发事件：'+escapeHtml(titles)+'<br>当前约定：'+escapeHtml(inv);
}
function renderDiaryStats(){
  const el=document.getElementById("diaryStats");if(!el)return;
  el.innerHTML='当前关系：<b>'+escapeHtml(state.relationship)+'</b> ｜ '+state.heart+'心 ｜ 已解锁地点：'+state.unlockedLocations.length+' ｜ 日记：'+(state.diaryEntries?state.diaryEntries.length:0)+' 篇';
}
function renderDiaryList(){
  const box=document.getElementById("diaryList");if(!box)return;
  renderDiaryStats();renderMilestones();
  const q=(diarySearchQuery||"").trim().toLowerCase();
  let list=(state.diaryEntries||[]).slice().reverse();
  if(q){
    list=list.filter(e=>{
      const hay=((e.dayLabel||"")+" "+(e.content||"")+" "+(e.keywords||[]).join(" ")+" "+(e.location||"")+" "+(e.weather||"")).toLowerCase();
      return hay.indexOf(q)>=0;
    });
  }
  if(!list.length){
    box.innerHTML='<div class="small-text">'+(q?"没有找到匹配的日记。":"暂无日记。跨入新的一天后，Alex会写下第一篇日记。")+'</div>';
    return;
  }
  box.innerHTML=list.map(e=>{
    const kws=(e.keywords||[]).map(k=>'<span class="tag">'+escapeHtml(k)+'</span>').join("");
    return '<div class="diary-card'+(e.collapsed?" collapsed":"")+'">'+
      '<div class="diary-head" onclick="toggleDiary(\''+e.id+'\',event)">'+
        '<div><b>'+escapeHtml(e.dayLabel)+'</b> <span class="tag">'+escapeHtml(e.weather||"")+'</span> <span class="tag">'+e.heart+'心·'+escapeHtml(e.relationship||"")+'</span></div>'+
        '<div class="diary-actions">'+
          '<button class="btn tiny" onclick="toggleDiary(\''+e.id+'\',event)">'+(e.collapsed?"展开":"收起")+'</button>'+
          '<button class="btn tiny" onclick="regenerateDiary(\''+e.id+'\',event)" '+(e.regenerating?"disabled":"")+'>'+(e.regenerating?"重写中…":"↻ 重生成")+'</button>'+
        '</div>'+
      '</div>'+
      '<div class="kw-row">'+kws+'</div>'+
      '<div class="diary-body">'+escapeHtml(e.content||"")+'</div>'+
      '<div class="diary-src">'+(e.source==="ai"?"AI 重写 · ":"")+'Alex 第一人称日记</div>'+
    '</div>';
  }).join("");
}
function renderShortLogs(){
  const el=document.getElementById("shortLogs");if(!el)return;
  const mem=(state.memories||[]).slice(-8).map(m=>'<div class="list-item">'+escapeHtml(m)+'</div>').join("");
  const daily=(state.dailyLogs||[]).slice(-8).reverse().map(l=>'<div class="list-item"><div>'+escapeHtml(l.day)+' · '+escapeHtml(l.weather)+'</div><div class="meta">'+escapeHtml(l.summary)+'</div></div>').join("");
  el.innerHTML=(mem?'<div class="section-title">近期关键记忆</div>'+mem:"")+(daily?'<div class="section-title">旧版每日摘要</div>'+daily:"")||"暂无";
}
