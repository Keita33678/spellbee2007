(function(root){
'use strict';
const intervals=[1,1,3,7,14,30];
function day(date=new Date()){return [date.getFullYear(),String(date.getMonth()+1).padStart(2,'0'),String(date.getDate()).padStart(2,'0')].join('-');}
function addDays(value,n){const d=new Date(value+'T12:00:00');d.setDate(d.getDate()+n);return day(d);}
function normalize(value){return value.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[’‘]/g,"'").replace(/[‐‑–—]/g,'-').replace(/\s+/g,' ').trim();}
function empty(){return {version:2,settings:{goal:100,voice:'',rate:0.85,effects:true},records:{},history:[],session:null,paused:null,tests:[]};}
function status(record){return !record?'new':record.stage>=4?'mastered':record.stage===0?'tricky':'learning';}
function tricky(r){return Boolean(r&&r.stage<4&&(r.misses||!r.stage));}
function recordAnswer(state,id,answer,correct,assisted=false,date=day()){
 const prior=state.records[id];
 const r=prior?{...prior}:{attempts:0,correct:0,misses:0,stage:0,due:date,lastCorrectDay:null,lastMissDay:null};
 r.attempts++; r.lastSeen=date;
 if(correct&&!assisted){
  r.correct++;
  if(r.due<=date&&r.lastCorrectDay!==date&&r.lastMissDay!==date){
   r.stage=Math.min(5,r.stage+1);r.lastCorrectDay=date;r.due=addDays(date,intervals[r.stage]);
  }
 }else{
  if(!correct){r.misses++;r.lastMissDay=date;}
  r.stage=0;r.due=addDays(date,1);
 }
 state.records[id]=r;
 const result={id,answer,correct,assisted,date,mode:state.session?.mode||'daily'};
 state.history.push(result);return result;
}
function shuffle(list){const a=[...list];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
function validGoal(n){return Number.isInteger(n)&&n>=1&&n<=300;}
function queue(words,state,mode,date=day(),size=state.settings.goal){
 if(!validGoal(size))throw Error('Choose a whole number from 1 to 300.');
 const pool=shuffle(words),get=w=>state.records[w.id];
 const prioritize=(a,b)=>get(a).due.localeCompare(get(b).due)||get(a).stage-get(b).stage||get(b).misses-get(a).misses;
 const items=arr=>arr.slice(0,size).map(w=>({id:w.id,retry:false}));
 const familiar=pool.filter(get),fresh=pool.filter(w=>!get(w));
 if(mode==='tricky')return items(familiar.filter(w=>tricky(get(w))).sort(prioritize));
 if(mode==='test'){
  // Test studied words first, while keeping the test order unpredictable.
  const chosen=[...familiar.filter(w=>tricky(get(w))),...familiar.filter(w=>!tricky(get(w))),...fresh];
  return items(shuffle(chosen.slice(0,size)));
 }
 const due=familiar.filter(w=>get(w).due<=date).sort(prioritize);
 const later=familiar.filter(w=>get(w).due>date).sort(prioritize);
 // Cover every word once before repeating any.
 return items([...fresh,...due,...later]);
}
function makeSession(words,state,mode,date=day(),size=state.settings.goal){
 const q=queue(words,state,mode,date,size);
 if(!q.length)return null;
 return {mode,queue:q,base:q.length,phase:'answer',results:[],index:0,assisted:false,date};
}
function needsCopy(s){return s?.phase==='feedback'&&s.results.at(-1)?.correct===false;}
function submit(state,words,answer,date=day()){
 const s=state.session;
 if(!s||s.phase!=='answer')return;
 const item=s.queue[s.index],w=words.find(w=>w.id===item.id);
 const correct=normalize(answer)===normalize(w.word);
 const result=recordAnswer(state,w.id,answer,correct,s.assisted,date);
 s.results.push(result);
 // Test misses come back until spelled correctly. Practice gets one retry.
 if(s.mode==='test'?!correct:(!correct||s.assisted)&&!item.retry)s.queue.push({id:item.id,retry:true});
 s.phase='feedback';return result;
}
function advance(state,words,copy='',date=day()){
 const s=state.session;
 if(!s||s.phase!=='feedback')return false;
 const w=words.find(w=>w.id===s.queue[s.index].id);
 if(needsCopy(s)&&normalize(copy)!==normalize(w.word))return false;
 s.index++;s.assisted=false;
 s.phase=s.index===s.queue.length?'complete':'answer';
 if(s.phase==='complete'&&s.mode==='test'){
  recordTest(state,date);
 }
 return true;
}
// The score uses first answers only.
function recordTest(state,date){
 const s=state.session,misses=s.results.slice(0,s.base).filter(x=>!x.correct).map(x=>x.id);
 state.tests.push({date,total:s.base,misses});
}
function endTest(state,date=day()){
 const s=state.session;
 if(s?.mode!=='test'||s.phase!=='answer')return;
 if(!s.results.length){state.session=null;return;}
 s.base=Math.min(s.base,s.results.length);s.queue.length=s.results.length;
 s.phase='complete';recordTest(state,date);
}
function resizeDaily(words,state,goal,date=day()){
 if(!validGoal(goal))throw Error('Invalid goal');
 state.settings.goal=goal;
 for(const key of ['session','paused']){
  const s=state[key];
  if(s?.mode!=='daily'||needsCopy(s))continue;
  if(s.phase==='complete'||s.index>=s.base||s.results.length>=goal){state[key]=null;continue;}
  const first=s.queue.slice(0,Math.min(s.base,goal)),used=new Set(first.map(x=>x.id));
  const extra=goal-first.length;
  if(extra)first.push(...queue(words.filter(w=>!used.has(w.id)),state,'daily',date,extra));
  s.queue=[...first,...s.queue.slice(s.base)];s.base=goal;
 }
}
function streak(history,today=day()){const dates=new Set(history.map(x=>x.date));let d=dates.has(today)?today:addDays(today,-1);let n=0;while(dates.has(d)){n++;d=addDays(d,-1);}return n;}
function validDate(s){if(typeof s!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(s))return false;const d=new Date(s+'T12:00:00');return Number.isFinite(d.getTime())&&day(d)===s;}
function validate(data,words){
 const ids=new Set(words.map(w=>w.id));const isInt=(n,min,max)=>Number.isInteger(n)&&n>=min&&n<=max;
 if(!data||![1,2].includes(data.version)||!data.settings||!data.records||Array.isArray(data.records)||!Array.isArray(data.history))throw Error('Invalid backup.');
 const s=data.settings;
 if(!validGoal(s.goal)||typeof s.voice!=='string'||s.voice.length>500||typeof s.rate!=='number'||s.rate<0.5||s.rate>1.2)throw Error('Invalid practice settings.');
 const result=empty();result.settings={goal:s.goal,voice:s.voice,rate:s.rate,effects:s.effects!==false};
 for(const [id,r] of Object.entries(data.records)){
  if(!ids.has(id)||!r||!isInt(r.attempts,0,1e7)||!isInt(r.correct,0,r.attempts)||!isInt(r.misses,0,r.attempts)||!isInt(r.stage,0,5)||!validDate(r.due)||!validDate(r.lastSeen)||!(r.lastCorrectDay===null||validDate(r.lastCorrectDay))||!(r.lastMissDay===null||validDate(r.lastMissDay)))throw Error('Invalid word progress.');
  result.records[id]={attempts:r.attempts,correct:r.correct,misses:r.misses,stage:r.stage,due:r.due,lastSeen:r.lastSeen,lastCorrectDay:r.lastCorrectDay,lastMissDay:r.lastMissDay};
 }
 const modes=['daily','tricky','test'];
 function clean(x){
  if(!x||!ids.has(x.id)||typeof x.answer!=='string'||x.answer.length>200||typeof x.correct!=='boolean'||typeof x.assisted!=='boolean'||!validDate(x.date))throw Error('Invalid answer.');
  return {id:x.id,answer:x.answer,correct:x.correct,assisted:x.assisted,date:x.date,mode:modes.includes(x.mode)?x.mode:'daily'};
 }
 result.history=data.history.map(clean);
 for(const key of ['session','paused']){
  const q=data[key];if(!q)continue;
  const mode=q.mode==='bee'?'test':q.mode;
  if(!modes.includes(mode)||!Array.isArray(q.queue)||!validGoal(q.base)||q.queue.length<q.base||q.queue.length>(mode==='test'?100:2)*q.base||!q.queue.every((x,i)=>ids.has(x.id)&&x.retry===(i>=q.base))||!isInt(q.index,0,q.queue.length)||!['answer','feedback','complete'].includes(q.phase)||typeof q.assisted!=='boolean'||!Array.isArray(q.results))throw Error('Invalid saved session.');
  if(new Set(q.queue.slice(0,q.base).map(x=>x.id)).size!==q.base||q.results.some((x,i)=>x.id!==q.queue[i]?.id||!result.records[x.id])||(q.phase==='complete')!==(q.index===q.queue.length)||q.results.length!==q.index+Number(q.phase==='feedback'))throw Error('Invalid session progress.');
  if(data.version===1&&q.results.length===0&&mode!=='tricky')continue;
  result[key]={mode,queue:q.queue.map(x=>({id:x.id,retry:x.retry})),index:q.index,phase:q.phase,assisted:q.assisted,results:q.results.map(clean),base:q.base,date:validDate(q.date)?q.date:(q.results.at(-1)?.date||day())};
 }
 result.tests=(data.tests||[]).map(t=>{
  if(!validDate(t.date)||!validGoal(t.total)||!Array.isArray(t.misses)||t.misses.length>t.total||!t.misses.every(id=>ids.has(id)))throw Error('Invalid test results.');
  return {date:t.date,total:t.total,misses:[...t.misses]};
 });
 return result;
}
const api={day,addDays,normalize,empty,status,tricky,recordAnswer,shuffle,queue,validGoal,makeSession,needsCopy,submit,advance,endTest,resizeDaily,streak,validate};
root.SpellCore=api;if(typeof module!=='undefined')module.exports=api;
})(typeof globalThis!=='undefined'?globalThis:window);
