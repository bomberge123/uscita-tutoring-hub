const views = [...document.querySelectorAll('.view')];
function showView(id){views.forEach(v=>v.classList.toggle('active',v.id===id));document.querySelectorAll('.nav').forEach(b=>b.classList.toggle('active',b.dataset.view===id));if(id==='report')renderReport();}
document.querySelectorAll('[data-view]').forEach(b=>b.addEventListener('click',()=>showView(b.dataset.view)));
document.querySelectorAll('[data-open]').forEach(b=>b.addEventListener('click',()=>showView(b.dataset.open)));
let elapsed=0,startedAt=null,interval=null;
const clock=document.getElementById('clock'),status=document.getElementById('timerStatus'),startBtn=document.getElementById('startBtn');
function totalSeconds(){return elapsed+(startedAt===null?0:Math.floor((Date.now()-startedAt)/1000));}
function formatTime(t){const h=Math.floor(t/3600),m=Math.floor(t%3600/60),s=t%60;return [h,m,s].map(x=>String(x).padStart(2,'0')).join(':');}
function updateClock(){clock.textContent=formatTime(totalSeconds());}
startBtn.addEventListener('click',()=>{if(startedAt===null){startedAt=Date.now();interval=setInterval(updateClock,250);startBtn.textContent='Pause';status.textContent='Session in progress';}else{elapsed=totalSeconds();startedAt=null;clearInterval(interval);startBtn.textContent='Resume';status.textContent='Paused';}updateClock();});
document.getElementById('resetBtn').addEventListener('click',()=>{if(totalSeconds()>0&&!confirm('Reset the session stopwatch?'))return;elapsed=0;startedAt=null;clearInterval(interval);startBtn.textContent='Start session';status.textContent='Ready to begin';updateClock();});
const fields=['topic','teachingNotes','languageNotes','cultureNotes','nextSteps'];
const storageKey='uscita-hub-demo-notes-v1';
try{const saved=JSON.parse(localStorage.getItem(storageKey)||'{}');fields.forEach(id=>{document.getElementById(id).value=saved[id]||'';});}catch(e){console.warn('Local notes could not be loaded',e);}
function saveNotes(){const values=Object.fromEntries(fields.map(id=>[id,document.getElementById(id).value]));try{localStorage.setItem(storageKey,JSON.stringify(values));document.getElementById('saved').textContent='Notes saved on this device.';}catch(e){document.getElementById('saved').textContent='Unable to save notes in this browser.';}}
fields.forEach(id=>document.getElementById(id).addEventListener('input',saveNotes));
function report(){const get=id=>document.getElementById(id).value.trim()||'Not entered';return `uSC / ITA SESSION REPORT (PROTOTYPE)\nSession duration: ${formatTime(totalSeconds())}\nTopic: ${get('topic')}\n\nTEACHING\n${get('teachingNotes')}\n\nLANGUAGE\n${get('languageNotes')}\n\nCULTURE\n${get('cultureNotes')}\n\nNEXT STEPS\n${get('nextSteps')}\n\nResource log: Coming in a future version.\nNot submitted to USC.`;}
function renderReport(){document.getElementById('reportText').textContent=report();}
document.getElementById('copyReport').addEventListener('click',async()=>{try{await navigator.clipboard.writeText(report());document.getElementById('copyStatus').textContent='Copied!';}catch(e){document.getElementById('copyStatus').textContent='Copy unavailable. Select the report text manually.';}});
