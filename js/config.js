"use strict";
/* js/config.js — 全局错误提示与工具常量 */
const banner=document.getElementById("errBanner");
function showErr(msg){banner.style.display="block";banner.textContent="运行提示："+msg;}
window.addEventListener("error",function(e){showErr((e.message||"脚本错误")+"（建议换 Safari/Chrome/Edge 打开）");});
