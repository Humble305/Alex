"use strict";
/* js/ai.js — AI 请求、prompt 构建与响应解析 */
/* ============ AI 日记重写 ============ */
function buildEndpoint(path){
  let url=settings.base.replace(/\/+$/,"")+path;
  if(settings.proxy)url=settings.proxy+encodeURIComponent(url);
  return url;
}
function currentModel(){return (settings.modelSelect||settings.modelInput||"").trim();}
function requestChatCompletion(messages,onOk,onErr){
  fetch(buildEndpoint("/chat/completions"),{method:"POST",headers:{"Content-Type":"application/json","Authorization":"Bearer "+settings.key},body:JSON.stringify({model:currentModel(),messages:messages,temperature:Number(settings.temp)||0.85,stream:false})})
    .then(res=>{if(!res.ok)throw new Error("HTTP "+res.status);return res.json();})
    .then(data=>{
      const content=(data.choices&&data.choices[0]&&data.choices[0].message&&data.choices[0].message.content)||"";
      onOk(content);
    })
    .catch(onErr);
}

function buildDiaryAIPrompt(entry){
  const recent=state.diaryEntries.filter(x=>x.id!==entry.id).slice(-3).reverse().map(x=>"- "+x.dayLabel+"："+truncateText(x.content,100)).join("\n")||"无";
  return "你是《星露谷物语》里的Alex，请以第一人称写 "+entry.dayLabel+" 的日记。\n"+
    "要求：\n1. 嘴硬、简短、别扭，像练格球的少年，不文绉绉。\n2. 只写当天真实发生的事，不编造没有发生的事件。\n3. 80—150字。\n"+
    "4. 正文结束后另起一行写：关键词：词1、词2、词3（3—6个，方便以后搜索，含地点/事件/礼物/人物）\n"+
    "当天：日期 "+entry.dayLabel+"，天气 "+entry.weather+"，地点 "+entry.location+"，好感 "+entry.heart+"心（"+entry.relationship+"）。\n"+
    "当天发生："+(entry.events&&entry.events.length?entry.events.join("；"):"平常的一天")+"\n"+
    "最近日记参考：\n"+recent;
}
function parseDiaryAIResponse(content,fallbackKeywords){
  let kws=fallbackKeywords||[];
  const m=content.match(/(?:关键词|关键字)[:：]\s*(.+)/);
  if(m){
    const raw=m[1].trim();
    const arr=raw.split(/[、,，\s]+/).map(s=>s.trim()).filter(Boolean);
    if(arr.length)kws=arr.slice(0,6);
    content=content.replace(m[0],"").trim();
  }
  if(kws.length<3){["训练","达斯迪","河间大道"].forEach(k=>{if(kws.length<3&&kws.indexOf(k)<0)kws.push(k);});}
  return{content:content.trim(),keywords:kws.slice(0,6)};
}
function rewriteDiaryWithAI(entry,isManual){
  if(settings.mode!=="api"||!settings.key){if(isManual){localRegenerateDiary(entry);showToast("日记已重新生成");}return;}
  entry.regenerating=true;
  if(isManual){saveAll();renderDiaryList();}
  const messages=[
    {role:"system",content:"你是Alex，只输出日记正文和关键词行，不要其他解释。"},
    {role:"user",content:buildDiaryAIPrompt(entry)}
  ];
  requestChatCompletion(messages,function(content){
    const parsed=parseDiaryAIResponse(content,entry.keywords);
    if(parsed.content.length>10){
      entry.content=parsed.content;entry.keywords=parsed.keywords;entry.source="ai";
    }
    entry.regenerating=false;
    saveAll();
    if(document.getElementById("diaryList"))renderDiaryList();
    if(isManual)showToast("日记已重新生成");
  },function(){
    entry.regenerating=false;
    if(isManual){
      localRegenerateDiary(entry);
      showToast("AI重写失败，已换本地版本","error");
    }else{saveAll();}
  });
}

/* ============ AI 对话 ============ */
function buildSystemPrompt(currentText){
  return "你是《星露谷物语》中的Alex，鹈鹕镇河间大道1号的格球运动员。人设：20岁上下，金棕色短发，高大结实，傲慢爱吹嘘但内心自我怀疑；12岁失去母亲，父亲酗酒骂他废物后离家，被祖父母乔治与艾芙琳接回；母亲留下音乐盒，每年忌日独自去海滩哭。对用户先否认、再承认、最后笨拙珍惜。嘴硬，不擅长细腻表达。\n"+
    "用户："+(settings.userProfile||"新来的农夫")+"\n"+
    "当前状态："+state.season+state.day+"日 "+fmtTime(state.minutes)+" "+state.weather+"，用户在"+state.location+"，Alex在"+getAlexLocationText()+"，好感"+state.affection+"/3500（"+state.heart+"心，"+state.relationship+"）。\n"+
    "婚姻与家人：婚姻="+(state.married?"已婚":"未婚")+"，乔治好感"+(state.npcAffection?state.npcAffection.george:0)+"，艾芙琳好感"+(state.npcAffection?state.npcAffection.evelyn:0)+(getFestivalDay(state)?"，今日是"+getFestivalDay(state).name:"")+"。\n"+
    "已解锁地点："+state.unlockedLocations.join("、")+"。\n"+
    buildDiaryMemoryBlock(currentText||"")+"\n"+
    "输出要求：1.第三人称写Alex，对用户称你。2.环境旁白用反引号包裹，30—60字。3.对话格式：▷ Alex | "+TIME_LABEL(state.minutes/60)+" 换行 「不超过20字」。4.每句对话后跟动作旁白，30—50字。5.末尾必须用三个反引号text代码块输出Alex心理活动，7—15行。6.不替用户说话、做决定、跳过剧情。";
}
function buildPriorContext(idx){
  const items=state.chatHistory.slice(Math.max(0,idx-6),idx).filter(x=>x.type!=="sys-note");
  return items.map(x=>{const first=x.turn&&x.turn.dialogues&&x.turn.dialogues[0]?x.turn.dialogues[0].text:"";return "- "+(x.userInput?"用户："+x.userInput:x.payload&&x.payload.label?x.payload.label:"")+" Alex："+first;}).join("\n");
}
function parseAIResponseToTurn(content){
  let innerOs=[];const osMatch=content.match(/```(?:text)?\s*([\s\S]*?)```/);
  if(osMatch){innerOs=osMatch[1].trim().split("\n").map(s=>s.trim()).filter(Boolean);content=content.replace(osMatch[0],"");}
  const lines=content.split("\n").map(l=>l.trim()).filter(Boolean),dialogues=[],narr=[];
  for(let i=0;i<lines.length;i++){
    const line=lines[i];
    if(line.indexOf("▷")===0){
      const time=(line.split("|")[1]||"").trim()||TIME_LABEL(state.minutes/60);
      let textLine=lines[++i]||"";textLine=textLine.replace(/^[「『"]|[」』"]$/g,"");
      let action="";
      if(lines[i+1]&&lines[i+1].indexOf("▷")!==0)action=(lines[++i]||"").replace(/`/g,"");
      dialogues.push({time:time,text:textLine,action:action});
    }else if(line.indexOf("`")===0||line.indexOf("“")===0)narr.push(line.replace(/`/g,""));
    else if(line.indexOf("【状态】")!==0)narr.push(line);
  }
  if(!dialogues.length&&!narr.length)narr.push(content.slice(0,80));
  return{narration:narr,dialogues:dialogues,innerOs:innerOs};
}
function callAI(userText,type){
  const isTalk=type==="talk";
  if(isTalk){
    const alexHere=alexPresentHere();
    if(!alexHere){showToast("Alex现在不在"+state.location+"（他在"+getAlexLocationText()+"）。可看地图过去找他。");return;}
  }
  state._thinking=true;renderChatHistory("bottom");
  const messages=[{role:"system",content:buildSystemPrompt(userText||type)},{role:"user",content:userText}];
  requestChatCompletion(messages,function(content){
    const turn=parseAIResponseToTurn(content);
    state._thinking=false;
    if(isTalk&&!state.talkedToday){state.talkedToday=true;addAffection(20);}
    state.memories.push("用户说："+userText.slice(0,30));
    if(isTalk)logTodayEvent("和Alex说话："+userText.slice(0,16));else if(type==="train")logTodayEvent("看Alex训练");
    pushTurn(isTalk?"dialogue":type,turn,{userInput:isTalk?userText:"",payload:{replyType:type,label:isTalk?"日常搭话":"看他训练"}});
    advanceTime(10);
  },function(err){
    state._thinking=false;showToast("AI请求失败："+String(err.message||err).slice(0,100)+"（已回退本地剧情）","error");
    handleLocalTurn(type||"talk",userText);
  });
}
function callAIRegen(item,idx,onFailLocal){
  const prior=buildPriorContext(idx);
  let task="";
  if(item.type==="event")task="这是红心事件的重新生成。保持事件事实和剧情结果不变，只重写环境旁白、Alex台词动作和心理活动。事件标题："+(item.payload.label||"");
  else if(item.type==="gift")task="这是送礼物反应的重新生成。礼物："+(item.payload.giftName||"")+"，等级："+(item.payload.giftLevel||"")+"。保持反应等级一致，重写台词动作和心理活动。";
  else if(item.type==="invite")task="这是邀请Alex同行的重新生成。地点："+(item.payload.inviteLocation||"")+"。保持他答应的结果，重写台词动作和心理活动。";
  else if(item.type==="date")task="这是和Alex约会场景的重新生成。地点："+(item.payload.dateLocation||"")+"。保持约会事实，重写台词动作和心理活动。";
  else task="这是日常对话的重新生成。用户说："+(item.userInput||"")+"。保持Alex人设，重写这一轮。";
  const messages=[{role:"system",content:buildSystemPrompt(item.userInput||task)+"\n此前上下文：\n"+prior},{role:"user",content:task}];
  requestChatCompletion(messages,function(content){
    item.turn=parseAIResponseToTurn(content);item.regenerating=false;regenBusy=false;saveAll();renderChatHistory(item.id);
  },function(err){
    showToast("重生成失败，已改用本地变体："+String(err.message||err).slice(0,60),"error");onFailLocal();
  });
}
