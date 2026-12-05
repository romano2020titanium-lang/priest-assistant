/* Smart Priest Assistant: simple Google sync (no scripts, no tokens).
   Data goes to a hidden file in the priest's own Google Drive (drive.appdata scope).
   Only a public client ID lives here. Opt-in: nothing happens until the priest taps the button. */
(function(){
"use strict";
var CLIENT_ID="1069364775527-coum7eu0r4mngbui973n3kdt0mnt9o53.apps.googleusercontent.com";
var SCOPE="https://www.googleapis.com/auth/drive.appdata https://www.googleapis.com/auth/userinfo.email";
var FILE="priest-assistant-sync.json";
var STORE="priest-assistant-v1", CFG="priest-sync-config", GK="priest-gsync", PRE="priest-gsync-prebackup";
var LANGS={
 ar:{title:"المزامنة بحساب جوجل",intro:"اربط التطبيق بحساب جوجل الخاص بك بضغطة واحدة. بياناتك تُحفظ في ملف مخفي داخل حسابك أنت، ولا يراه أحد غيرك، ولا يمر عبر أي سيرفر.",btn:"🔗 ربط بحساب جوجل",linked:"مرتبط بحساب:",now:"زامن الآن",off:"إيقاف الربط",close:"إغلاق",busy:"جارٍ المزامنة…",ok:"تمت المزامنة ✓",err:"تعذرت المزامنة. تأكد من الإنترنت وحاول مرة أخرى.",denied:"لم يتم الربط. اضغط الزر وأكمل الموافقة في نافذة جوجل.",scope:"لازم تعلّم على مربع الـ Drive («See, create and delete its own configuration data») في نافذة جوجل، وبعدين اضغط Continue. اضغط الزر وجرّب تاني.",reconnect:"اضغط لإعادة الاتصال بجوجل",merged:"وصلت بيانات من جهاز آخر",script:"عندك مزامنة قديمة (Google Sheet) شغالة. ستبقى كما هي.",off_done:"تم إيقاف الربط",offline:"لا يوجد اتصال بالإنترنت"},
 en:{title:"Sync with Google",intro:"Link the app to your own Google account in one tap. Your data is kept in a hidden file inside your own account. Nobody else sees it and it does not go through any server.",btn:"🔗 Link Google account",linked:"Linked account:",now:"Sync now",off:"Turn off",close:"Close",busy:"Syncing…",ok:"Synced ✓",err:"Sync failed. Check your connection and try again.",denied:"Not linked. Tap the button and finish the Google consent window.",scope:"Please tick the Google Drive box (See, create and delete its own configuration data) in the Google window, then press Continue. Tap the button and try again.",reconnect:"Tap to reconnect to Google",merged:"Data arrived from another device",script:"You already have the older Google Sheet sync running. It stays as it is.",off_done:"Link turned off",offline:"No internet connection"},
 it:{title:"Sincronizza con Google",intro:"Collega l'app al tuo account Google con un tocco. I dati restano in un file nascosto nel tuo account. Nessun altro li vede e non passano da alcun server.",btn:"🔗 Collega account Google",linked:"Account collegato:",now:"Sincronizza ora",off:"Disattiva",close:"Chiudi",busy:"Sincronizzazione…",ok:"Sincronizzato ✓",err:"Sincronizzazione non riuscita. Controlla la connessione e riprova.",denied:"Non collegato. Tocca il pulsante e completa il consenso Google.",scope:"Spunta la casella di Google Drive (See, create and delete its own configuration data) nella finestra Google, poi premi Continue. Tocca il pulsante e riprova.",reconnect:"Tocca per riconnetterti a Google",merged:"Sono arrivati dati da un altro dispositivo",script:"Hai già la vecchia sincronizzazione Google Sheet attiva. Resta com'è.",off_done:"Collegamento disattivato",offline:"Nessuna connessione a internet"}
};
function L(){var l=(document.documentElement.lang||"ar").slice(0,2);return LANGS[l]||LANGS.ar}
function gk(){try{return JSON.parse(localStorage.getItem(GK)||"null")}catch(e){return null}}
function setgk(o){if(o)localStorage.setItem(GK,JSON.stringify(o));else localStorage.removeItem(GK)}
function hasScript(){try{var c=JSON.parse(localStorage.getItem(CFG)||"null");return !!(c&&c.url)}catch(e){return false}}
function getLocal(){try{return JSON.parse(localStorage.getItem(STORE)||"null")}catch(e){return null}}

/* ---- merge: per-item by id, newer updatedAt wins, nothing dropped; unknown list keys are kept ---- */
function isList(v){return Array.isArray(v)&&v.every(function(x){return x&&typeof x==="object"&&x.id!==undefined})}
function mergeLists(a,b){var m=new Map();(b||[]).forEach(function(x){m.set(x.id,x)});(a||[]).forEach(function(x){var y=m.get(x.id);if(!y||(x.updatedAt||0)>=(y.updatedAt||0))m.set(x.id,x)});return Array.from(m.values())}
function merge(a,b){
 a=a||{};b=b||{};
 var sa=a.settings||{},sb=b.settings||{};
 var out={};
 Object.keys(b).concat(Object.keys(a)).forEach(function(k){
  if(k==="settings")return;
  var va=a[k],vb=b[k];
  if(isList(va)||isList(vb))out[k]=mergeLists(isList(va)?va:[],isList(vb)?vb:[]);
  else out[k]=va!==undefined?va:vb;
 });
 var st=Object.assign({},sb,sa);
 ["profile","templates","checklists"].forEach(function(n){if((sb[n+"At"]||0)>(sa[n+"At"]||0)){st[n]=sb[n];st[n+"At"]=sb[n+"At"]}});
 if(isList(sa.sermons)||isList(sb.sermons))st.sermons=mergeLists(isList(sa.sermons)?sa.sermons:[],isList(sb.sermons)?sb.sermons:[]);
 out.settings=st;
 return out;
}
function canon(v){
 if(Array.isArray(v)){var a=v.map(canon);if(isList(v))a.sort(function(x,y){var p=String(x.id),q=String(y.id);return p<q?-1:p>q?1:0});return a}
 if(v&&typeof v==="object"){var o={};Object.keys(v).sort().forEach(function(k){o[k]=canon(v[k])});return o}
 return v}
function norm(o){return JSON.stringify(canon(o))}

/* ---- Google token ---- */
var tok=null,tokExp=0,gisReady=null;
function loadGIS(){
 if(gisReady)return gisReady;
 gisReady=new Promise(function(res,rej){
  if(window.google&&google.accounts&&google.accounts.oauth2)return res();
  var s=document.createElement("script");s.src="https://accounts.google.com/gsi/client";s.async=true;
  s.onload=function(){res()};s.onerror=function(){gisReady=null;rej(new Error("gis"))};document.head.appendChild(s);
 });
 return gisReady;
}
function getToken(interactive){
 if(tok&&Date.now()<tokExp-60000)return Promise.resolve(tok);
 return loadGIS().then(function(){
  return new Promise(function(res,rej){
   var g=gk()||{};
   var c=google.accounts.oauth2.initTokenClient({client_id:CLIENT_ID,scope:SCOPE,hint:g.email||undefined,
    callback:function(r){if(r&&r.access_token&&!google.accounts.oauth2.hasGrantedAllScopes(r,"https://www.googleapis.com/auth/drive.appdata")){rej(new Error("scope"))}else if(r&&r.access_token){tok=r.access_token;tokExp=Date.now()+(r.expires_in||3600)*1000;res(tok)}else rej(new Error(r&&r.error||"denied"))},
    error_callback:function(e){rej(new Error(e&&e.type||"denied"))}});
   c.requestAccessToken({prompt:interactive?(g.email?"":"select_account"):"none"});
  });
 });
}
function api(url,opt){
 opt=opt||{};opt.headers=Object.assign({Authorization:"Bearer "+tok},opt.headers||{});
 return fetch(url,opt).then(function(r){if(r.status===401){tok=null;throw new Error("auth")}if(!r.ok)throw new Error("http"+r.status);return r});
}
function findFile(){
 return api("https://www.googleapis.com/drive/v3/files?spaces=appDataFolder&q="+encodeURIComponent("name='"+FILE+"'")+"&fields=files(id,modifiedTime)&pageSize=1").then(function(r){return r.json()}).then(function(j){return j.files&&j.files[0]||null});
}
function download(id){return api("https://www.googleapis.com/drive/v3/files/"+id+"?alt=media").then(function(r){return r.text()}).then(function(t){try{return JSON.parse(t)}catch(e){return null}})}
function upload(id,obj){
 var body=JSON.stringify(obj);
 if(id)return api("https://www.googleapis.com/upload/drive/v3/files/"+id+"?uploadType=media",{method:"PATCH",headers:{"Content-Type":"application/json"},body:body}).then(function(r){return id});
 var b="gsyncb"+Date.now();
 var multi="--"+b+"\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n"+JSON.stringify({name:FILE,parents:["appDataFolder"]})+"\r\n--"+b+"\r\nContent-Type: application/json\r\n\r\n"+body+"\r\n--"+b+"--";
 return api("https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id",{method:"POST",headers:{"Content-Type":"multipart/related; boundary="+b},body:multi}).then(function(r){return r.json()}).then(function(j){return j.id});
}
function whoami(){return api("https://www.googleapis.com/oauth2/v3/userinfo").then(function(r){return r.json()}).then(function(j){return j.email||""})}

/* ---- sync ---- */
var busy=false;
function modalOpen(){var m=document.getElementById("modal");return !!(m&&m.children.length)}
function syncNow(interactive){
 if(busy)return Promise.resolve("busy");
 if(!navigator.onLine)return Promise.reject(new Error("offline"));
 busy=true;
 return getToken(interactive).then(function(){
  return findFile().then(function(f){
   var local=getLocal()||{};
   var p=f?download(f.id):Promise.resolve(null);
   return p.then(function(remote){
    var merged=merge(local,remote);
    var changedLocal=norm(merged)!==norm(local);
    var needPush=!f||!remote||norm(merged)!==norm(remote);
    var step=Promise.resolve();
    if(needPush)step=upload(f&&f.id,merged);
    return step.then(function(){
     var g=gk()||{};g.last=Date.now();setgk(g);
     if(changedLocal){
      try{localStorage.setItem(PRE,JSON.stringify({at:Date.now(),data:local}))}catch(e){}
      localStorage.setItem(STORE,JSON.stringify(merged));
      return "reload";
     }
     return "ok";
    });
   });
  });
 }).then(function(r){busy=false;return r},function(e){busy=false;throw e});
}
var lastSig=null,pushTimer=null;
function watch(){
 setInterval(function(){
  var g=gk();if(!g||!g.on)return;
  var cur=localStorage.getItem(STORE)||"";
  if(lastSig===null){lastSig=cur;return}
  if(cur!==lastSig){lastSig=cur;clearTimeout(pushTimer);pushTimer=setTimeout(function(){bg()},4000)}
 },3000);
}
function bg(){
 if(modalOpen()){setTimeout(bg,10000);return}
 syncNow(false).then(function(r){
  if(r==="reload"){toastMsg(L().merged);setTimeout(function(){location.reload()},900)}
  setChip("")
 }).catch(function(e){if(e&&e.message==="offline")return;setChip("reconnect")});
}
function toastMsg(t){try{var d=document.createElement("div");d.textContent=t;d.style.cssText="position:fixed;bottom:80px;left:50%;transform:translateX(-50%);background:#222;color:#fff;padding:10px 16px;border-radius:12px;z-index:99999;font-size:14px";document.body.appendChild(d);setTimeout(function(){d.remove()},2500)}catch(e){}}
function setChip(kind){
 var c=document.getElementById("gsChip");
 if(!kind){if(c)c.remove();return}
 if(!c){c=document.createElement("button");c.id="gsChip";c.className="btn sm";c.style.cssText="position:fixed;bottom:16px;left:16px;z-index:9999";c.onclick=function(){c.remove();syncNow(true).then(function(r){if(r==="reload")location.reload();else toastMsg(L().ok)}).catch(function(){setChip("reconnect")})};document.body.appendChild(c)}
 c.textContent="☁ "+L().reconnect;
}

/* ---- dialog ---- */
function closeDlg(){var m=document.getElementById("gsModal");if(m)m.remove()}
function dialog(){
 closeDlg();
 var t=L(),g=gk();
 var m=document.createElement("div");m.className="modal";m.id="gsModal";
 var h='<div class="sheet"><h3>'+t.title+'</h3>';
 if(g&&g.on){h+='<p class="muted sm">'+t.linked+' <b dir="ltr">'+(g.email||"")+'</b></p><p class="muted sm" id="gsMsg"></p><div class="actions"><button class="btn primary" id="gsNow">'+t.now+'</button><button class="btn" id="gsOff">'+t.off+'</button><button class="btn" id="gsClose">'+t.close+'</button></div>'}
 else{h+='<p class="muted sm">'+t.intro+'</p>'+(hasScript()?'<p class="muted sm">'+t.script+'</p>':'')+'<p class="muted sm" id="gsMsg"></p><div class="actions"><button class="btn primary" id="gsLink">'+t.btn+'</button><button class="btn" id="gsClose">'+t.close+'</button></div>'}
 h+='</div>';m.innerHTML=h;
 m.onclick=function(e){if(e.target===m)closeDlg()};
 document.body.appendChild(m);
 var $=function(i){return document.getElementById(i)},msg=function(x){var e=$("gsMsg");if(e)e.textContent=x};
 $("gsClose").onclick=closeDlg;
 function run(first){
  msg(t.busy);
  var p=getToken(true);
  if(first)p=p.then(function(){return whoami().then(function(em){setgk({on:1,email:em,since:Date.now()})})});
  p.then(function(){return syncNow(true)}).then(function(r){
   if(r==="reload"){msg(t.ok);setTimeout(function(){location.reload()},700)}else{msg(t.ok);lastSig=localStorage.getItem(STORE)||"";setTimeout(function(){if(first)dialog()},600)}
  }).catch(function(e){msg(e&&e.message==="offline"?t.offline:(e&&e.message==="scope"?t.scope:(first?t.denied:t.err)))});
 }
 if($("gsLink"))$("gsLink").onclick=function(){run(true)};
 if($("gsNow"))$("gsNow").onclick=function(){run(false)};
 if($("gsOff"))$("gsOff").onclick=function(){setgk(null);tok=null;closeDlg();toastMsg(t.off_done)};
}

/* ---- remove script-sync guide: Google link is the only sync for new users ---- */
var CT={
 ar:{wz:"🔗 ربط بحساب جوجل",sum:"🔗 المزامنة بحساب جوجل",body:["اضغط زر «مزامنة» في الأعلى، ثم «ربط بحساب جوجل».","سجّل الدخول بحساب جوجل واترك مربع «درايف» معلّمًا.","بعد الربط تتزامن بياناتك بين هاتفك والكمبيوتر."],priv:"أرقام التليفونات والزيارات تبقى على جهازك وفي حسابك على جوجل فقط."},
 en:{wz:"🔗 Link your Google account",sum:"🔗 Sync with your Google account",body:["Tap the Sync button at the top, then \"Link Google account\".","Sign in with Google and keep the Drive box ticked.","After linking, your data stays in step between phone and computer."],priv:"Phone numbers and visit notes stay only on your device and in your own Google account."},
 it:{wz:"🔗 Collega l'account Google",sum:"🔗 Sincronizzazione con l'account Google",body:["Tocca il pulsante Sincronizza in alto, poi \"Collega account Google\".","Accedi con Google e lascia selezionata la casella Drive.","Dopo il collegamento i dati restano allineati tra telefono e computer."],priv:"Numeri di telefono e note delle visite restano solo sul tuo dispositivo e nel tuo account Google."}
};
function cleanup(){
 if(hasScript())return;
 try{
  var w=window;
  if(!w.__gsWiz&&typeof w.syncWizard==="function"){var o=w.syncWizard;w.__gsWiz=1;w.syncWizard=function(){if(hasScript())return o.apply(this,arguments);dialog()}}
  var t=CT[(document.documentElement.lang||"ar").slice(0,2)]||CT.ar;
  var b=document.getElementById("wzB");if(b&&b.dataset.gc!=="1"){b.textContent=t.wz;b.dataset.gc="1"}
  var m=document.getElementById("modal");if(!m)return;
  var ds=m.querySelectorAll("details.gd");
  if(ds.length>11){var d=ds[11],sm=d.querySelector("summary");
   if(sm&&d.dataset.gc!=="1"&&/Sheet|جدول|Foglio/i.test(sm.textContent)){
    d.dataset.gc="1";sm.textContent=t.sum;
    Array.prototype.slice.call(d.children).forEach(function(c){if(c!==sm)c.remove()});
    var ol=document.createElement("ol");t.body.forEach(function(x){var li=document.createElement("li");li.textContent=x;ol.appendChild(li)});d.appendChild(ol);
   }}
  Array.prototype.forEach.call(m.querySelectorAll("li,p"),function(e){
   if(e.children.length===0&&e.dataset.gc!=="1"&&/(Google Sheet|Sheet\.|Foglio\.|في الجدول الخاص بك)/.test(e.textContent)&&!e.closest("details[data-gc='1']")){e.textContent=t.priv;e.dataset.gc="1"}
  });
 }catch(e){}
}

/* ---- hooks ---- */
function hook(){
 ["syncBtn","syncBtn2"].forEach(function(id){
  var b=document.getElementById(id);if(!b||b.dataset.gs)return;b.dataset.gs="1";
  b.addEventListener("click",function(e){
   var g=gk();
   if((g&&g.on)||!hasScript()){e.stopImmediatePropagation();e.preventDefault();dialog()}
  },true);
 });
}
function start(){
 hook();setInterval(hook,2000);cleanup();setInterval(cleanup,700);watch();
 var g=gk();
 if(g&&g.on&&navigator.onLine){
  setTimeout(function(){bg()},2500);
  window.addEventListener("online",function(){bg()});
 }
 window.PriestGSync={dialog:dialog,sync:function(){return syncNow(true)},merge:merge};
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",start);else start();
})();
