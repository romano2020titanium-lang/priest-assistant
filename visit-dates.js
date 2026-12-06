/* Smart Priest: show the real last-visit date next to "N days" text. Additive, read-only. */
(function(){
"use strict";
var MARK="\u2060";
var fmt;try{fmt=new Intl.DateTimeFormat("ar-EG",{day:"numeric",month:"long",year:"numeric",timeZone:"Africa/Cairo"})}catch(e){return}
function cairoToday(){try{var p=new Intl.DateTimeFormat("en-CA",{timeZone:"Africa/Cairo",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date()).split("-");return Date.UTC(+p[0],+p[1]-1,+p[2])}catch(e){var d=new Date();return Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())}}
function toN(s){return parseInt(String(s).replace(/[\u0660-\u0669]/g,function(c){return c.charCodeAt(0)-1632}),10)}
var R1=/(?:\u0645\u0646\u0630)\s*([0-9\u0660-\u0669]+)\s*\u064a\u0648\u0645(?![\u0600-\u06ff])/; /* منذ N يوم */
var R2=/([0-9\u0660-\u0669]+)\s*\u064a\u0648\u0645(?![\u0600-\u06ff])\s*\u0645\u0646\u0630 \u0622\u062e\u0631 \u0627\u0641\u062a\u0642\u0627\u062f/; /* N يوم منذ آخر افتقاد */
function dateOf(n){return fmt.format(new Date(cairoToday()-n*86400000))}
function fix(root){
 var w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT,null),a=[],t;
 while((t=w.nextNode())){var v=t.nodeValue;if(!v||v.indexOf(MARK)>=0)continue;if(v.indexOf("\u064a\u0648\u0645")<0)continue;
  var p=t.parentNode;if(p&&/^(SCRIPT|STYLE|TEXTAREA|INPUT)$/.test(p.nodeName))continue;
  var m=R2.exec(v)||R1.exec(v);if(!m)continue;
  var n=toN(m[1]);if(!(n>=0&&n<40000))continue;
  /* skip if the same text already shows an explicit date */
  if(/\u0622\u062e\u0631 \u0627\u0641\u062a\u0642\u0627\u062f:/.test(v))continue;
  a.push([t,n]);}
 a.forEach(function(x){x[0].nodeValue=x[0].nodeValue+MARK+" \u00b7 \u0622\u062e\u0631 \u0627\u0641\u062a\u0642\u0627\u062f: "+dateOf(x[1])});
}
var busy=false;
function run(){if(busy)return;busy=true;setTimeout(function(){busy=false;try{obs.disconnect();fix(document.body)}catch(e){}try{obs.observe(document.body,{childList:true,subtree:true,characterData:true})}catch(e){}},120)}
var obs=new MutationObserver(run);
function start(){try{fix(document.body);obs.observe(document.body,{childList:true,subtree:true,characterData:true})}catch(e){}}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",start);else start();
})();
