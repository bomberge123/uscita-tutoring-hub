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
const fields=['topic','teachingNotes','languageNotes','cultureNotes','nextSteps','teachingMinutes','languageMinutes','cultureMinutes'];
const storageKey='uscita-hub-demo-notes-v1';
try{const saved=JSON.parse(localStorage.getItem(storageKey)||'{}');fields.forEach(id=>{document.getElementById(id).value=saved[id]||'';});}catch(e){console.warn('Local notes could not be loaded',e);}
function saveNotes(){renderFocus();const values=Object.fromEntries(fields.map(id=>[id,document.getElementById(id).value]));try{localStorage.setItem(storageKey,JSON.stringify(values));document.getElementById('saved').textContent='Notes saved on this device.';}catch(e){document.getElementById('saved').textContent='Unable to save notes in this browser.';}}
fields.forEach(id=>document.getElementById(id).addEventListener('input',saveNotes));

const areas=[{name:'Teaching',id:'teachingMinutes',color:'#990000'},{name:'Language',id:'languageMinutes',color:'#bd8b1c'},{name:'Culture',id:'cultureMinutes',color:'#397493'}];
function getFocus(){const vals=areas.map(a=>({...a,minutes:Math.max(0,Math.min(9999,Number(document.getElementById(a.id).value)||0))}));const sum=vals.reduce((n,a)=>n+a.minutes,0);return {vals:vals.map(a=>({...a,pct:sum?100*a.minutes/sum:0})),sum};}
function makeBars(target){const {vals,sum}=getFocus();const el=document.getElementById(target);el.replaceChildren();vals.forEach(a=>{const wrapper=document.createElement('div');wrapper.className='focus-row';const line=document.createElement('div');line.className='focus-line';const label=document.createElement('span');label.textContent=a.name;const value=document.createElement('span');value.textContent=`${a.minutes} min · ${Math.round(a.pct)}%`;line.append(label,value);const track=document.createElement('div');track.className='bar-track';const fill=document.createElement('div');fill.className='bar-fill';fill.style.width=a.pct+'%';fill.style.background=a.color;track.append(fill);wrapper.append(line,track);el.append(wrapper);});return sum;}
function renderFocus(){const sum=makeBars('focusBars');document.getElementById('focusSummary').textContent=`${sum} estimated TLC minutes recorded${sum?'':' — enter minutes to see your breakdown'}.`;}
function report(){const get=id=>document.getElementById(id).value.trim()||'Not entered';const {vals,sum}=getFocus();const focus=vals.map(a=>`${a.name}: ${a.minutes} min (${Math.round(a.pct)}%)`).join('\n');return `uSC / ITA SESSION REPORT (PROTOTYPE)\nSession duration: ${formatTime(totalSeconds())}\nEstimated TLC activity time: ${sum} minutes\n${focus}\nTopic: ${get('topic')}\n\nTEACHING\n${get('teachingNotes')}\n\nLANGUAGE\n${get('languageNotes')}\n\nCULTURE\n${get('cultureNotes')}\n\nNEXT STEPS\n${get('nextSteps')}\n\nResource log: Coming in a future version.\nNot submitted to USC.`;}
function renderReport(){const sum=makeBars('reportBars');document.getElementById('reportFocusSummary').textContent=`${sum} estimated TLC minutes recorded. This is a descriptive breakdown, not a performance rating.`;document.getElementById('reportText').textContent=report();}
document.getElementById('copyReport').addEventListener('click',async()=>{try{await navigator.clipboard.writeText(report());document.getElementById('copyStatus').textContent='Copied!';}catch(e){document.getElementById('copyStatus').textContent='Copy unavailable. Select the report text manually.';}});

renderFocus();
