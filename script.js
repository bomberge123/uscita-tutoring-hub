const views = [...document.querySelectorAll('.view')];
function showView(id){views.forEach(v=>v.classList.toggle('active',v.id===id));document.querySelectorAll('.nav').forEach(b=>b.classList.toggle('active',b.dataset.view===id));if(id==='report')renderReport();if(id==='teaching')renderTeaching();if(id==='language')renderLanguage();if(id==='culture')renderCulture();}
document.querySelectorAll('[data-view]').forEach(b=>b.addEventListener('click',()=>showView(b.dataset.view)));
document.querySelectorAll('[data-open]').forEach(b=>b.addEventListener('click',()=>showView(b.dataset.open)));
let elapsed=0,startedAt=null,interval=null;
const clock=document.getElementById('clock'),status=document.getElementById('timerStatus'),startBtn=document.getElementById('startBtn');
function totalSeconds(){return elapsed+(startedAt===null?0:Math.floor((Date.now()-startedAt)/1000));}
function formatTime(t){const h=Math.floor(t/3600),m=Math.floor(t%3600/60),s=t%60;return [h,m,s].map(x=>String(x).padStart(2,'0')).join(':');}
function updateClock(){clock.textContent=formatTime(totalSeconds());}
startBtn.addEventListener('click',()=>{if(startedAt===null){startedAt=Date.now();interval=setInterval(updateClock,250);startBtn.textContent='Pause';status.textContent='Session in progress';}else{elapsed=totalSeconds();startedAt=null;clearInterval(interval);startBtn.textContent='Resume';status.textContent='Paused';}updateClock();});
document.getElementById('resetBtn').addEventListener('click',()=>{if(totalSeconds()>0&&!confirm('Reset the session stopwatch?'))return;elapsed=0;startedAt=null;clearInterval(interval);startBtn.textContent='Start session';status.textContent='Ready to begin';updateClock();});
const fields=['sessionGoal','topic','teachingNotes','languageNotes','cultureNotes','conversationNotes','nextSteps','teachingMinutes','languageMinutes','cultureMinutes'];
const storageKey='uscita-hub-demo-notes-v1';
try{const saved=JSON.parse(localStorage.getItem(storageKey)||'{}');fields.forEach(id=>{document.getElementById(id).value=saved[id]||'';});}catch(e){console.warn('Local notes could not be loaded',e);}
function saveNotes(){renderFocus();const values=Object.fromEntries(fields.map(id=>[id,document.getElementById(id).value]));try{localStorage.setItem(storageKey,JSON.stringify(values));document.getElementById('saved').textContent='Notes saved on this device.';}catch(e){document.getElementById('saved').textContent='Unable to save notes in this browser.';}}
fields.forEach(id=>document.getElementById(id).addEventListener('input',saveNotes));

const areas=[{name:'Teaching',id:'teachingMinutes',color:'#990000'},{name:'Language',id:'languageMinutes',color:'#bd8b1c'},{name:'Culture',id:'cultureMinutes',color:'#397493'}];
function getFocus(){const vals=areas.map(a=>({...a,minutes:Math.max(0,Math.min(9999,Number(document.getElementById(a.id).value)||0))}));const combined=vals.map(a=>({...a,minutes:a.minutes+Math.round((trackedSeconds[a.name]||0)/60)}));const sum=combined.reduce((n,a)=>n+a.minutes,0);return {vals:combined.map(a=>({...a,pct:sum?100*a.minutes/sum:0})),sum};}
function makeBars(target){const {vals,sum}=getFocus();const el=document.getElementById(target);el.replaceChildren();vals.forEach(a=>{const wrapper=document.createElement('div');wrapper.className='focus-row';const line=document.createElement('div');line.className='focus-line';const label=document.createElement('span');label.textContent=a.name;const value=document.createElement('span');value.textContent=`${a.minutes} min · ${Math.round(a.pct)}%`;line.append(label,value);const track=document.createElement('div');track.className='bar-track';const fill=document.createElement('div');fill.className='bar-fill';fill.style.width=a.pct+'%';fill.style.background=a.color;track.append(fill);wrapper.append(line,track);el.append(wrapper);});return sum;}
function renderMiniFocus(){const root=document.getElementById('miniFocusBars');if(!root)return;const {vals,sum}=getFocus();root.replaceChildren();for(const a of vals){const row=document.createElement('div');row.className='mini-focus-row';const name=document.createElement('span');name.textContent=a.name;const track=document.createElement('div');track.className='mini-track';const fill=document.createElement('div');fill.className='mini-fill';fill.style.width=a.pct+'%';fill.style.background=a.color;track.append(fill);const value=document.createElement('span');value.textContent=`${Math.round(a.pct)}%`;row.append(name,track,value);root.append(row);}document.getElementById('miniFocusSummary').textContent=`${sum} min recorded · completed activities + manual entries`;}
function renderFocus(){const sum=makeBars('focusBars');renderMiniFocus();document.getElementById('focusSummary').textContent=`${sum} estimated TLC minutes recorded${sum?'':' — enter minutes to see your breakdown'}.`;}
function report(){const get=id=>document.getElementById(id).value.trim()||'Not entered';const {vals,sum}=getFocus();const focus=vals.map(a=>`${a.name}: ${a.minutes} min (${Math.round(a.pct)}%)`).join('\n');return `uSC / ITA SESSION REPORT\nSession duration: ${formatTime(totalSeconds())}\nEstimated TLC activity time: ${sum} minutes\n${focus}\nSession goal: ${get('sessionGoal')}\nTopic: ${get('topic')}\n\nTEACHING\n${get('teachingNotes')}\n\nLANGUAGE\n${get('languageNotes')}\n\nCULTURE\n${get('cultureNotes')}\n\nCONVERSATION & CONNECTION\n${get('conversationNotes')}\nConversation time: ${Math.round(activityHistory.filter(x=>x.area==='Conversation').reduce((n,x)=>n+x.seconds,0)/60)} min\n\nNEXT STEPS\n${get('nextSteps')}\n\nACTIVITY TIME LOG\n${activityHistory.map(a=>`- ${a.area}: ${a.title} (${Math.round(a.seconds/60)} min)`).join('\n')||'No completed timed activities'}\n\nRESOURCES USED\n${getResourceReport()}\n\nNot submitted to USC.`;}
function renderReport(){const sum=makeBars('reportBars');document.getElementById('reportFocusSummary').textContent=`${sum} estimated TLC minutes recorded. This is a descriptive breakdown, not a performance rating.`;document.getElementById('reportText').textContent=report();renderReportResourceLog();renderActivityHistory();}
document.getElementById('copyReport').addEventListener('click',async()=>{try{await navigator.clipboard.writeText(report());document.getElementById('copyStatus').textContent='Copied!';}catch(e){document.getElementById('copyStatus').textContent='Copy unavailable. Select the report text manually.';}});

// Version 8: optional actual activity timing, separate from the session stopwatch.
const activityKey='uscita-hub-activity-time-v8';
let activityHistory=[],activeActivity=null;
try {const stored=JSON.parse(localStorage.getItem(activityKey)||'{}');activityHistory=Array.isArray(stored.history)?stored.history:[];activeActivity=stored.active||null;}catch(e){}
let trackedSeconds={Teaching:0,Language:0,Culture:0};
function recalcTracked(){trackedSeconds={Teaching:0,Language:0,Culture:0};activityHistory.forEach(a=>{if(Object.hasOwn(trackedSeconds,a.area))trackedSeconds[a.area]+=a.seconds;});}
function saveActivity(){try{localStorage.setItem(activityKey,JSON.stringify({history:activityHistory,active:activeActivity}));}catch(e){console.warn('Activity time could not be saved',e);}}
function finishActivity(){if(!activeActivity)return;const a=activeActivity;const seconds=Math.max(0,Math.floor((Date.now()-a.started)/1000));if(seconds>0)activityHistory.push({area:a.area,title:a.title,seconds});activeActivity=null;recalcTracked();saveActivity();renderActivityStatus();renderFocus();if(document.getElementById('report').classList.contains('active'))renderReport();}
function startActivity(area,r){
 if(activeActivity){
  if(activeActivity.area===area&&activeActivity.id===r.id){finishActivity();return;}
  if(!confirm('Finish the current activity and start this one?'))return;
  finishActivity();
 }
 // Starting a TLC activity also logs it for end-of-session reflections.
 if(area==='Teaching' && !teachingLog.includes(r.id)){teachingLog.push(r.id);saveTeachingLog();}
 if(area==='Language' && !languageLog.includes(r.id)){languageLog.push(r.id);saveLanguageLog();}
 if(area==='Culture' && !cultureLog.includes(r.id)){cultureLog.push(r.id);saveCultureLog();}
 if(['Teaching','Language','Culture'].includes(area)){
  if(typeof renderNotesActivityLists==='function')renderNotesActivityLists();
  announceHub(r.title+' added to Session Notes. Activity timing started.');
 }
 activeActivity={area,id:r.id,title:r.title,started:Date.now()};saveActivity();renderActivityStatus();
}
function renderActivityStatus(){const el=document.getElementById('activityStatus');const global=document.getElementById('globalActivityText');const banner=document.getElementById('globalActivityBanner');const finish=document.getElementById('globalFinishActivity');if(!activeActivity){if(el)el.textContent='No activity timer running. Open a TLC activity and select Start timing.';if(global)global.textContent='No TLC activity currently being timed';if(banner)banner.classList.remove('is-active');if(finish)finish.hidden=true;return;}const seconds=Math.max(0,Math.floor((Date.now()-activeActivity.started)/1000));const message=`Timing ${activeActivity.area}: ${activeActivity.title} · ${formatTime(seconds)}`;if(el)el.textContent=message;if(global)global.textContent=message;if(banner)banner.classList.add('is-active');if(finish)finish.hidden=false;}
function activityButton(area,r){const b=document.createElement('button');b.className='secondary';b.textContent='Start timing activity';b.addEventListener('click',()=>{startActivity(area,r);b.textContent=activeActivity&&activeActivity.area===area&&activeActivity.id===r.id?'Finish timing activity':'Start timing activity';});if(activeActivity&&activeActivity.area===area&&activeActivity.id===r.id)b.textContent='Finish timing activity';return b;}
function renderActivityHistory(){const root=document.getElementById('activityHistory');if(!root)return;root.replaceChildren();if(!activityHistory.length){root.textContent='No completed timed activities yet.';return;}activityHistory.forEach((a,i)=>{const row=document.createElement('div');row.className='logged-row';const label=document.createElement('span');label.textContent=`${a.area}: ${a.title} — ${Math.round(a.seconds/60)} min`;const remove=document.createElement('button');remove.className='secondary small';remove.textContent='Remove';remove.addEventListener('click',()=>{activityHistory.splice(i,1);recalcTracked();saveActivity();renderFocus();renderReport();});row.append(label,remove);root.append(row);});}
recalcTracked();
setInterval(()=>{if(activeActivity)renderActivityStatus();},1000);
document.getElementById('finishActivityBtn').addEventListener('click',finishActivity);
renderActivityStatus();
renderFocus();


// Version 3: curated Teaching Toolkit. Session logs are stored locally only.
const teachingResources = [
 {id:'scaffolding',title:'Scaffolding complex concepts',cat:'Strategies',mins:15,tags:['explain','check'],summary:'Break a difficult idea into manageable steps and gradually remove support.',steps:['Ask your ITA to choose a difficult concept from their field.','Have them explain it as they normally would.','Break the explanation into smaller steps, adding a concrete example or visual.','Have the ITA teach it again, reducing prompts as the explanation improves.'],reflect:'Which support helped most, and when could it be removed?',source:'Original practice activity informed by general instructional design principles.'},
 {id:'worked-examples',title:'Worked examples and fading',cat:'Strategies',mins:15,tags:['explain','check'],summary:'Demonstrate a solution, then shift more of the work to students.',steps:['Choose a representative course problem.','Have the ITA model the first example while narrating decisions.','Repeat with some steps left for the student to complete.','Finish with a similar problem the student solves independently.'],reflect:'What decisions did the learner make without help?',source:'Original instructional strategy activity.'},
 {id:'think-pair-share',title:'Think–pair–share',cat:'Strategies',mins:10,tags:['engage'],summary:'Give learners time to think, discuss, and share before a full-class response.',steps:['Have the ITA draft a question that requires reasoning.','Allow 30–60 seconds of individual thinking.','Invite partners to compare explanations.','Ask for multiple responses and summarize the key takeaway.'],reflect:'How would the question change for a large lecture versus a lab?',source:'Original activity based on a common active-learning strategy.'},
 {id:'retrieval',title:'Retrieval practice',cat:'Strategies',mins:10,tags:['check','engage'],summary:'Use low-stakes recall to strengthen learning and reveal gaps.',steps:['Select three concepts from a previous lesson.','Ask the ITA to create questions students answer without notes.','Discuss answers and common misconceptions.','Plan a brief follow-up question for the next class.'],reflect:'What did the questions reveal that a lecture might miss?',source:'Original activity based on a common learning strategy.'},
 {id:'concept-map',title:'Concept mapping',cat:'Tools',mins:15,tags:['explain','plan'],summary:'Show relationships among ideas using a visual organizer.',steps:['Write a central course concept.','Add 4–6 related terms.','Connect them with labeled arrows explaining relationships.','Have the ITA use the map to explain the concept aloud.'],reflect:'Which connection was hardest to explain?',source:'Original teaching-tool activity.'},
 {id:'whiteboard',title:'Whiteboard and diagram explanations',cat:'Tools',mins:10,tags:['explain','check'],summary:'Use sketches, equations, or diagrams to make abstract ideas visible.',steps:['Choose a difficult explanation.','Ask the ITA to sketch it without a prepared slide.','Pause at each step to ask a student-facing question.','Have the partner explain the diagram back.'],reflect:'Did the drawing clarify the reasoning or only repeat the words?',source:'Adapted from Office Hour Protocol, “Using Pencil and Paper.”'},
 {id:'lesson-plan',title:'Mini lesson-planning template',cat:'Tools',mins:20,tags:['plan','engage'],summary:'Plan a short explanation around a goal, example, practice, and check.',steps:['Write one observable learning objective.','Choose a 2-minute hook or prior-knowledge question.','Plan one example and one student practice opportunity.','Finish with an understanding check and a next-step prompt.'],reflect:'Can the learner demonstrate the objective by the end?',source:'Original template; program lesson-plan examples may be used for comparison.'},
 {id:'exit-ticket',title:'Exit tickets and quick checks',cat:'Tools',mins:10,tags:['check'],summary:'Collect a brief response to identify what learners understand.',steps:['Write one question aligned to the lesson objective.','Ask students to answer individually in 1–2 minutes.','Sort sample responses into understood / partial / needs support.','Plan what the ITA would reteach next time.'],reflect:'What action would you take based on each response?',source:'Original formative-assessment activity.'},
 {id:'office-roleplay',title:'Office-hours role-play',cat:'Practice',mins:15,tags:['office','feedback'],summary:'Practice welcoming students, clarifying questions, and guiding problem solving.',steps:['One person plays an ITA; the other plays a student who is stuck.','Begin with a warm greeting and a clarifying question.','Use hints and step-by-step questions rather than supplying the answer.','Switch roles and discuss what helped.'],reflect:'How much of the problem did the student solve?',source:'Adapted from Office Hour Protocol and Office Hours Evaluation Form.'},
 {id:'difficult-request',title:'Responding to difficult requests',cat:'Practice',mins:15,tags:['office','feedback'],summary:'Practice empathy, boundaries, and constructive next steps.',steps:['Role-play a student asking for a grade change or special exception.','Acknowledge the concern without promising an outcome.','Explain the applicable course policy and appropriate referral.','Offer a constructive next step, then switch roles.'],reflect:'Was the response respectful and appropriately bounded?',source:'Adapted from Office Hour Protocol, “Saying No Politely” role-plays.'},
 {id:'teachback',title:'Teach-back challenge',cat:'Practice',mins:10,tags:['explain','check'],summary:'Have a partner explain an idea back in their own words.',steps:['Have the ITA teach a concept in two minutes.','Ask the learner to explain it back or work a new example.','Identify any missing step or misconception.','Invite the ITA to revise the explanation and retry.'],reflect:'What did the learner demonstrate rather than merely say?',source:'Adapted from Office Hour Protocol, “Checking Understanding.”'},
 {id:'feedback-phrases',title:'Constructive feedback language',cat:'Feedback',mins:10,tags:['feedback'],summary:'Practice specific, encouraging feedback on partial or incorrect answers.',steps:['Present a sample answer with one strong step and one error.','Ask the ITA to name what the student did well.','Give a specific hint without completing the work.','Invite the student to revise and explain their thinking.'],reflect:'Did the feedback identify a next action?',source:'Adapted from Office Hour Protocol, “Giving Feedback.”'},
 {id:'observation',title:'Office-hours observation checklist',cat:'Feedback',mins:15,tags:['feedback','office','check'],summary:'Observe preparation, questioning, student participation, and feedback.',steps:['Observe a short mock office-hours exchange.','Look for greeting, clarification, step-by-step questioning, and visual explanations.','Record one specific strength and one area for improvement.','Set a concrete goal for the next practice.'],reflect:'What observable behavior supports your feedback?',source:'Adapted from Office Hours Evaluation Form.'},
 {id:'reflection',title:'Teaching reflection and next steps',cat:'Feedback',mins:10,tags:['feedback','plan'],summary:'Turn practice feedback into a small, actionable improvement goal.',steps:['Ask what the ITA intended students to learn.','Identify one moment that went well and why.','Select one change to try next time.','Write a specific action and a way to check whether it helped.'],reflect:'Is the next step specific enough to practice?',source:'Original reflection activity aligned with the program’s TLC reporting.'}
];
const teachingLogKey='uscita-hub-teaching-log-v3';
let teachingLog=[];try{const value=JSON.parse(localStorage.getItem(teachingLogKey)||'[]');if(Array.isArray(value))teachingLog=value.filter(x=>teachingResources.some(r=>r.id===x));}catch(e){}
function saveTeachingLog(){try{localStorage.setItem(teachingLogKey,JSON.stringify(teachingLog));}catch(e){console.warn('Could not save resource log',e);}}
function getResourceReport(){const teaching=teachingLog.map(id=>{const r=teachingResources.find(x=>x.id===id);return `- Teaching: ${r.title} (${r.cat}; suggested ${r.mins} min)`;});const language=languageLog.map(id=>{const r=languageResources.find(x=>x.id===id);return `- Language: ${r.title} (${r.cat}; suggested ${r.mins} min)`;});const culture=cultureLog.map(id=>{const r=cultureResources.find(x=>x.id===id);return `- Culture: ${r.title} (${r.cat}; suggested ${r.mins} min)`;});return [...teaching,...language,...culture].join('\n')||'No resources logged';}
function renderReportResourceLog(){const root=document.getElementById('reportResourceLog');root.replaceChildren();if(!teachingLog.length&&!languageLog.length&&!cultureLog.length){root.textContent='No resources added yet.';return;}teachingLog.forEach(id=>{const r=teachingResources.find(x=>x.id===id);const row=document.createElement('div');row.className='logged-row';const label=document.createElement('span');label.textContent=r.title;const btn=document.createElement('button');btn.className='secondary small';btn.textContent='Remove';btn.addEventListener('click',()=>{toggleTeachingLog(id);renderReport();});row.append(label,btn);root.append(row);});languageLog.forEach(id=>{const r=languageResources.find(x=>x.id===id);const row=document.createElement('div');row.className='logged-row';const label=document.createElement('span');label.textContent='Language: '+r.title;const btn=document.createElement('button');btn.className='secondary small';btn.textContent='Remove';btn.addEventListener('click',()=>{toggleLanguageLog(id);renderReport();});row.append(label,btn);root.append(row);});cultureLog.forEach(id=>{const r=cultureResources.find(x=>x.id===id);if(!r)return;const row=document.createElement('div');row.className='logged-row';const label=document.createElement('span');label.textContent='Culture: '+r.title;const btn=document.createElement('button');btn.className='secondary small';btn.textContent='Remove';btn.addEventListener('click',()=>{toggleCultureLog(id);renderReport();});row.append(label,btn);root.append(row);});}
function toggleTeachingLog(id){teachingLog=teachingLog.includes(id)?teachingLog.filter(x=>x!==id):[...teachingLog,id];saveTeachingLog();renderTeaching();}
function renderTeaching(){const q=document.getElementById('teachingSearch').value.toLowerCase().trim(),cat=document.getElementById('teachingFilter').value;const root=document.getElementById('teachingResources');root.replaceChildren();const matches=teachingResources.filter(r=>(cat==='all'||r.cat===cat)&&`${r.title} ${r.summary} ${r.cat} ${r.tags.join(' ')}`.toLowerCase().includes(q));document.getElementById('resourceCount').textContent=`${matches.length} of ${teachingResources.length} resources`;if(!matches.length){root.textContent='No resources match. Try a different search.';}matches.forEach(r=>{const card=document.createElement('article');card.className='resource-card';const badge=document.createElement('span');badge.className='resource-tag';badge.textContent=r.cat;const heading=document.createElement('h3');heading.textContent=r.title;const summary=document.createElement('p');summary.textContent=r.summary;const time=document.createElement('small');time.textContent=`Suggested activity: ${r.mins} min`;const actions=document.createElement('div');actions.className='resource-actions';const open=document.createElement('button');open.className='secondary';open.textContent='View activity';open.addEventListener('click',()=>openTeachingResource(r.id));actions.append(open);card.append(badge,heading,summary,time,actions);root.append(card);});renderFinder();}
function renderFinder(){const value=document.getElementById('challenge').value,root=document.getElementById('finderResults');root.replaceChildren();if(!value){root.textContent='Select a challenge above to see recommended resources.';return;}teachingResources.filter(r=>r.tags.includes(value)).slice(0,4).forEach(r=>{const btn=document.createElement('button');btn.className='finder-chip';btn.textContent=r.title+' →';btn.addEventListener('click',()=>openTeachingResource(r.id));root.append(btn);});}
function openTeachingResource(id){const r=teachingResources.find(x=>x.id===id),el=document.getElementById('resourceDetail');el.replaceChildren();const tag=document.createElement('span');tag.className='resource-tag';tag.textContent=`${r.cat} · ${r.mins} min suggested`;const title=document.createElement('h3');title.textContent=r.title;const summary=document.createElement('p');summary.textContent=r.summary;const h=document.createElement('h4');h.textContent='Try this with your ITA';const ol=document.createElement('ol');r.steps.forEach(step=>{const li=document.createElement('li');li.textContent=step;ol.append(li);});const reflection=document.createElement('p');reflection.innerHTML='<strong>Reflection prompt: </strong>';reflection.append(document.createTextNode(r.reflect));const source=document.createElement('small');source.className='muted';source.textContent='Source: '+r.source;const actions=document.createElement('div');actions.className='resource-actions';const close=document.createElement('button');close.className='secondary';close.textContent='Close activity';close.addEventListener('click',()=>{el.hidden=true;});actions.append(activityButton('Teaching',r),close);el.append(tag,title,summary,h,ol,reflection,source,actions);const reference=teachingReferenceLinks[id];if(reference){const a=document.createElement('a');a.href=reference[0];a.target='_blank';a.rel='noopener noreferrer';a.textContent='Related teaching resource: '+reference[1]+' ↗';el.insertBefore(a,actions);}el.hidden=false;el.scrollIntoView({behavior:'smooth',block:'nearest'});}
document.getElementById('teachingSearch').addEventListener('input',renderTeaching);
document.getElementById('teachingFilter').addEventListener('change',renderTeaching);
document.getElementById('challenge').addEventListener('change',renderFinder);

// Version 4: Language Toolkit. Suggested durations do not add to TLC focus minutes.
const languageResources = [{"id": "articles", "title": "Articles in academic English", "cat": "Grammar", "mins": 15, "tags": ["articles", "grammar"], "summary": "Practice a, an, the, and zero article in teaching explanations.", "steps": ["Review the difference between introducing a noun and referring to something already known.", "Choose five sentences from an ITA’s lecture and discuss article choices.", "Complete a short online article exercise together.", "Have the ITA re-explain the same concept aloud using the revised sentences."], "reflect": "Which article choices were hardest to explain?", "url": "https://learnenglish.britishcouncil.org/free-resources/grammar/english-grammar-reference/definite-article", "link": "British Council: Definite article"}, {"id": "subject-verb", "title": "Subject–verb agreement", "cat": "Grammar", "mins": 10, "tags": ["grammar"], "summary": "Check agreement in explanations and student-facing instructions.", "steps": ["Write five sentences about a familiar academic topic.", "Identify the subject and main verb in each.", "Complete a short agreement exercise together.", "Ask the ITA to say the revised sentences naturally."], "reflect": "Did spoken and written errors follow the same pattern?", "url": "https://owl.purdue.edu/owl_exercises/sentence_structure/subject_verb_agreement/subject_verb_agreement_exercise.html", "link": "Purdue OWL: Subject–verb agreement"}, {"id": "verb-tense", "title": "Verb tense for explaining processes", "cat": "Grammar", "mins": 15, "tags": ["grammar", "explain"], "summary": "Use tense consistently when describing methods, results, and general facts.", "steps": ["Choose a laboratory process or research example.", "Separate general truths, completed actions, and future steps.", "Have the ITA explain each using appropriate tense.", "Practice a brief follow-up question about the process."], "reflect": "Which tense changes altered the meaning?", "url": "https://learnenglish.britishcouncil.org/free-resources/grammar", "link": "British Council: Grammar"}, {"id": "sentence-clarity", "title": "Clear and concise sentences", "cat": "Grammar", "mins": 15, "tags": ["grammar", "explain"], "summary": "Revise long or awkward sentences without losing technical accuracy.", "steps": ["Select three sentences from a lecture draft.", "Identify the main point in each sentence.", "Break up unnecessary clauses and replace vague references.", "Practice the revised explanation aloud."], "reflect": "Did simplification preserve the scientific meaning?", "url": "https://writingcenter.unc.edu/tips-and-tools/", "link": "UNC Writing Center: Tips & Tools"}, {"id": "th-sounds", "title": "Practice English th sounds", "cat": "Pronunciation", "mins": 10, "tags": ["pronunciation"], "summary": "Contrast /θ/ and /ð/ in common classroom phrases.", "steps": ["Listen to examples of voiced and voiceless th.", "Practice short pairs such as think/this in isolation.", "Use target sounds in a short classroom explanation.", "Record and replay a short phrase if your partner is comfortable."], "reflect": "Which word contexts were most challenging?", "url": "https://soundsofspeech.uiowa.edu/", "link": "University of Iowa: Sounds of Speech"}, {"id": "word-stress", "title": "Word stress in technical vocabulary", "cat": "Pronunciation", "mins": 15, "tags": ["pronunciation", "explain"], "summary": "Identify prominent syllables in discipline-specific terms.", "steps": ["Ask the ITA to select five important technical terms.", "Mark the stressed syllable and listen to reliable pronunciation examples.", "Practice each word in a full explanatory sentence.", "Have the ITA give a one-minute mini-lesson using the terms."], "reflect": "Did stress placement help the listener identify the term?", "url": "https://dictionary.cambridge.org/", "link": "Cambridge Dictionary: Pronunciation audio"}, {"id": "intonation", "title": "Intonation for questions and emphasis", "cat": "Pronunciation", "mins": 15, "tags": ["pronunciation", "interaction"], "summary": "Practice phrasing, emphasis, and question intonation in office hours.", "steps": ["Write two clarification questions and two feedback statements.", "Mark the key word in each sentence.", "Practice speaking with different emphasis and discuss the meaning.", "Role-play a short office-hours exchange."], "reflect": "Which intonation made the intent clearest?", "url": "https://learnenglish.britishcouncil.org/free-resources/speaking", "link": "British Council: Speaking"}, {"id": "speech-rhythm", "title": "Pausing and speech rhythm", "cat": "Pronunciation", "mins": 10, "tags": ["pronunciation", "explain"], "summary": "Use pauses to help listeners follow complex information.", "steps": ["Choose a dense paragraph from a teaching script.", "Mark natural pauses after complete ideas.", "Read the passage once without planned pauses and once with them.", "Ask the listener to summarize the main points."], "reflect": "Where did a pause help understanding?", "url": "https://learnenglish.britishcouncil.org/free-resources/speaking", "link": "British Council: Speaking"}, {"id": "define-terms", "title": "Explain academic vocabulary", "cat": "Academic Communication", "mins": 15, "tags": ["explain", "interaction"], "summary": "Define specialized terms using examples and plain language.", "steps": ["Select a technical term from the ITA’s discipline.", "Explain it in one sentence without using the term itself.", "Add a concrete example and a non-example.", "Ask a partner to restate the definition."], "reflect": "Which example was most useful?", "url": "https://writingcenter.unc.edu/tips-and-tools/", "link": "UNC Writing Center"}, {"id": "clarification", "title": "Clarifying student questions", "cat": "Academic Communication", "mins": 10, "tags": ["interaction"], "summary": "Practice paraphrasing and checking what a student means.", "steps": ["Role-play a student asking a vague question.", "Ask the ITA to paraphrase the question before responding.", "Use a clarifying follow-up rather than assuming the problem.", "Switch roles and reflect on clarity."], "reflect": "Did the paraphrase reveal the real question?", "url": null, "link": null}, {"id": "feedback-language", "title": "Encouraging and specific feedback", "cat": "Academic Communication", "mins": 15, "tags": ["interaction"], "summary": "Give supportive feedback that helps students revise their work.", "steps": ["Present a partially correct answer.", "Identify a specific correct step.", "Give a guiding question instead of the full answer.", "Invite the student to try again and explain the change."], "reflect": "Was the feedback actionable?", "url": null, "link": null}, {"id": "office-phrases", "title": "Polite office-hours communication", "cat": "Academic Communication", "mins": 15, "tags": ["interaction", "conversation"], "summary": "Practice boundaries, polite refusals, and constructive next steps.", "steps": ["Role-play a request for an exception to a course rule.", "Acknowledge the concern and explain the relevant policy.", "Offer an appropriate next step or referral.", "Switch roles and compare wording."], "reflect": "Was the response clear without sounding dismissive?", "url": null, "link": null}, {"id": "small-talk", "title": "Small talk and transitions", "cat": "Conversation", "mins": 10, "tags": ["conversation"], "summary": "Practice starting and transitioning conversations in academic settings.", "steps": ["Choose a realistic setting such as before class or office hours.", "Practice a greeting and two open-ended follow-up questions.", "Transition naturally from small talk to the academic task.", "Discuss which phrases felt comfortable and appropriate."], "reflect": "How did the transition affect the conversation?", "url": "https://learnenglish.britishcouncil.org/free-resources/speaking", "link": "British Council: Speaking"}, {"id": "idioms", "title": "Everyday expressions and idioms", "cat": "Conversation", "mins": 15, "tags": ["conversation"], "summary": "Explore common expressions without assuming everyone uses them.", "steps": ["Choose three expressions from a reliable reference.", "Discuss literal versus intended meaning and appropriate contexts.", "Role-play a short conversation using one expression.", "Ask the ITA to paraphrase the expression in plain English."], "reflect": "Which expression might be confusing in an academic setting?", "url": "https://dictionary.cambridge.org/", "link": "Cambridge Dictionary"}, {"id": "listening", "title": "Active listening and paraphrasing", "cat": "Conversation", "mins": 10, "tags": ["conversation", "interaction"], "summary": "Practice summarizing another speaker’s question before responding.", "steps": ["One partner explains a challenging situation for one minute.", "The listener summarizes the key point without evaluating it.", "Ask a neutral clarification question.", "Switch roles and discuss what was accurately understood."], "reflect": "What did paraphrasing reveal?", "url": null, "link": null}];
const languageLogKey='uscita-hub-language-log-v4';
let languageLog=[];try{const value=JSON.parse(localStorage.getItem(languageLogKey)||'[]');if(Array.isArray(value))languageLog=value.filter(x=>languageResources.some(r=>r.id===x));}catch(e){}
function saveLanguageLog(){try{localStorage.setItem(languageLogKey,JSON.stringify(languageLog));}catch(e){console.warn('Could not save language log',e);}}
function toggleLanguageLog(id){languageLog=languageLog.includes(id)?languageLog.filter(x=>x!==id):[...languageLog,id];saveLanguageLog();renderLanguage();}
function renderLanguage(){const q=document.getElementById('languageSearch').value.toLowerCase().trim(),cat=document.getElementById('languageFilter').value,root=document.getElementById('languageResources');root.replaceChildren();const matches=languageResources.filter(r=>(cat==='all'||r.cat===cat)&&`${r.title} ${r.summary} ${r.cat} ${r.tags.join(' ')}`.toLowerCase().includes(q));document.getElementById('languageCount').textContent=`${matches.length} of ${languageResources.length} resources`;if(!matches.length)root.textContent='No resources match. Try a different search.';matches.forEach(r=>{const card=document.createElement('article');card.className='resource-card';const badge=document.createElement('span');badge.className='resource-tag';badge.textContent=r.cat;const heading=document.createElement('h3');heading.textContent=r.title;const summary=document.createElement('p');summary.textContent=r.summary;const time=document.createElement('small');time.textContent=`Suggested activity: ${r.mins} min`;const actions=document.createElement('div');actions.className='resource-actions';const open=document.createElement('button');open.className='secondary';open.textContent='View activity';open.addEventListener('click',()=>openLanguageResource(r.id));actions.append(open);card.append(badge,heading,summary,time,actions);root.append(card);});renderLanguageFinder();}
function renderLanguageFinder(){const value=document.getElementById('languageChallenge').value,root=document.getElementById('languageFinderResults');root.replaceChildren();if(!value){root.textContent='Select a challenge above to see recommended resources.';return;}languageResources.filter(r=>r.tags.includes(value)).slice(0,4).forEach(r=>{const btn=document.createElement('button');btn.className='finder-chip';btn.textContent=r.title+' →';btn.addEventListener('click',()=>openLanguageResource(r.id));root.append(btn);});}
function openLanguageResource(id){const r=languageResources.find(x=>x.id===id),el=document.getElementById('languageDetail');el.replaceChildren();const tag=document.createElement('span');tag.className='resource-tag';tag.textContent=`${r.cat} · ${r.mins} min suggested`;const title=document.createElement('h3');title.textContent=r.title;const summary=document.createElement('p');summary.textContent=r.summary;const h=document.createElement('h4');h.textContent='Try this with your ITA';const ol=document.createElement('ol');r.steps.forEach(step=>{const li=document.createElement('li');li.textContent=step;ol.append(li);});const reflection=document.createElement('p');const strong=document.createElement('strong');strong.textContent='Reflection prompt: ';reflection.append(strong,document.createTextNode(r.reflect));el.append(tag,title,summary,h,ol,reflection);if(r.url){const link=document.createElement('a');link.href=r.url;link.target='_blank';link.rel='noopener noreferrer';link.textContent='External practice: '+r.link+' ↗';el.append(link);}else{const source=document.createElement('small');source.className='muted';source.textContent='Adapted from the program’s office-hours and language practice materials.';el.append(source);}const actions=document.createElement('div');actions.className='resource-actions';const close=document.createElement('button');close.className='secondary';close.textContent='Close activity';close.addEventListener('click',()=>{el.hidden=true;});actions.append(activityButton('Language',r),close);el.append(actions);el.hidden=false;el.scrollIntoView({behavior:'smooth',block:'nearest'});}
document.getElementById('languageSearch').addEventListener('input',renderLanguage);
document.getElementById('languageFilter').addEventListener('change',renderLanguage);
document.getElementById('languageChallenge').addEventListener('change',renderLanguageFinder);


// Version 5: Culture Toolkit. Resource selections are logged, not timed.
const cultureResources = [{"id": "academic-office", "title": "Office hours: expectations and questions", "cat": "Academic Culture", "mins": 15, "tags": ["academic", "compare"], "summary": "Discuss how students ask for help and how instructors structure office hours.", "steps": ["Compare how students seek help in two university settings.", "Role-play a student asking for clarification during office hours.", "Practice an open-ended question and a supportive follow-up.", "Identify which expectations should be checked with the actual course instructor."], "reflect": "What expectations are shared, and which vary by course?", "url": "https://www.cmu.edu/teaching/", "link": "CMU Eberly Center: Teaching resources"}, {"id": "participation", "title": "Class participation across contexts", "cat": "Academic Culture", "mins": 15, "tags": ["academic", "compare"], "summary": "Explore different ways students can contribute in university classrooms.", "steps": ["Discuss how participation is encouraged in different classes.", "Have the ITA design two participation prompts, one spoken and one written.", "Role-play a response to a quiet classroom.", "Reflect on inclusive ways to invite participation."], "reflect": "How can participation be encouraged without putting someone on the spot?", "url": null, "link": null}, {"id": "feedback-culture", "title": "Feedback and disagreement in class", "cat": "Academic Culture", "mins": 15, "tags": ["academic", "conversation", "compare"], "summary": "Practice respectful ways to ask questions, disagree, and respond to feedback.", "steps": ["Compare how feedback is typically delivered in different settings.", "Role-play a student respectfully challenging an explanation.", "Practice paraphrasing and responding without defensiveness.", "Identify how course policies shape the response."], "reflect": "How did wording and tone affect the exchange?", "url": null, "link": null}, {"id": "academic-integrity", "title": "Academic integrity conversations", "cat": "Academic Culture", "mins": 15, "tags": ["academic"], "summary": "Explore how to discuss citations, collaboration, and assignment expectations.", "steps": ["Choose a fictional group-work scenario.", "Ask which forms of collaboration might be permitted.", "Look up the specific course or university policy rather than assuming.", "Role-play explaining where to find clarification."], "reflect": "What questions should an ITA refer to the instructor or official policy?", "url": "https://policy.usc.edu/", "link": "USC Policy"}, {"id": "usc-traditions", "title": "USC traditions and campus identity", "cat": "USC Campus", "mins": 15, "tags": ["campus", "conversation"], "summary": "Use campus traditions as prompts for natural English conversation.", "steps": ["Ask what campus traditions the ITA has encountered.", "Explore an official USC page together.", "Have the ITA summarize one tradition for a new student.", "Compare university traditions from different places."], "reflect": "What makes a tradition welcoming or confusing to a newcomer?", "url": "https://www.usc.edu/life-at-usc/", "link": "USC: Life at USC"}, {"id": "usc-campus-tour", "title": "Explain a USC campus destination", "cat": "USC Campus", "mins": 15, "tags": ["campus", "conversation"], "summary": "Practice giving directions and describing places on campus.", "steps": ["Choose a campus destination such as a library or student center.", "Use an official campus map to plan a route.", "Have the ITA give directions in English.", "Switch roles and ask clarification questions."], "reflect": "Which directional phrases were most helpful?", "url": "https://maps.usc.edu/", "link": "USC Campus Maps"}, {"id": "usc-events", "title": "Find a campus event together", "cat": "USC Campus", "mins": 20, "tags": ["campus", "conversation"], "summary": "Practice reading event listings and discussing interests.", "steps": ["Browse a current official USC events listing.", "Choose one event that interests the ITA.", "Explain the event in two or three sentences.", "Practice asking about time, location, registration, and accessibility."], "reflect": "What information would a newcomer need before attending?", "url": "https://calendar.usc.edu/", "link": "USC Events Calendar"}, {"id": "usc-resources", "title": "Campus resources scavenger hunt", "cat": "USC Campus", "mins": 15, "tags": ["campus", "academic"], "summary": "Explore how to locate reliable university support information.", "steps": ["Choose a fictional student need, such as writing or academic support.", "Search official USC resources together.", "Identify the service, eligibility, and how to contact it.", "Practice explaining the referral in plain English."], "reflect": "How can an ITA avoid giving outdated or uncertain guidance?", "url": "https://www.usc.edu/life-at-usc/", "link": "USC: Life at USC"}, {"id": "la-neighborhoods", "title": "LA neighborhoods and communities", "cat": "Los Angeles", "mins": 20, "tags": ["la", "compare"], "summary": "Explore Los Angeles as a diverse region rather than one uniform culture.", "steps": ["Choose two LA neighborhoods that interest the ITA.", "Read short descriptions from a visitor or community source.", "Discuss food, arts, history, and transportation.", "Have the ITA compare the neighborhoods without stereotyping residents."], "reflect": "What surprised you about the variety within one city?", "url": "https://www.discoverlosangeles.com/", "link": "Discover Los Angeles"}, {"id": "la-metro", "title": "Planning a trip on LA Metro", "cat": "Los Angeles", "mins": 20, "tags": ["la", "transport"], "summary": "Practice real-world travel language using public transit planning.", "steps": ["Choose a hypothetical starting point and destination.", "Use Metro’s official trip planning information.", "Discuss transfers, fares, time, and accessibility.", "Have the ITA explain the route aloud, including how to confirm updates."], "reflect": "Which travel terms required clarification?", "url": "https://www.metro.net/", "link": "LA Metro"}, {"id": "la-museums", "title": "Museums, arts, and conversation", "cat": "Los Angeles", "mins": 15, "tags": ["la", "conversation"], "summary": "Use local cultural institutions to spark descriptive language and discussion.", "steps": ["Choose an LA museum or arts venue.", "Read its current visitor information.", "Have the ITA describe an exhibit or event they would enjoy.", "Compare museum or arts experiences in different cities."], "reflect": "What vocabulary helps describe an unfamiliar cultural experience?", "url": "https://www.discoverlosangeles.com/", "link": "Discover Los Angeles"}, {"id": "la-food", "title": "Food cultures of Los Angeles", "cat": "Los Angeles", "mins": 15, "tags": ["la", "conversation", "compare"], "summary": "Practice ordering, asking about ingredients, and discussing food traditions.", "steps": ["Choose a fictional restaurant menu from LA.", "Practice asking about ingredients, preferences, and dietary needs.", "Discuss how food traditions can vary within communities.", "Role-play ordering and asking a follow-up question."], "reflect": "How can we stay curious without making assumptions about food or identity?", "url": null, "link": null}, {"id": "small-talk", "title": "Small talk before class", "cat": "Everyday Culture", "mins": 10, "tags": ["conversation", "compare"], "summary": "Explore natural conversation openers and transitions in academic settings.", "steps": ["Role-play a short conversation before class.", "Try open-ended questions about neutral shared experiences.", "Practice moving from small talk to course content.", "Discuss when a question might feel too personal."], "reflect": "What makes a conversation feel comfortable rather than forced?", "url": null, "link": null}, {"id": "idioms-context", "title": "Idioms and expressions in context", "cat": "Everyday Culture", "mins": 15, "tags": ["conversation"], "summary": "Discuss the meaning and appropriateness of common expressions.", "steps": ["Choose two expressions encountered in real conversations or media.", "Identify literal and intended meanings.", "Discuss who might use them and in what setting.", "Role-play a situation using one expression and paraphrase it."], "reflect": "When might plain language be clearer than an idiom?", "url": "https://dictionary.cambridge.org/", "link": "Cambridge Dictionary"}, {"id": "holidays", "title": "Holidays and community traditions", "cat": "Everyday Culture", "mins": 15, "tags": ["conversation", "compare"], "summary": "Compare how holidays are observed across communities and households.", "steps": ["Choose a U.S. holiday and find an accessible overview.", "Discuss how celebrations may differ by family or region.", "Have the ITA explain a celebration they know well.", "Practice asking respectful, open-ended questions."], "reflect": "How do we avoid treating one celebration as universal?", "url": null, "link": null}, {"id": "misunderstandings", "title": "Cross-cultural misunderstanding role-play", "cat": "Everyday Culture", "mins": 20, "tags": ["compare", "academic", "conversation"], "summary": "Practice curiosity and clarification when expectations differ.", "steps": ["Choose a fictional misunderstanding about participation, punctuality, or directness.", "Role-play both perspectives without assigning blame.", "Ask clarification questions about expectations.", "Agree on a practical next step and reflect."], "reflect": "Which question helped reveal the underlying expectation?", "url": null, "link": null}];
const cultureLogKey='uscita-hub-culture-log-v5';
let cultureLog=[];
try{const value=JSON.parse(localStorage.getItem(cultureLogKey)||'[]');if(Array.isArray(value))cultureLog=value.filter(x=>cultureResources.some(r=>r.id===x));}catch(e){}
function saveCultureLog(){try{localStorage.setItem(cultureLogKey,JSON.stringify(cultureLog));}catch(e){console.warn('Could not save culture log',e);}}
function toggleCultureLog(id){cultureLog=cultureLog.includes(id)?cultureLog.filter(x=>x!==id):[...cultureLog,id];saveCultureLog();renderCulture();}
function renderCulture(){const q=document.getElementById('cultureSearch').value.toLowerCase().trim(),cat=document.getElementById('cultureFilter').value,root=document.getElementById('cultureResources');root.replaceChildren();const matches=cultureResources.filter(r=>(cat==='all'||r.cat===cat)&&`${r.title} ${r.summary} ${r.cat} ${r.tags.join(' ')}`.toLowerCase().includes(q));document.getElementById('cultureCount').textContent=`${matches.length} of ${cultureResources.length} resources`;if(!matches.length)root.textContent='No resources match. Try a different search.';matches.forEach(r=>{const card=document.createElement('article');card.className='resource-card';const badge=document.createElement('span');badge.className='resource-tag';badge.textContent=r.cat;const heading=document.createElement('h3');heading.textContent=r.title;const summary=document.createElement('p');summary.textContent=r.summary;const time=document.createElement('small');time.textContent=`Suggested activity: ${r.mins} min`;const actions=document.createElement('div');actions.className='resource-actions';const open=document.createElement('button');open.className='secondary';open.textContent='View activity';open.addEventListener('click',()=>openCultureResource(r.id));actions.append(open);card.append(badge,heading,summary,time,actions);root.append(card);});renderCultureFinder();}
function renderCultureFinder(){const value=document.getElementById('cultureChallenge').value,root=document.getElementById('cultureFinderResults');root.replaceChildren();if(!value){root.textContent='Select a challenge above to see recommended resources.';return;}cultureResources.filter(r=>r.tags.includes(value)).slice(0,4).forEach(r=>{const btn=document.createElement('button');btn.className='finder-chip';btn.textContent=r.title+' →';btn.addEventListener('click',()=>openCultureResource(r.id));root.append(btn);});}
function openCultureResource(id){const r=cultureResources.find(x=>x.id===id),el=document.getElementById('cultureDetail');el.replaceChildren();const tag=document.createElement('span');tag.className='resource-tag';tag.textContent=`${r.cat} · ${r.mins} min suggested`;const title=document.createElement('h3');title.textContent=r.title;const summary=document.createElement('p');summary.textContent=r.summary;const h=document.createElement('h4');h.textContent='Try this with your ITA';const ol=document.createElement('ol');r.steps.forEach(step=>{const li=document.createElement('li');li.textContent=step;ol.append(li);});const reflection=document.createElement('p');const strong=document.createElement('strong');strong.textContent='Reflection prompt: ';reflection.append(strong,document.createTextNode(r.reflect));el.append(tag,title,summary,h,ol,reflection);if(r.url){const link=document.createElement('a');link.href=r.url;link.target='_blank';link.rel='noopener noreferrer';link.textContent='Explore resource: '+r.link+' ↗';el.append(link);}else{const source=document.createElement('small');source.className='muted';source.textContent='Original guided discussion activity for the uSC/ITA program.';el.append(source);}const actions=document.createElement('div');actions.className='resource-actions';const close=document.createElement('button');close.className='secondary';close.textContent='Close activity';close.addEventListener('click',()=>{el.hidden=true;});actions.append(activityButton('Culture',r),close);el.append(actions);el.hidden=false;el.scrollIntoView({behavior:'smooth',block:'nearest'});}
document.getElementById('cultureSearch').addEventListener('input',renderCulture);
document.getElementById('cultureFilter').addEventListener('change',renderCulture);
document.getElementById('cultureChallenge').addEventListener('change',renderCultureFinder);
// Initialize only after ALL resource datasets and logs exist.
renderTeaching();
renderLanguage();
renderCulture();

// Version 6: guided TLC assistant (no API, no network requests).
const demoIntents = [
 {terms:['article','articles','a an the','grammar'],area:'Language',ids:['articles','subject-verb'],reply:'For article practice, start with five sentences from an ITA lecture. Compare when a noun is introduced versus already known, then rehearse the corrected explanation aloud.'},
 {terms:['pronunciation','word stress','intonation','accent','rhythm'],area:'Language',ids:['word-stress','intonation'],reply:'Choose five discipline-specific terms, listen to reliable audio, mark stressed syllables, and use the words in a short mini-lesson. Focus on intelligibility, not eliminating an accent.'},
 {terms:['office hour','office hours','difficult student','student question','grade change'],area:'Teaching',ids:['office-roleplay','difficult-request'],reply:'Try a brief office-hours role-play. Have the ITA greet the student, clarify the concern, guide the student with questions, and offer a respectful next step.'},
 {terms:['understand','understanding','check learning','assessment','confused'],area:'Teaching',ids:['teachback','exit-ticket'],reply:'Instead of asking only “Do you understand?”, ask the learner to work through a fresh example or explain the idea in their own words. Use the response to decide what to reteach.'},
 {terms:['complex','explain','chemistry','math','physics','biology','concept','academic'],area:'Teaching',ids:['scaffolding','worked-examples'],reply:'For a difficult academic concept, first identify the learner’s prior knowledge. Model one worked example, break the explanation into steps, and then ask the learner to try a similar problem. This is a general teaching approach, not a subject-specific solution.'},
 {terms:['usc','los angeles','metro','la culture','campus','tradition','neighborhood'],area:'Culture',ids:[],reply:'Try a USC or Los Angeles exploration activity: plan a campus tour, compare classroom experiences, or practice planning a trip using public transportation. Ask what your partner is curious about rather than assuming their interests.'},
 {terms:['culture','small talk','cross cultural','american'],area:'Culture',ids:[],reply:'Use a comparison activity: discuss how a classroom or social situation might vary across communities, and invite your ITA to share their own experience. Avoid treating any culture as having one fixed set of rules.'},
 {terms:['feedback','participation','engage','teaching strategy'],area:'Teaching',ids:['feedback-phrases','think-pair-share'],reply:'Try a low-stakes participation strategy and give feedback that identifies a specific strength plus a next step. Invite the ITA to rehearse the wording aloud.'}
];
// Conversation requests are handled separately from TLC resource matching.
// Suggestions are drawn from the same 30 prompts displayed in Conversations.
function isConversationRequest(question){
 const q=question.toLowerCase();
 return /\b(convo|conversation|chat|chit\s?chat|ice\s?breaker|icebreaker|rapport|check\s?in|small\s?talk|talk about|talking points?|conversation starters?|discussion topics?|get to know|catch up)\b/i.test(q);
}
function conversationSuggestions(question){
 const q=question.toLowerCase();
 let category='';
 if(/\b(usc|campus|university|trojan)\b/.test(q))category='campus';
 else if(/\b(los angeles|\bla\b|neighborhood|food|restaurant|beach|museum|metro)\b/.test(q))category='la';
 else if(/\b(research|teaching|academic|class|course)\b/.test(q))category='academic';
 else if(/\b(cultur|tradition|custom|holiday)\b/.test(q))category='culture';
 else if(/\b(hobby|music|movie|weekend|free time|interest)\b/.test(q))category='everyday';
 else if(/\b(check|week|how are|catch up)\b/.test(q))category='checkin';
 const matching=conversationPrompts.map((p,i)=>({...p,index:i}));
 const choices=category?matching.filter(p=>p.cat===category):matching.filter(p=>['checkin','everyday','campus','academic'].includes(p.cat));
 // Pick varied examples for general requests, rather than only the first category.
 if(!category){const selected=[];for(const cat of ['checkin','everyday','campus']){const item=choices.find(p=>p.cat===cat);if(item)selected.push(item);}return selected;}
 return choices.slice(0,3);
}
function viewSuggestedConversation(prompt){
 showView('connection');
 document.getElementById('conversationCategory').value=prompt.cat;
 document.getElementById('conversationSearch').value='';
 document.querySelectorAll('[data-conversation-area]').forEach(b=>{
  const selected=b.dataset.conversationArea===prompt.cat;
  b.classList.toggle('active',selected);
  b.setAttribute('aria-pressed',String(selected));
 });
 expandedConversation=prompt.index;
 renderConversation();
 const card=[...document.querySelectorAll('.conversation-card')].find(c=>c.querySelector('h3')?.textContent===prompt.question);
 card?.scrollIntoView({behavior:'smooth',block:'center'});
 card?.querySelector('button')?.focus({preventScroll:true});
}
function appendConversationRecommendations(bubble,question){
 const heading=document.createElement('p');heading.className='ai-resource-heading';heading.textContent='Conversation starters from the Conversations library';bubble.append(heading);
 for(const prompt of conversationSuggestions(question)){
  const line=document.createElement('div');line.className='ai-resource-line ai-recommendation';
  const content=document.createElement('div');const label=document.createElement('strong');label.textContent=prompt.question;
  const detail=document.createElement('p');detail.textContent='Follow-up: '+prompt.follow;
  content.append(label,detail);
  const actions=document.createElement('div');actions.className='resource-actions';
  const view=document.createElement('button');view.type='button';view.className='secondary small';view.textContent='View Conversation';view.addEventListener('click',()=>viewSuggestedConversation(prompt));
  actions.append(view);line.append(content,actions);bubble.append(line);
 }
 const actions=document.createElement('div');actions.className='resource-actions';
 const start=document.createElement('button');start.type='button';start.className='primary small';
 start.textContent=activeActivity?.area==='Conversation'?'Finish Conversation':'Start Conversation';
 start.addEventListener('click',()=>{
  if(activeActivity?.area==='Conversation')finishActivity();
  else startActivity('Conversation',{id:'conversation',title:'Conversation & Connection'});
  renderConversation();
  start.textContent=activeActivity?.area==='Conversation'?'Finish Conversation':'Start Conversation';
 });
 const browse=document.createElement('button');browse.type='button';browse.className='secondary small';browse.textContent='Browse all conversations';browse.addEventListener('click',()=>showView('connection'));
 actions.append(start,browse);bubble.append(actions);
}
function demoMatch(text){const q=text.toLowerCase();let best=null,score=0;for(const item of demoIntents){let n=0;for(const term of item.terms){if(q.includes(term))n+=term.includes(' ')?3:2;}if(n>score){score=n;best=item;}}return score?best:null;}
function appendAiBubble(role,text){const root=document.getElementById('aiMessages');const box=document.createElement('div');box.className='ai-bubble '+role;const name=document.createElement('strong');name.textContent=role==='user'?'You':'TLC Assistant';const p=document.createElement('p');p.textContent=text;box.append(name,p);root.append(box);root.scrollTop=root.scrollHeight;return box;}
function demoResourceFor(id){return teachingResources.find(r=>r.id===id)||languageResources.find(r=>r.id===id)||cultureResources.find(r=>r.id===id);}
function demoLogFor(id){if(teachingResources.some(r=>r.id===id))return {log:teachingLog,toggle:toggleTeachingLog};if(languageResources.some(r=>r.id===id))return {log:languageLog,toggle:toggleLanguageLog};return {log:cultureLog,toggle:toggleCultureLog};}
function sendDemoQuestion(question){
 const q=question.trim();if(!q)return;appendAiBubble('user',q);
 const outOfScope=/\b(sky|weather|temperature|forecast|sports scores?|stock price|celebrity|movie review|joke|recipe|politics)\b/i.test(q);
 if(!outOfScope&&isConversationRequest(q)){
  const bubble=appendAiBubble('assistant','Here are some conversation ideas you can explore with your ITA. You can start conversation timing here, browse the prompts, and summarize what you discussed later in Session Notes.');
  appendConversationRecommendations(bubble,q);
  document.getElementById('aiMessages').scrollTop=document.getElementById('aiMessages').scrollHeight;
  return;
 }
 const match=outOfScope?null:demoMatch(q);
 if(!match){appendAiBubble('assistant','I can only help with questions related to the uSC/ITA program, including teaching strategies, English-language practice, academic communication, and USC or Los Angeles cultural activities. Please ask a question about one of those topics.');return;}
 const bubble=appendAiBubble('assistant',match.reply);let ids=match.ids;
 if(match.area==='Culture')ids=cultureResources.filter(r=>r.tags.some(t=>['campus','la','transport','academic'].includes(t))).slice(0,2).map(r=>r.id);
 if(ids.length){const heading=document.createElement('p');heading.className='ai-resource-heading';heading.textContent='Recommended TLC activities';bubble.append(heading);
 ids.forEach(id=>{const r=demoResourceFor(id);if(!r)return;const area=teachingResources.includes(r)?'Teaching':languageResources.includes(r)?'Language':'Culture';const line=document.createElement('div');line.className='ai-resource-line ai-recommendation';
 const content=document.createElement('div');content.append(areaTag(area));const name=document.createElement('strong');name.textContent=r.title;const desc=document.createElement('p');desc.textContent=r.summary;content.append(name,desc);
 const actions=document.createElement('div');actions.className='resource-actions';const view=document.createElement('button');view.type='button';view.className='secondary small';view.textContent='View activity';view.addEventListener('click',()=>openUnifiedResource(area,id));
 const start=document.createElement('button');start.type='button';start.className='secondary small';start.textContent='Start Activity';start.addEventListener('click',()=>{startActivity(area,r);renderUnifiedLibrary();start.textContent=activeActivity?.area===area&&activeActivity?.id===r.id?'Finish Activity':'Start Activity';});actions.append(view,start);line.append(content,actions);bubble.append(line);});}
 const conversation=document.getElementById('aiMessages');conversation.scrollTop=conversation.scrollHeight;
}
document.getElementById('aiForm').addEventListener('submit',event=>{event.preventDefault();const field=document.getElementById('aiInput');sendDemoQuestion(field.value);field.value='';field.focus();});
document.querySelectorAll('[data-ai-prompt]').forEach(button=>button.addEventListener('click',()=>{const input=document.getElementById('aiInput');input.value=button.dataset.aiPrompt;input.focus();}));
document.getElementById('aiClear').addEventListener('click',()=>{const root=document.getElementById('aiMessages');root.replaceChildren();appendAiBubble('assistant','Conversation cleared. Choose a prompt to explore another example.');});

// Persistent activity banner action.
document.getElementById('globalFinishActivity').addEventListener('click', finishActivity);


// Version 11: unified TLC library and session review workflow.
const teachingReferenceLinks={"scaffolding": ["https://poorvucenter.yale.edu/", "Yale Poorvu Center \u2014 teaching resources"], "worked-examples": ["https://www.cmu.edu/teaching/", "CMU Eberly Center \u2014 teaching principles"], "think-pair-share": ["https://www.cmu.edu/teaching/", "CMU Eberly Center \u2014 active learning"], "retrieval": ["https://www.learningscientists.org/retrieval-practice", "The Learning Scientists \u2014 retrieval practice"], "concept-map": ["https://www.cmu.edu/teaching/", "CMU Eberly Center \u2014 teaching tools"], "whiteboard": ["https://www.cmu.edu/teaching/", "CMU Eberly Center \u2014 explanations"], "lesson-plan": ["https://www.cmu.edu/teaching/", "CMU Eberly Center \u2014 course design"], "exit-ticket": ["https://www.cmu.edu/teaching/", "CMU Eberly Center \u2014 assessment"], "office-roleplay": ["https://www.cmu.edu/teaching/", "CMU Eberly Center \u2014 student interactions"], "difficult-request": ["https://www.cmu.edu/teaching/", "CMU Eberly Center \u2014 student interactions"], "teachback": ["https://www.cmu.edu/teaching/", "CMU Eberly Center \u2014 assessment"], "feedback-phrases": ["https://www.cmu.edu/teaching/", "CMU Eberly Center \u2014 feedback"], "observation": ["https://www.cmu.edu/teaching/", "CMU Eberly Center \u2014 teaching observation"], "reflection": ["https://www.cmu.edu/teaching/", "CMU Eberly Center \u2014 teaching reflection"]};
let currentArea='All';
function allItems(){return [...teachingResources.map(r=>({...r,area:'Teaching'})),...languageResources.map(r=>({...r,area:'Language'})),...cultureResources.map(r=>({...r,area:'Culture'}))];}
let expandedResourceKey=null;
function areaTag(area){const tag=document.createElement('span');tag.className='tlc-category-tag '+area.toLowerCase();tag.textContent=area;return tag;}
function resourceLogAccess(r){return r.area==='Teaching'?{get:()=>teachingLog,toggle:()=>toggleTeachingLog(r.id)}:r.area==='Language'?{get:()=>languageLog,toggle:()=>toggleLanguageLog(r.id)}:{get:()=>cultureLog,toggle:()=>toggleCultureLog(r.id)};}
function buildInlineDetail(r){
 const detail=document.createElement('div');detail.className='inline-resource-detail';
 const heading=document.createElement('h4');heading.textContent='Try this with your ITA';detail.append(heading);
 const ol=document.createElement('ol');r.steps.forEach(step=>{const li=document.createElement('li');li.textContent=step;ol.append(li);});detail.append(ol);
 const reflection=document.createElement('p');const bold=document.createElement('strong');bold.textContent='Reflection: ';reflection.append(bold,document.createTextNode(r.reflect));detail.append(reflection);
 const ref=r.area==='Teaching'?teachingReferenceLinks[r.id]:r.url?[r.url,r.link||'Related practice']:null;
 if(ref){const link=document.createElement('a');link.href=ref[0];link.target='_blank';link.rel='noopener noreferrer';link.textContent='Related resource: '+ref[1]+' ↗';detail.append(link);}
 else if(r.source){const source=document.createElement('small');source.textContent='Source: '+r.source;detail.append(source);}
 const hint=document.createElement('p');hint.className='muted';hint.textContent='Select Start Activity to begin timing and automatically record this resource in Session Notes.';detail.append(hint);return detail;
}
function renderUnifiedLibrary(){
 const search=document.getElementById('allResourceSearch').value.toLowerCase().trim();
 const topic=document.getElementById('allSubcategory').value;
 const matches=allItems().filter(r=>(currentArea==='All'||r.area===currentArea)&&(topic==='all'||r.cat===topic)&&(`${r.title} ${r.summary} ${r.cat} ${r.tags.join(' ')}`).toLowerCase().includes(search)).sort((a,b)=>a.title.localeCompare(b.title));
 document.getElementById('allResourceCount').textContent=`${matches.length} of ${allItems().length} resources`;
 const root=document.getElementById('allResourceGrid');root.replaceChildren();
 if(!matches.length){root.textContent='No resources match your filters.';return;}
 matches.forEach(r=>{
  const key=r.area+':'+r.id,card=document.createElement('article');card.className='resource-card unified-resource-card';
  const top=document.createElement('div');top.className='resource-card-top';top.append(areaTag(r.area));const sub=document.createElement('small');sub.textContent=r.cat;top.append(sub);
  const title=document.createElement('h3');title.textContent=r.title;
  const desc=document.createElement('p');desc.textContent=r.summary;
  const time=document.createElement('small');time.textContent=`Suggested: ${r.mins} min`;
  const actions=document.createElement('div');actions.className='resource-actions';
  const view=document.createElement('button');view.className='secondary';view.textContent=expandedResourceKey===key?'Close activity':'View activity';view.setAttribute('aria-expanded',String(expandedResourceKey===key));view.setAttribute('aria-label',(expandedResourceKey===key?'Close ':'View ')+r.title);view.addEventListener('click',()=>{expandedResourceKey=expandedResourceKey===key?null:key;renderUnifiedLibrary();});
     const startTimer=document.createElement('button');startTimer.className='secondary';startTimer.type='button';startTimer.textContent=activeActivity?.area===r.area&&activeActivity?.id===r.id?'Finish Activity':'Start Activity';startTimer.setAttribute('aria-label',startTimer.textContent+': '+r.title);startTimer.addEventListener('click',()=>{startActivity(r.area,r);renderUnifiedLibrary();});actions.append(view,startTimer);card.append(top,title,desc,time,actions);
if(expandedResourceKey===key){card.classList.add('expanded');card.append(buildInlineDetail(r));}
  root.append(card);
 });
}
function openUnifiedResource(area,id){
 expandedResourceKey=area+':'+id;
 document.getElementById('allResourceSearch').value='';selectUnifiedArea('All');showView('tlc');
 const card=[...document.querySelectorAll('.unified-resource-card')].find(el=>el.querySelector('h3')?.textContent===allItems().find(r=>r.area===area&&r.id===id)?.title);
 if(card)card.scrollIntoView({behavior:'smooth',block:'center'});
}
function selectUnifiedArea(area){currentArea=area;document.querySelectorAll('.area-filter').forEach(b=>{b.classList.toggle('active',b.dataset.area===area);b.setAttribute('aria-pressed',String(b.dataset.area===area));});
 const select=document.getElementById('allSubcategory');select.replaceChildren();const opt=document.createElement('option');opt.value='all';opt.textContent='All topics';select.append(opt);
 [...new Set(allItems().filter(r=>area==='All'||r.area===area).map(r=>r.cat))].sort().forEach(cat=>{const option=document.createElement('option');option.value=cat;option.textContent=cat;select.append(option);});renderUnifiedLibrary();}
document.querySelectorAll('.area-filter').forEach(b=>b.addEventListener('click',()=>selectUnifiedArea(b.dataset.area)));
document.getElementById('allResourceSearch').addEventListener('input',renderUnifiedLibrary);
document.getElementById('allSubcategory').addEventListener('change',renderUnifiedLibrary);
document.querySelectorAll('[data-tlc-filter]').forEach(b=>b.addEventListener('click',()=>selectUnifiedArea(b.dataset.tlcFilter)));
selectUnifiedArea('All');
// Goal recommendations use the same curated library as the assistant.
const goalInput=document.getElementById('sessionGoal');
const goalResults=document.getElementById('goalRecommendations');
const goalSave=document.getElementById('saveGoal');
function recommendGoal(){
 const text=goalInput.value.toLowerCase().trim();goalResults.replaceChildren();if(!text)return;
 const terms=text.match(/[a-z]{3,}/g)||[];
 const scored=allItems().map(r=>{const hay=(r.title+' '+r.summary+' '+r.tags.join(' ')+' '+r.cat).toLowerCase();let score=0;for(const word of terms){if(hay.includes(word))score+=word.length>=6?2:1;}return {r,score};}).filter(x=>x.score>0).sort((a,b)=>b.score-a.score||a.r.title.localeCompare(b.r.title)).slice(0,3);
 const heading=document.createElement('strong');heading.textContent='Suggested activities for your goal';goalResults.append(heading);
 if(!scored.length){const msg=document.createElement('p');msg.textContent='No close matches yet. Try mentioning a skill such as pronunciation, grammar, classroom participation, or culture.';goalResults.append(msg);return;}
 for(const {r} of scored){const row=document.createElement('div');row.className='goal-recommendation';row.append(areaTag(r.area));const name=document.createElement('span');name.textContent=r.title;const view=document.createElement('button');view.className='secondary small';view.type='button';view.textContent='View';view.addEventListener('click',()=>openUnifiedResource(r.area,r.id));row.append(name,view);goalResults.append(row);}
}
goalSave.addEventListener('click',()=>{if(!goalInput.value.trim()){document.getElementById('goalSaved').textContent='Enter a goal first.';return;}saveNotes();document.getElementById('goalSaved').textContent='✓ Goal saved';recommendGoal();});
goalInput.addEventListener('input',()=>{document.getElementById('goalSaved').textContent='';goalResults.replaceChildren();});
// Conversation & Connection: opt-in prompts and time, separate from TLC focus totals.
const conversationPrompts=[
 {cat:"checkin",label:"Weekly check-ins",question:"What was a highlight of your week?",follow:"What made that moment memorable?"},
 {cat:"checkin",label:"Weekly check-ins",question:"What is something you are looking forward to?",follow:"Is there anything you would like support with this week?"},
 {cat:"checkin",label:"Weekly check-ins",question:"What has been keeping you busy outside of classes?",follow:"What has helped you manage your schedule?"},
 {cat:"checkin",label:"Weekly check-ins",question:"What is one small win you had recently?",follow:"How did you celebrate or recognize it?"},
 {cat:"checkin",label:"Weekly check-ins",question:"What is something new you learned this week?",follow:"Was it something you expected to learn?"},
 {cat:"campus",label:"USC & campus life",question:"Have you discovered a favorite spot on campus?",follow:"What makes it a good place to study or relax?"},
 {cat:"campus",label:"USC & campus life",question:"Have you attended an interesting USC event recently?",follow:"What would you recommend to someone new to campus?"},
 {cat:"campus",label:"USC & campus life",question:"Which campus resource have you found most useful?",follow:"How did you discover it?"},
 {cat:"campus",label:"USC & campus life",question:"What would you show a friend visiting USC for the first time?",follow:"What makes that place special to you?"},
 {cat:"campus",label:"USC & campus life",question:"Are there any USC clubs or activities you would like to try?",follow:"What interests you about them?"},
 {cat:"la",label:"Los Angeles",question:"Is there an LA neighborhood or place you would like to explore?",follow:"What would you like to see or try there?"},
 {cat:"la",label:"Los Angeles",question:"Have you tried any new food or restaurants around LA?",follow:"What did you enjoy or find surprising?"},
 {cat:"la",label:"Los Angeles",question:"What is one thing about Los Angeles that surprised you?",follow:"Has your impression changed over time?"},
 {cat:"la",label:"Los Angeles",question:"If you planned a free afternoon in LA, where would you go?",follow:"How would you get there?"},
 {cat:"la",label:"Los Angeles",question:"Have you visited a museum, park, or beach in the area?",follow:"What would you tell someone planning their first visit?"},
 {cat:"everyday",label:"Everyday interests",question:"Have you watched or read anything interesting lately?",follow:"Would you recommend it? Why?"},
 {cat:"everyday",label:"Everyday interests",question:"What do you enjoy doing when you have free time?",follow:"How did you first become interested in it?"},
 {cat:"everyday",label:"Everyday interests",question:"Is there a hobby or skill you would like to learn?",follow:"What would be a good first step?"},
 {cat:"everyday",label:"Everyday interests",question:"What kind of music or podcasts have you enjoyed recently?",follow:"What do you like about them?"},
 {cat:"everyday",label:"Everyday interests",question:"What is a favorite meal you like to cook or eat?",follow:"Is there a story or tradition connected to it?"},
 {cat:"academic",label:"Academic life",question:"What part of your research or teaching has been most interesting lately?",follow:"How would you explain it to someone outside your field?"},
 {cat:"academic",label:"Academic life",question:"What has been a rewarding teaching experience recently?",follow:"What made it work well?"},
 {cat:"academic",label:"Academic life",question:"What is a teaching skill you would like to improve this semester?",follow:"What is one small way to practice it?"},
 {cat:"academic",label:"Academic life",question:"What question have students asked that made you think differently?",follow:"How did you respond?"},
 {cat:"academic",label:"Academic life",question:"What helps you feel prepared before a presentation or class?",follow:"Is there a preparation habit you want to try?"},
 {cat:"culture",label:"Cultural exchange",question:"Have you noticed different classroom habits across places you have studied?",follow:"Which differences do you find helpful or interesting?"},
 {cat:"culture",label:"Cultural exchange",question:"Is there a celebration or tradition you enjoy sharing with others?",follow:"How would you introduce it to someone unfamiliar with it?"},
 {cat:"culture",label:"Cultural exchange",question:"Have you encountered a phrase or expression that was new to you?",follow:"What context helped you understand it?"},
 {cat:"culture",label:"Cultural exchange",question:"What is one custom you have learned about from someone else?",follow:"What questions would you like to ask about it?"},
 {cat:"culture",label:"Cultural exchange",question:"How do people usually start conversations in different places you know?",follow:"What similarities or differences have you noticed?"}
];
const conversationLogKey='uscita-conversation-prompts-v13';
let conversationPromptLog=[];
try{const stored=JSON.parse(localStorage.getItem(conversationLogKey)||'[]');if(Array.isArray(stored))conversationPromptLog=stored.filter(x=>x&&typeof x.question==='string');}catch(e){}
let conversationFocus='all';
let expandedConversation=null;
function filteredPrompts(){const cat=document.getElementById('conversationCategory').value;const q=document.getElementById('conversationSearch').value.toLowerCase().trim();return conversationPrompts.map((p,i)=>({...p,index:i})).filter(p=>(cat==='all'||p.cat===cat)&&(`${p.label} ${p.question} ${p.follow}`.toLowerCase().includes(q)));}
function renderConversation(){
 const root=document.getElementById('conversationGrid');root.replaceChildren();const list=filteredPrompts();
 document.getElementById('conversationCount').textContent=list.length+' of '+conversationPrompts.length+' prompts';
 if(!list.length){const empty=document.createElement('p');empty.className='muted';empty.textContent='No conversations match. Try a different search or topic.';root.append(empty);}
 list.forEach(p=>{
  const card=document.createElement('article');card.className='resource-card conversation-card';
  const tag=document.createElement('span');tag.className='resource-tag conversation-topic-tag';tag.textContent=p.label;
  const heading=document.createElement('h3');heading.textContent=p.question;
  const summary=document.createElement('p');summary.textContent='Follow-up: '+p.follow;
  const actions=document.createElement('div');actions.className='resource-actions';
  const expand=document.createElement('button');expand.className='secondary';expand.textContent=expandedConversation===p.index?'Hide details':'View conversation';expand.setAttribute('aria-expanded',String(expandedConversation===p.index));expand.setAttribute('aria-label',(expandedConversation===p.index?'Hide details for ':'View conversation details for ')+p.question);
  expand.addEventListener('click',()=>{expandedConversation=expandedConversation===p.index?null:p.index;renderConversation();});
  actions.append(expand);card.append(tag,heading,summary,actions);
  if(expandedConversation===p.index){const details=document.createElement('div');details.className='conversation-expanded';const intro=document.createElement('h4');intro.textContent='Try this conversation';const steps=document.createElement('ol');['Ask the opening question and give your ITA partner time to respond.','Use the follow-up to explore the topic together.','Invite your partner to ask you a related question.','Summarize your conversation later in Session Notes.'].forEach(t=>{const li=document.createElement('li');li.textContent=t;steps.append(li);});details.append(intro,steps);card.append(details);}
  root.append(card);
 });
 const running=activeActivity?.area==='Conversation';document.getElementById('conversationTimeStatus').textContent=running?'Conversation timer running: '+formatTime(Math.floor((Date.now()-activeActivity.started)/1000)):'No conversation timer running.';document.getElementById('startConversation').disabled=running;document.getElementById('finishConversation').disabled=!running;
}
document.querySelectorAll('[data-conversation-area]').forEach(btn=>btn.addEventListener('click',()=>{conversationFocus=btn.dataset.conversationArea;document.getElementById('conversationCategory').value=conversationFocus;document.querySelectorAll('[data-conversation-area]').forEach(b=>b.classList.toggle('active',b===btn));expandedConversation=null;renderConversation();}));
document.getElementById('conversationCategory').addEventListener('change',()=>{conversationFocus=document.getElementById('conversationCategory').value;document.querySelectorAll('[data-conversation-area]').forEach(b=>b.classList.toggle('active',b.dataset.conversationArea===conversationFocus));expandedConversation=null;renderConversation();});
document.getElementById('conversationSearch').addEventListener('input',renderConversation);
document.getElementById('startConversation').addEventListener('click',()=>{startActivity('Conversation',{id:'conversation',title:'Conversation & Connection'});renderConversation();});
document.getElementById('finishConversation').addEventListener('click',()=>{if(activeActivity?.area==='Conversation')finishActivity();renderConversation();});
setInterval(()=>{if(document.getElementById('connection').classList.contains('active')){const running=activeActivity?.area==='Conversation';document.getElementById('conversationTimeStatus').textContent=running?'Conversation timer running: '+formatTime(Math.floor((Date.now()-activeActivity.started)/1000)):'No conversation timer running.';}},1000);
renderConversation();
// Keep draft data on refresh; new session explicitly clears it after confirmation.
function startNewSession(){
 if(!confirm('Start a new session? This will clear the current timer, notes, TLC time, selected resources, and chat. Copy your report first if needed.'))return;
 elapsed=0;startedAt=null;clearInterval(interval);interval=null;startBtn.textContent='Start session';status.textContent='Ready to begin';updateClock();
 fields.forEach(id=>{document.getElementById(id).value='';});
 activityHistory=[];activeActivity=null;recalcTracked();saveActivity();conversationPromptLog=[];localStorage.removeItem(conversationLogKey);expandedConversation=null;conversationFocus='all';document.getElementById('conversationCategory').value='all';document.getElementById('conversationSearch').value='';document.querySelectorAll('[data-conversation-area]').forEach(b=>b.classList.toggle('active',b.dataset.conversationArea==='all'));document.getElementById('conversationFeedback').textContent='';document.getElementById('customConversationTopic').value='';renderConversation();
 teachingLog=[];languageLog=[];cultureLog=[];saveTeachingLog();saveLanguageLog();saveCultureLog();
 localStorage.removeItem(storageKey);document.getElementById('goalSaved').textContent='';goalResults.replaceChildren();expandedResourceKey=null;
 const email=document.getElementById('uscEmail');if(email)email.value='';
 const chat=document.getElementById('aiMessages');chat.replaceChildren();appendAiBubble('assistant','How can I support your Teaching, Language, or Culture session?');
 document.getElementById('submissionStatus').textContent='';document.getElementById('copyStatus').textContent='';
 renderActivityStatus();renderFocus();renderTeaching();renderLanguage();renderCulture();renderUnifiedLibrary();showView('home');
}
document.getElementById('newSession').addEventListener('click',startNewSession);
document.getElementById('newSessionAfter').addEventListener('click',startNewSession);
document.getElementById('reviewSummary').addEventListener('click',()=>{if(activeActivity){const finish=confirm('An activity timer is still running. Select OK to finish the activity and review your summary, or Cancel to keep timing.');if(!finish)return;finishActivity();}showView('report');});
document.getElementById('submitReport').addEventListener('click',()=>{
 const status=document.getElementById('submissionStatus');
 const ids=['topic','teachingNotes','languageNotes','cultureNotes','conversationNotes','uscEmail'];
 ids.forEach(id=>document.getElementById(id)?.removeAttribute('aria-invalid'));
 const topic=document.getElementById('topic').value.trim();
 const noteIds=['teachingNotes','languageNotes','cultureNotes'];
 const notes=noteIds.some(id=>document.getElementById(id).value.trim());
 const hasConversation=activityHistory.some(x=>x.area==='Conversation')||activeActivity?.area==='Conversation';
 const email=document.getElementById('uscEmail');
 let error='',target='';
 if(!topic){error='Enter a session topic before submitting.';target='topic';}
 else if(!notes){error='Add at least one Teaching, Language, or Culture reflection before submitting.';target='teachingNotes';}
 else if(hasConversation&&!document.getElementById('conversationNotes').value.trim()){error='Add a Conversations reflection before submitting.';target='conversationNotes';}
 else if(email.value.trim()&&!email.checkValidity()){error='Enter a valid uSC email address, or leave it blank.';target='uscEmail';}
 if(error){
   const field=document.getElementById(target);
   field.setAttribute('aria-invalid','true');
   status.textContent='Please correct the following: '+error;
   status.classList.add('form-error');
   showView('notes');
   if(target==='uscEmail')showView('report');
   field.focus();
   field.scrollIntoView({block:'center',behavior:'auto'});
   return;
 }
 status.classList.remove('form-error');
 status.textContent='Simulation complete: Report prepared for the program administrator'+(email.value.trim()?' and a copy for '+email.value.trim():' and the uSC')+'. No email was actually sent.';
 status.focus();
});


// Version 16: selected activities feed a single reflection workspace.
function renderNotesActivityLists(){
 const groups=[['Conversation',[]],['Teaching',teachingLog.map(id=>teachingResources.find(r=>r.id===id)?.title).filter(Boolean)],['Language',languageLog.map(id=>languageResources.find(r=>r.id===id)?.title).filter(Boolean)],['Culture',cultureLog.map(id=>cultureResources.find(r=>r.id===id)?.title).filter(Boolean)]];
 groups.forEach(([area,titles])=>{const id='notesActivities'+(area==='Conversation'?'Conversation':area);const root=document.getElementById(id);if(!root)return;root.replaceChildren();if(!titles.length){const empty=document.createElement('p');empty.className='muted';empty.textContent=area==='Conversation'?'Summarize the topics you discussed in the reflection field below.':'No activities selected yet.';root.append(empty);return;}const list=document.createElement('ul');list.className='selected-activity-list';titles.forEach(title=>{const li=document.createElement('li');li.textContent=title;list.append(li);});root.append(list);});
}
const originalShowView=showView;
showView=function(id){originalShowView(id);if(id==='notes')renderNotesActivityLists();};
renderNotesActivityLists();


// Version 18: accessible navigation and keyboard feedback.
const a11yAnnouncer=document.getElementById('a11yStatus');
function announceHub(message){if(a11yAnnouncer)a11yAnnouncer.textContent=message;}
const accessibleShowView=showView;
showView=function(id){
 accessibleShowView(id);
 document.querySelectorAll('.nav').forEach(button=>{
  if(button.dataset.view===id)button.setAttribute('aria-current','page');
  else button.removeAttribute('aria-current');
 });
 const section=document.getElementById(id);
 if(section){section.focus({preventScroll:true});const heading=section.querySelector('h2');announceHub((heading?.textContent||'Section')+' opened');}
};
// Preserve keyboard focus after dynamic cards are rebuilt by a button click.
document.getElementById('allResourceGrid')?.addEventListener('click',event=>{
 const button=event.target.closest('button');if(!button)return;
 const card=button.closest('.unified-resource-card');if(!card)return;
 const heading=card.querySelector('h3')?.textContent;
 const buttonIndex=[...card.querySelectorAll('.resource-actions > button')].indexOf(button);
 if(buttonIndex<0)return;
 requestAnimationFrame(()=>{
  const replacement=[...document.querySelectorAll('.unified-resource-card')].find(c=>c.querySelector('h3')?.textContent===heading);
  const replacementButton=replacement?.querySelectorAll('.resource-actions > button')[buttonIndex];
  if(replacementButton)replacementButton.focus({preventScroll:true});
 });
},true);
document.getElementById('conversationGrid')?.addEventListener('click',event=>{
 const button=event.target.closest('button');const card=button?.closest('.conversation-card');if(!card)return;
 const heading=card.querySelector('h3')?.textContent;
 const index=[...card.querySelectorAll('.resource-actions button')].indexOf(button);
 if(index<0)return;
 requestAnimationFrame(()=>{
  const replacement=[...document.querySelectorAll('.conversation-card')].find(c=>c.querySelector('h3')?.textContent===heading);
  replacement?.querySelectorAll('.resource-actions button')[index]?.focus({preventScroll:true});
 });
},true);
// Clear, non-repeating status announcements for major user actions.
for(const [id,message] of [['startBtn','Session timer updated'],['globalFinishActivity','Activity finished'],['saveGoal','Session goal updated'],['copyReport','Report copy requested']]){
 document.getElementById(id)?.addEventListener('click',()=>announceHub(message));
}
