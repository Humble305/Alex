"use strict";
/* js/main.js — 对话交互入口与游戏启动 */
/* ============ 对话交互与重生成 ============ */
function startOpening(){
  if(state.chatHistory.length===0){
    pushTurn("opening",getOpeningTurn(0),{payload:{label:"初遇"}});
    state.memories.push("春1日上午，河间大道初遇，Alex试探新来的农夫能否留下。");
    logTodayEvent("初遇新农夫");
    saveAll();
  }
}
function quickAction(type){
  if(type==="talk")handleLocalTurn("talk");
  else if(type==="train")handleLocalTurn("train");
  else if(type==="farm")doFarmWork(30);
  else if(type==="wait"){advanceTime(30);showToast("你在原地等了一会儿，时间过去了30分钟。");}
}
function handleLocalTurn(type,userText){
  if(settings.mode==="api"&&settings.key){callAI(userText||type,type);return;}
  const alexHere=alexPresentHere();
  if(!alexHere&&type!=="train"){showToast("Alex现在不在"+state.location+"（他在"+getAlexLocationText()+"）。可看地图过去找他。");return;}
  if(type==="talk"&&!state.talkedToday){state.talkedToday=true;addAffection(20);}
  pushTurn(type,makeLocalReply(type,userText||"",0),{userInput:type==="talk"?(userText||""):"",payload:{replyType:type,label:type==="train"?"看他训练":"日常搭话"}});
  state.memories.push("与Alex互动："+(userText||type));
  if(type==="talk")logTodayEvent("和Alex说话："+(userText||"日常搭话").slice(0,16));
  else if(type==="train")logTodayEvent("看Alex训练");
  advanceTime(10);
}
let regenBusy=false;
function regenerateTurn(id,ev){
  if(ev&&ev.stopPropagation)ev.stopPropagation();
  if(regenBusy)return;
  const idx=state.chatHistory.findIndex(x=>x.id===id);if(idx<0)return;
  const item=state.chatHistory[idx];if(!item||item.type==="sys-note"||item.type==="move"||item.regenerating)return;
  item.regenerating=true;regenBusy=true;saveAll();renderChatHistory(id);
  const finishLocal=function(){
    item.variantIndex=(item.variantIndex||0)+1;
    let nextTurn=null;
    if(item.type==="opening")nextTurn=getOpeningTurn(item.variantIndex);
    else if(item.type==="gift")nextTurn=getGiftReaction(item.payload.giftLevel||"一般",item.variantIndex);
    else if(item.type==="event")nextTurn=getEventScript(item.payload.eventId,item.variantIndex);
    else if(item.type==="invite")nextTurn=makeInviteTurn(item.payload.inviteLocation,item.variantIndex);
    else if(item.type==="date")nextTurn=makeDateTurn(item.payload.dateLocation,item.variantIndex);
    else if(item.type==="npc")nextTurn=makeNpcReply(item.payload.npcId,item.variantIndex);
    else if(item.type==="festival")nextTurn=makeFestivalTurn(item.payload.festivalId,item.variantIndex);
    else if(item.type==="married")nextTurn=makeMarriedReply(item.variantIndex);
    else if(item.type==="proposal")nextTurn=getProposalTurn(item.variantIndex);
    else if(item.type==="wedding")nextTurn=getWeddingTurn(item.variantIndex);
    else nextTurn=makeLocalReply(item.payload.replyType||item.type,item.userInput||"",item.variantIndex);
    if(nextTurn)item.turn=nextTurn;
    item.regenerating=false;regenBusy=false;saveAll();renderChatHistory(item.id);
  };
  if(settings.mode==="api"&&settings.key)callAIRegen(item,idx,finishLocal);
  else setTimeout(finishLocal,160);
}
function sendUserInput(){
  const box=document.getElementById("userInput"),text=box.value.trim();if(!text)return;box.value="";
  if(settings.mode==="api"&&settings.key)callAI(text,"talk");
  else{
    const alexHere=alexPresentHere();
    if(!alexHere){showToast("Alex现在不在"+state.location+"（他在"+getAlexLocationText()+"）。可看地图过去找他。");return;}
    if(!state.talkedToday){state.talkedToday=true;addAffection(20);}
    pushTurn("dialogue",makeLocalReply("talk",text,0),{userInput:text,payload:{replyType:"talk",label:"日常搭话"}});
    state.memories.push("与Alex互动："+text);logTodayEvent("和Alex说话："+text.slice(0,16));
    advanceTime(10);
  }
}
document.getElementById("userInput").addEventListener("keydown",function(e){
  if(e.key==="Enter"&&!e.shiftKey){e.preventDefault();sendUserInput();}
});

function initGame(){
  try{
    ensureStateDefaults();checkRelationshipStage();applyMode();initPortrait();renderAll();
    if(!state.chatHistory.length&&state.memories.length===0)startOpening();
    else if(!state.chatHistory.length&&state.memories.length>0)showToast("已读取旧存档，聊天记录从新版本开始记录。");
    else{normalizeCollapse();renderChatHistory("bottom");showToast("读档成功："+state.season+state.day+"日 "+fmtTime(state.minutes)+" · "+state.location);}
    document.getElementById("btnBlend").textContent="白底融合："+(blendEnabled?"开":"关");
  }catch(err){showErr("初始化失败："+err.message);}
}
initGame();
