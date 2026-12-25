(() => {
'use strict';
const C = SpellCore, words = SPELL_WORDS, lookup = Object.fromEntries(words.map(w=>[w.id,w]));
const $ = selector=>document.querySelector(selector);
const escape = value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const graphics = {
 practice:'M3 15v-3a9 9 0 0 1 18 0v3M3 13h4v8H5a2 2 0 0 1-2-2ZM21 13h-4v8h2a2 2 0 0 0 2-2Z',
 words:'M12 6Q7 3 2 5v15q5-2 10 1 5-3 10-1V5q-5-2-10 1v15',
 progress:'M4 20v-6m7 6V9m7 11V4',settings:'m9 3 1-1h4l1 3 2 1 3-.3 2 4-2 2v2l2 2-2 4-3-.5-2 1-1 2h-4l-1-2-2-1-3 .5-2-4 2-2v-2l-2-2 2-4 3 .3 2-1Z M15.5 12a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0',
 sound:'M11 4 5 9H2v6h3l6 5ZM15 8a6 6 0 0 1 0 8m3-12a11 11 0 0 1 0 16',
 fire:'M13 2c1 7-6 7-4 12 3-1 4-3 5-5 8 6 5 13-2 13S1 16 7 9c0 2 1 3 1 3 0-5 3-7 5-10Z',
 check:'m4 12 5 5L20 6',slow:'M3 15a8 8 0 0 1 16 0H3Zm15-4c2-5 7-1 4 2l-3 2m-13 0-1 4m11-4 1 4M3 14l-2-2',
 example:'M7 19 3 22V6a3 3 0 0 1 3-3h12a3 3 0 0 1 3 3v10a3 3 0 0 1-3 3ZM8 9h8M8 13h5',
 hint:'M8 16c0-3-3-3-3-7a7 7 0 0 1 14 0c0 4-3 4-3 7ZM9 20h6M11 23h2',
 repeat:'M4 10a8 8 0 0 1 14-4l2 2M20 3v5h-5M20 14a8 8 0 0 1-14 4l-2-2M4 21v-5h5',
 cup:'M7 3h10v7a5 5 0 0 1-10 0ZM7 5H3v3c0 3 2 4 5 4M17 5h4v3c0 3-2 4-5 4M12 15v6M7 21h10',
 leaf:'M12 21V10M12 15C4 16 3 11 3 7c6 0 9 2 9 8ZM12 10c0-6 4-8 9-8 0 6-3 9-9 8ZM7 21h10',
 target:'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20ZM12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10ZM12 12h.1',
 calendar:'M4 5h16a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1ZM7 2v6m10-6v6M3 11h18',
 down:'m6 9 6 6 6-6',close:'m6 6 12 12M6 18 18 6',pen:'m4 16-1 5 5-1L21 7l-4-4ZM14 6l4 4',play:'M6 4v16l14-8Z',
};
const icon=name=>`<svg class="icon" aria-hidden="true" viewBox="0 0 24 24"><path d="${graphics[name]}"/></svg>`;
for(const a of document.querySelectorAll('[data-nav]'))a.insertAdjacentHTML('afterbegin',icon(a.dataset.nav==='test'?'cup':a.dataset.nav));
const key='spell-and-bloom-v1', modes={daily:'Daily practice',tricky:'Tricky words',test:'Spelling test'};
const labels={new:'New',tricky:'Needs review',learning:'Learning',mastered:'Mastered'};
let state=C.empty(),storageOK=true,page,day=C.day(),noticeTimer,filter='all',search='';
const dateText=(d,options={month:'short',day:'numeric'})=>new Date(d+'T12:00:00').toLocaleDateString('en-US',options);
const stats=()=>{const pool=words,records=pool.map(w=>state.records[w.id]).filter(Boolean);
 const today=state.history.filter(x=>x.date===day);
 return {total:pool.length,seen:records.length,mastered:records.filter(r=>r.stage>=4).length,
 tricky:records.filter(C.tricky).length,due:records.filter(r=>r.due<=day).length,
 today:new Set(today.map(x=>x.id)).size};};
function toast(message){clearTimeout(noticeTimer);$('#toast').textContent=message;$('#toast').hidden=false;noticeTimer=setTimeout(()=>$('#toast').hidden=true,4100);}
function warn(message){storageOK=false;$('#warning').textContent=message;$('#warning').hidden=false;$('#saveStatus').textContent='Changes are in memory only';}
try{const raw=localStorage.getItem(key);if(raw)state=C.validate(JSON.parse(raw),words);}
catch{warn('Saved practice could not be opened. The original is untouched. Use Settings to download a recovery copy or restore a backup.');}
function save(){if(storageOK)try{localStorage.setItem(key,JSON.stringify(state));}catch{warn('This browser could not save your work. Export a backup in Settings before closing this tab.');}}
function confirmAction(title,copy,label,action){
 const d=$('#dialog');$('#prompt').textContent=title;$('#detail').textContent=copy;$('#confirm').textContent=label;
 d.returnValue='cancel';d.onclose=()=>{if(d.returnValue==='ok')action();};d.showModal();
}
function newRound(mode='daily',pool=words,size=state.settings.goal){
 const round=C.makeSession(pool,state,mode,day,size);
 if(!round)return toast('You have no tricky words yet.');
 state.session=round;save();
}
function switchSession(test){
 if(Boolean(state.session?.mode==='test')===test&&state.session)return;
 if(state.paused&&Boolean(state.paused.mode==='test')===test){
  [state.session,state.paused]=[state.paused,state.session];save();
 }else if(state.session){
  state.paused=state.session;state.session=null;save();
 }
}
function changeRound(mode){
 if(C.needsCopy(state.session))return remind();
 const s=state.session;
 const start=()=>{stop();newRound(mode);go('practice');window.scrollTo(0,0);};
 if(s&&s.phase!=='complete'&&(s.results.length||s.assisted||$('#answer')?.value))
 confirmAction('Start a new practice round?','Your previous answers stay in Progress. The unfinished practice round will end.','Start round',start);
 else start();
}
function remind(){
 toast('Type the correct spelling first. You’re almost there!');
 if(!$('#correction'))go(state.session.mode==='test'?'test':'practice');
 $('#correction')?.focus();
}
function rollover(){
 day=C.day();
 for(const key of ['session','paused']){
  const s=state[key];
  if(s&&s.date!==day&&!C.needsCopy(s)&&(s.mode!=='test'||s.phase==='complete'))state[key]=null;
 }
}
function editGoal(){
 if(C.needsCopy(state.session))return remind();
 $('#goal').value=state.settings.goal;$('#goalDialog').showModal();
 $('#goal').focus();$('#goal').select();
}
function saveGoal(){
 const n=$('#goal').valueAsNumber;
 if(!C.validGoal(n)||C.needsCopy(state.session))return;
 $('#goalDialog').close();
 if(n===state.settings.goal)return;
 const answer=$('#answer')?.value,previous=state.session?.queue[state.session.index]?.id;
 C.resizeDaily(words,state,n,day);save();render();
 if(answer&&previous===state.session?.queue[state.session.index]?.id&&$('#answer'))$('#answer').value=answer;
 toast('Daily goal saved · '+n+(n===1?' word':' words'));
}
let player=new Audio(),token=0,voices=[],speaking=null;
const synth=window.speechSynthesis;
function stop(){token++;player.pause();player.onended=player.onerror=null;if(speaking)synth?.cancel();speaking=null;showSound('');}
// Share the pronunciation player so feedback and speech never compete.
function chime(correct,after){
 stop();
 if(!state.settings.effects){after?.();return;}
 const id=token;
 player.src=correct?'sounds/correct.wav':'sounds/incorrect.wav';
 player.playbackRate=1;
 const finish=()=>{
  clearTimeout(timeout);
  if(id!==token)return;
  stop();
  after?.();
 };
 const timeout=setTimeout(finish,1500);
 player.onended=player.onerror=finish;
 player.play().catch(finish);
}
function showSound(status){const el=$('#audioState');if(el)el.textContent=status;document.querySelectorAll('.listening').forEach(b=>b.classList.remove('listening'));}
function voiceChoices(){
 voices=(synth?.getVoices()||[]).filter(v=>/^en([-_]|$)/i.test(v.lang));
 const menu=$('#voice');if(!menu)return;
 menu.innerHTML='<option value="">Studio voice · English (US)</option>'+voices.map(v=>`<option value="${escape(v.voiceURI)}">${escape(v.name)} · ${escape(v.lang)}</option>`).join('');
 menu.value=voices.some(v=>v.voiceURI===state.settings.voice)?state.settings.voice:'';
}
synth?.addEventListener?.('voiceschanged',voiceChoices);voiceChoices();
function play(w,kind='word',button){
 stop();const id=token,rate=kind==='slow'?0.73:state.settings.rate/.85;
 const suffix=kind==='sentence'?'-example':kind==='definition'?'-definition':'';
 const narration=kind==='sentence'?w.sentence:kind==='definition'?w.definition:w.word;
 const voice=voices.find(v=>v.voiceURI===state.settings.voice);
 const active=()=>{if(id!==token)return;showSound(kind==='sentence'?'Playing example…':kind==='definition'?'Playing definition…':'Playing…');button?.classList.add('listening');};
 const done=()=>{if(id===token){speaking=null;showSound('');}};
 const fail=()=>{if(id!==token)return;done();toast('Audio is unavailable. Check the volume or try a different voice in Settings.');};
 let triedFile=false,triedSpeech=false;
 function file(){
   if(id!==token)return;
   if(triedFile)return fail();
   triedFile=true;player.src='audio/'+w.id+suffix+'.wav';
   player.playbackRate=rate;player.preservesPitch=true;
   player.onended=done;
   player.play().then(active).catch(()=>{if(id===token)device();});
 }
 function device(){
   if(id!==token)return;
   if(triedSpeech||!synth||!window.SpeechSynthesisUtterance)return file();
   triedSpeech=true;
   const u=new SpeechSynthesisUtterance(narration);speaking=u;
   u.lang=voice?.lang||'en-US';if(voice)u.voice=voice;
   u.rate=kind==='slow'?.58:state.settings.rate;
   let started=false;
   u.onstart=()=>{started=true;active();};u.onend=done;
   u.onerror=()=>{if(speaking===u)file();};
   try{synth.resume();synth.speak(u);}catch{file();return;}
   setTimeout(()=>{if(id===token&&!started&&speaking===u&&!triedFile){speaking=null;synth.cancel();file();}},3000);
 }
 if(voice)device();else file();
}
const optionList=(options,chosen)=>Object.entries(options).map(([id,label])=>`<option value="${id}" ${String(chosen)===id?'selected':''}>${label}</option>`).join('');
function week(){
 const start=C.addDays(day,-((new Date(day+'T12:00:00').getDay()+6)%7));
 const dates=new Set(state.history.map(x=>x.date));
 return `<div class="week">${Array.from({length:7},(_,i)=>{
 const d=C.addDays(start,i);return `<div class="${day===d?'today ':''}${dates.has(d)?'done':''}" aria-label="${dateText(d)} ${dates.has(d)?'practiced':''}"><b>${'MTWTFSS'[i]}</b><span>${dates.has(d)?icon('check'):Number(d.slice(-2))}</span></div>`;}).join('')}</div>`;
}
const art=kind=>`<span class="spot ${kind}" aria-hidden="true"></span>`;
const plural=(n,unit='word')=>n+' '+unit+(n===1?'':'s');
const goalButton=()=>`<button class="goalEdit" data-edit>${icon('target')}<span>Daily goal <b>${plural(state.settings.goal)}</b></span>${icon('pen')}</button>`;
function sidebar(){
 const a=stats(),goal=state.settings.goal,s=state.session,test=page==='test';
 const scored=(test?s?.results.slice(0,s.base):s?.results)||[];
 const hits=scored.filter(r=>r.correct&&!r.assisted).length;
 const total=scored.length;
 const percent=Math.min(100,100*a.today/goal);
 const paused=state.paused?.phase!=='complete'&&state.paused;
 return `<aside>
 <section class="card daily">
 <div class="goal"><div><span class="eyeline">${test?'Test score':'Today’s goal'}</span>
 <div class="total">${test?hits:a.today}<span> / ${test?s.base:goal}</span></div>
 <small>${test?(total?'Correct on the first try':'No attempts yet'):percent===100?'Goal reached!':'Words practiced'}</small></div>
 ${art(test?'trophy':'honey')}</div>
 <div class="track"><i style="width:${test?(total?hits/total*100:0):percent}%"></i></div>
 ${test?`<p class="testNote">No hints. Missed words come back until you spell them all. Your first answer sets your score.</p>`:week()}</section>
 <a class="card invitation ${test?'study':'challenge'}" href="${test?'#practice':'#test'}">
 <div><span class="eyeline">${test?'Practice mode':'Test mode'}</span>
 <h2>${paused?(test?'Resume practice':'Resume test'):(test?'Keep learning':'Test yourself')}</h2>
 <p>${test?'Get hints and retries.':'No spelling hints.'}</p>
 <span class="launch">${icon('play')}${paused?'Resume':test?'Practice':'Set up test'}</span></div>${art(test?'book':'trophy')}</a>
 <a class="mastery" href="#progress"><div><span class="eyeline">Mastered</span><div class="total">${a.mastered}<span> / ${a.total}</span></div>
 <div class="track"><i style="width:${100*a.mastered/a.total}%"></i></div></div>${art('flowers')}</a></aside>`;
}
function audioPanel(){
 return `<section class="banner"><div class="bannerCopy"><button type="button" class="listen" data-audio="word">${icon('sound')}<span>Hear word</span><span class="wave" aria-hidden="true">${[9,18,27,14,22,11,6].map((h,i)=>`<i style="height:${h}px;animation-delay:-${i*.13}s"></i>`).join('')}</span></button>
 <div class="helpers"><button data-audio="slow">${icon('slow')}Slower</button><button data-audio="sentence">${icon('example')}Sentence</button></div></div></section>`;
}
function roundHeader(s){
 const retry=s.index>=s.base,length=retry?s.queue.length-s.base:s.base,n=retry?s.index-s.base:s.index;
 return `<div class="roundHead"><b>${retry?'Retry':'Word'} ${n+1} <span>of ${length}</span></b>
 <div class="track" role="progressbar" aria-label="Words completed" aria-valuemin="0" aria-valuemax="${length}" aria-valuenow="${n}"><i style="width:${n/length*100}%"></i></div>
 <span class="score"><span class="yep">${icon('check')}${s.results.filter(x=>x.correct&&!x.assisted).length}</span><span class="nope">${icon('close')}${s.results.filter(x=>!x.correct).length}</span></span></div>`;
}
function heading(title,action=''){
 return `<div class="heading"><div><div class="dateline">${icon('calendar')}${dateText(day,{weekday:'long',month:'long',day:'numeric'})}</div><h1>${title}<svg aria-hidden="true" viewBox="0 0 40 40"><path d="m8 19 4-13m5 19 13-12m-8 20 12-1" stroke="#f6a61c" stroke-width="5" stroke-linecap="round"/></svg></h1></div>${action}</div>`;
}
function practice(){
 const test=page==='test';
 switchSession(test);
 if(!state.session&&!test)newRound();
 const s=state.session,a=stats();
 if(!s)return setupTest(a);
 const title=s.phase==='complete'?(test?'Test results':'Round complete'):modes[s.mode];
 const body=s.phase==='complete'?complete(s):roundHeader(s)+(s.phase==='feedback'?feedback(s):question(s));
 const tricky=s.mode==='tricky'?'<button class="trickyBtn" data-mode="daily">Daily practice</button>':a.tricky?`<button class="trickyBtn" data-mode="tricky">${icon('repeat')}Tricky words · ${a.tricky}</button>`:'';
 const endTest=s.phase==='answer'?'<button class="goalEdit" id="endTest">End test</button>':'';
 return `${heading(title,test?endTest:`<div class="headActions">${tricky}${goalButton()}</div>`)}
 <div class="layout"><article class="card exercise">${body}<span class="sr" id="audioState" role="status"></span></article>${sidebar()}</div>`;
}
function setupTest(a){
 const recent=state.tests.at(-1),lastMisses=recent?.misses.length;
 const options={all:'All 300 words'};
 if(a.seen)options.studied='Studied words ('+a.seen+')';
 if(lastMisses)options.missed='Last test mistakes ('+lastMisses+')';
 const initial='all';
 const limit=words.length;
 return `${heading('Test mode')}
 <div class="layout"><article class="card testSetup">
 <div class="testHero">${art('trophy')}<div><span class="eyeline">First tries count</span><h2>Ready to test yourself?</h2><p>Listen and spell without hints. You can replay the audio. If you miss a word, you’ll see it right away and type it correctly.</p></div></div>
 <form id="startTest">
 <label for="scope">What would you like to test?</label><select id="scope">${optionList(options,initial)}</select>
 <label for="testSize">Number of words</label><input required id="testSize" type="number" min="1" max="${limit}" value="${limit}" inputmode="numeric">
 <div class="actions"><small id="testLimit">${plural(limit)} available</small><button type="submit" class="primary">${icon('cup')}Start test</button></div>
 </form></article><aside><section class="card daily"><span class="eyeline">Last test</span>${recent?`<div class="total">${recent.total-recent.misses.length}<span> / ${recent.total}</span></div><p>${dateText(recent.date)} · ${recent.misses.length} missed</p><a class="launch" href="#progress">See progress</a>`:'<h2>Your first score will appear here.</h2>'}</section>
 <a class="card invitation study" href="#practice"><div><span class="eyeline">Practice mode</span><h2>Keep learning</h2><p>Use hints and try again.</p><span class="launch">Practice</span></div>${art('book')}</a></aside></div>`;
}
function testPool(){
 const v=$('#scope').value;
 if(v==='missed')return state.tests.at(-1).misses.map(id=>lookup[id]);
 return v==='studied'?words.filter(w=>state.records[w.id]):words;
}
function meaning(w,bank=false){
 const label=bank?'Hear definition of '+escape(w.word):'Hear definition';
 return `<div class="meaning"><p>${escape(w.definition)}</p>
 <button type="button" class="mini" ${bank?'data-id="'+w.id+'"':''} data-audio="definition" aria-label="${label}" title="Hear definition">${icon('sound')}</button></div>`;
}
function question(s){
 const w=lookup[s.queue[s.index].id],hint=s.assisted?`<p class="hint">Starts with <b>${escape(w.word[0].toUpperCase())}</b> · ${w.word.replace(/[- ]/g,'').length} letters</p>`:'';
 return `${audioPanel()}<form id="spell"><div class="labelLine"><label for="answer">Spell the word</label>${s.mode==='test'?'<span class="badge">No hints</span>': `<div class="clues"><button type="button" class="link" id="meaning" aria-expanded="false" aria-controls="meaningPanel">${icon('words')}Meaning</button><button type="button" class="link" id="hint">${icon('hint')}Hint</button></div>`}</div>
 ${s.mode==='test'?'':`<div id="meaningPanel" hidden>${meaning(w)}</div>`}
 ${hint}<input id="answer" placeholder="Type what you hear…" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" maxlength="100" required>
 <div class="actions"><button type="button" class="link" id="pass">${s.mode==='test'?'Pass this word':'Show me the answer'}</button><button class="primary" type="submit">${icon('check')}${s.mode==='test'?'Submit answer':'Check spelling'}</button></div></form>`;
}


// Align both spellings so one missing letter doesn't shift every highlight.
function compare(word,attempt){
 const a=C.normalize(attempt),b=C.normalize(word);
 const d=Array.from({length:a.length+1},(_,i)=>Array.from({length:b.length+1},(_,j)=>i+j));
 for(let i=1;i<=a.length;i++)for(let j=1;j<=b.length;j++)
  d[i][j]=Math.min(d[i-1][j]+1,d[i][j-1]+1,d[i-1][j-1]+Number(a[i-1]!==b[j-1]));
 let i=a.length,j=b.length,x='',y='';
 const paint=(ch,bad)=>bad?'<mark>'+escape(ch===' '?'␣':ch)+'</mark>':escape(ch);
 while(i||j){
  const bad=a[i-1]!==b[j-1];
  if(i&&j&&d[i][j]===d[i-1][j-1]+Number(bad)){
   x=paint(word[--j],bad)+x;y=paint(a[--i],bad)+y;
  }else if(j&&d[i][j]===d[i][j-1]+1)x=paint(word[--j],true)+x;
  else y=paint(a[--i],true)+y;
 }
 return [x,y];
}
function feedback(s){
 const r=s.results.at(-1),w=lookup[r.id],ok=r.correct&&!r.assisted;
 const [right,attempt]=compare(w.word,r.answer);
 const rec=state.records[w.id];
 const message=ok?(rec.stage>=4?'Mastered!':'That’s right!'):r.correct?'You got it with a hint.':'Correct spelling';
 return `<div class="feedback ${ok?'success':'review'}">
 <h2>${icon(ok?'check':'hint')}${message}</h2>
 <div class="correctWord">${r.answer?right:escape(w.word)}</div>
 ${!r.correct&&r.answer?`<p class="attempt">You typed <strong>${attempt}</strong></p>`:''}
 ${meaning(w)}
 <p class="sentence">${escape(w.sentence)}</p>
 <div class="row"><button data-audio="word">${icon('sound')}Hear again</button><button data-audio="sentence">${icon('example')}Sentence</button></div></div>
 ${!r.correct?`<form id="copy"><label for="correction">Type the word correctly to continue</label>
 <input id="correction" maxlength="100" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" required><p role="status" id="copyNote">Type each letter yourself. Your first answer stays on record.</p>
 <button class="primary" id="copyContinue" type="submit" disabled>Continue</button></form>`:
 `<div class="actions"><span>${ok?'Next review on '+dateText(rec.due):'Next time, try without a hint.'}</span><button class="primary" id="next">${s.index===s.queue.length-1?'See results':'Next word'}</button></div>`}`;
}
function complete(s){
 const initial=s.results.slice(0,s.base),hits=initial.filter(x=>x.correct&&!x.assisted).length;
 const retries=s.results.slice(s.base).filter(x=>x.correct&&!x.assisted).length;
 const cleared=new Set(s.results.filter(x=>x.correct).map(x=>x.id));
 const open=s.mode==='test'?initial.some(x=>!cleared.has(x.id)):hits<s.base;
 return `<div class="summary"><b>${icon('cup')} ${hits} / ${s.base} correct on the first try</b>
 <p>${hits===s.base?'You spelled every word without a hint!':s.mode==='test'?(open?'Some missed words still need practice.':'You then spelled every missed word correctly.'):retries?'You remembered '+retries+' more on the second try.':'Missed words are saved for your next review.'}</p></div>
 <div class="row endButtons">${s.mode==='test'?'<button class="primary" id="again">New test</button>':'<button class="primary" data-mode="daily">Another round</button>'}${open?(s.mode==='test'?'<button id="retest">Retest missed words</button>':'<button data-mode="tricky">Review tricky words</button>'):''}</div>
${initial.map(x=>`<div class="result"><button class="mini" data-id="${x.id}" aria-label="Hear ${escape(lookup[x.id].word)}">${icon('sound')}</button><div><strong>${escape(lookup[x.id].word)}</strong><p class="resultMeaning">${escape(lookup[x.id].definition)}</p>${x.correct?'':'<small>'+escape(x.answer?'You typed '+x.answer:'Passed')+'</small>'}</div><span class="badge ${x.correct&&!x.assisted?'mastered':'tricky'}">${x.correct?x.assisted?'Hint used':'Correct':'Review'}</span></div>`).join('')}`;
}
function answer(pass=false){
 const s=state.session;if(s.phase!=='answer')return;
 const typed=pass?'':$('#answer').value.trim();
 if(!pass&&!typed){$('#answer').focus();return;}
 stop();const result=C.submit(state,words,typed);
 if(s.mode==='test'&&result.correct){advance('',true);return;}
 if(!pass)chime(result.correct);
 save();render();revealTask();
}
function advance(copy='',withChime=false){
 if(!C.advance(state,words,copy))return;
 const s=state.session;stop();save();render();revealTask();
 const nextWord=()=>{if(s.phase==='answer')play(lookup[s.queue[s.index].id],'word',$('.listen'));};
 if(withChime)chime(true,nextWord);else nextWord();
}
function revealTask(){
 const el=$('.exercise');if(!el)return;
 if(el.getBoundingClientRect().top<0||($('#correction')&&innerWidth<=600))el.scrollIntoView({block:'start'});
 if($('#correction'))$('#correction').focus({preventScroll:true});
 else if(innerWidth>700)($('#answer')||$('#next'))?.focus({preventScroll:true});
}
function bank(){
 return `${heading("Word bank",goalButton())}
 <div class="filters"><input type="search" id="search" value="${escape(search)}" placeholder="Search 300 words" aria-label="Find a word">
 <select id="status" aria-label="Filter by progress">${optionList({all:'All stages',...labels},filter)}</select></div>
 <p id="found" role="status"></p><section id="bank"></section>`;
}
function updateBank(){
 const pool=[...words].sort((a,b)=>a.word.localeCompare(b.word,'en'));
 const found=pool.filter(w=>(filter==='all'||filter===C.status(state.records[w.id]))&&C.normalize(w.word).includes(C.normalize(search)));
 $('#found').textContent=found.length+' of '+pool.length+' words';
 $('#bank').innerHTML=found.map(w=>{
 const r=state.records[w.id],st=C.status(r);
 return `<section class="card word"><div class="row"><h2>${escape(w.word)}</h2><button class="mini" data-id="${w.id}" aria-label="Hear ${escape(w.word)}">${icon('sound')}</button></div>
 <span class="badge ${st}">${labels[st]}</span>
 ${meaning(w,true)}
 <details><summary>Example &amp; practice history</summary><p>${escape(w.sentence)}</p>
 <button class="link" data-id="${w.id}" data-audio="sentence">${icon('example')}Hear sentence</button>
 <p>${r?`${r.correct} unassisted successes in ${r.attempts} tries. ${r.due<=day?'Review due now.':'Next review on '+dateText(r.due)+'.'}`:'Ready for a first try.'}</p></details></section>`;
 }).join('')||'<p>No matches. Try a different word or stage.</p>';
}
function progress(){
 const a=stats(),days=new Map();
 for(const x of state.history){if(!days.has(x.date))days.set(x.date,[]);days.get(x.date).push(x);}
 const attempts=state.history.length,hits=state.history.filter(x=>x.correct&&!x.assisted).length;
 const items=[['Mastered',a.mastered+' / '+a.total],['Seen',a.seen+' / '+a.total],['Due for review',a.due]];
 return `${heading("Your progress",goalButton())}
 <div class="stats">${items.map(([k,v])=>`<div class="card"><span>${k}</span><h2>${v}</h2></div>`).join('')}</div>
 ${state.tests.length?`<section class="card report"><h2>Test results</h2><p>Scores use the first attempt only.</p>${state.tests.slice().reverse().map(t=>`<details class="journal"><summary>${dateText(t.date)} · ${t.total-t.misses.length}/${t.total} correct · ${Math.round(100*(1-t.misses.length/t.total))}%</summary><p>${t.misses.length?'Review '+t.misses.map(id=>escape(lookup[id].word)).join(', '):'Every word correct!'}</p></details>`).join('')}</section>`:''}
 <section class="card report"><h2>How words become mastered</h2><p>Spell a word without a hint on four scheduled days. After the first success it comes back in 1 day, then 3 days, then 7. Mastered words return after 14 days and then every 30 days. A miss or a hint starts a fresh review tomorrow.</p></section>
 <section class="card report"><h2>Practice history</h2><p>All attempts · ${attempts?Math.round(hits*100/attempts)+'% correct without hints across '+attempts+(attempts===1?' attempt':' attempts'):'No attempts yet'}</p>
 ${[...days].sort(([a],[b])=>b.localeCompare(a)).map(([date,results])=>{
 const correct=results.filter(x=>x.correct&&!x.assisted).length;
 const count=new Set(results.map(x=>x.id)).size;
 return `<details class="journal"><summary>${dateText(date,{month:'short',day:'numeric',year:'numeric'})} · ${count} ${count===1?'word':'words'} · ${correct}/${results.length} correct</summary>
 ${results.map(x=>`<div class="result"><button class="mini" data-id="${x.id}" aria-label="Hear ${escape(lookup[x.id].word)}">${icon('sound')}</button><div><strong>${escape(lookup[x.id].word)}</strong><small>${(x.mode==='test'?'Test · ':'Practice · ')+escape(x.answer||'Passed')}</small></div><span class="badge ${x.correct&&!x.assisted?'mastered':'tricky'}">${x.assisted?'Hint used':x.correct?'Correct':'Missed'}</span></div>`).join('')}</details>`;
 }).join('')||'<a class="primary" href="#practice">Try your first word</a>'}</section>`;
}
function settings(){
 return `<div class="heading"><h1>Settings</h1><a href="#practice">Back to practice</a></div>
 <div class="settings"><section class="card report"><h2>Practice preferences</h2>
 ${goalButton()}
 <label for="voice">English voice</label><select id="voice"></select>
 <label for="rate">Reading speed</label><select id="rate">${optionList({'0.65':'Gentle','0.85':'Regular','1':'Quick'},state.settings.rate)}</select>
 <button id="sample">${icon('sound')}Try this voice</button>
 <label for="effects">Answer sounds</label>
 <select id="effects">${optionList({on:'On · Play a sound after each answer',off:'Off · Words and sentences only'},state.settings.effects?'on':'off')}</select>
 <p>Studio voice uses included US English audio. Device voices depend on your browser. Check unfamiliar names and rare pronunciations with your bee organizer.</p></section>
 <section class="card report"><h2>Keep your practice safe</h2><p>Answers save in this browser on this device. Download a backup before clearing browser data or changing devices. Restore it on the new device to continue.</p>
 <div class="row"><button id="export" class="primary">Save backup</button><button id="import">Restore backup</button></div>
 <input hidden type="file" id="file" accept=".json,application/json">
 ${storageOK?'':'<button id="recovery">Download recovery data</button>'}
 <h2>Spelling rules</h2><p>Capital letters and accents are optional. Keep spaces and hyphens. After a missed word, copy it once, then try it again from memory. Copies don’t count toward your score.</p>
 <h2>Competition words</h2><p>All 300 words are practiced together. Practice includes hints and retries. Tests count only first attempts, even after you correct a miss.</p></section></div>`;
}
function download(text){
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text],{type:'application/json'}));
 a.download='spell-and-bloom-'+C.day()+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000);
}
async function restore(file){
 if(!file)return;
 try{
 if(file.size>20*1024*1024)throw Error();
 const next=C.validate(JSON.parse(await file.text()),words);
 confirmAction('Restore this backup?',next.history.length+' attempts will replace this browser’s practice record. Save a backup first if you want to keep the current record.','Restore',()=>{
 state=next;storageOK=true;$('#warning').hidden=true;$('#saveStatus').textContent='Saved on this device';rollover();save();render();toast('Practice restored.');});
 }catch{toast('This file is not a valid backup. Your record is unchanged.');}
}
function render(){
 page=location.hash.slice(1);
 if(!['words','progress','settings','test'].includes(page))page='practice';
 if(C.needsCopy(state.session)&&['test','practice'].includes(page)&&((page==='test')!==(state.session.mode==='test'))){
  page=state.session.mode==='test'?'test':'practice';
  history.replaceState(null,'','#'+page);
  toast('Finish the correction before you switch modes.');
 }
 for(const a of document.querySelectorAll('[data-nav]')){
 if(page===a.dataset.nav)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');}
 const streak=C.streak(state.history,day);
 $('#streak').innerHTML=icon('fire')+streak+' day streak';
 $('#main').innerHTML=({practice,test:practice,words:bank,progress,settings})[page]();
 if(page==='words')updateBank();
 if(page==='settings')voiceChoices();
}
function go(target){if(location.hash==='#'+target)render();else location.hash=target;}
window.addEventListener('hashchange',()=>{stop();render();window.scrollTo(0,0);});
document.addEventListener('click',event=>{
 const b=event.target.closest('button');if(!b)return;
 const {id,audio,mode}=b.dataset;
 if(b.hasAttribute('data-edit'))return editGoal();
 if(b.dataset.goal){$('#goal').value=b.dataset.goal;return;}
 if(b.dataset.step){$('#goal').value=Math.max(1,Math.min(300,(Number($('#goal').value)||0)+Number(b.dataset.step)));return;}
 if(mode)return changeRound(mode);
 if(id)return play(lookup[id],audio||'word',b);
 const s=state.session;
 if(audio){play(lookup[s.queue[s.index].id],audio,b);if(innerWidth>700)$('#answer')?.focus({preventScroll:true});return;}
 switch(b.id){
 case 'cancelGoal':$('#goalDialog').close();break;
 case 'endTest':confirmAction('End this test?',s.results.length?'Only the answers you submitted will count toward this score.':'You haven’t submitted any answers. No score will be recorded.','End test',()=>{
  stop();
  C.endTest(state);
  save();render();
 });break;
 case 'again':state.session=null;save();render();window.scrollTo(0,0);break;
 case 'retest':{const pool=state.tests.at(-1).misses.map(id=>lookup[id]);newRound('test',pool,pool.length);render();revealTask();play(lookup[state.session.queue[0].id],'word',$('.listen'));break;}
 case 'meaning':{
  const panel=$('#meaningPanel');
  panel.hidden=!panel.hidden;
  b.setAttribute('aria-expanded',String(!panel.hidden));
  break;
 }
 case 'hint':{
  const text=$('#answer').value,showMeaning=!$('#meaningPanel').hidden;
  s.assisted=true;save();render();
  if(showMeaning){$('#meaningPanel').hidden=false;$('#meaning').setAttribute('aria-expanded','true');}
  $('#answer').value=text;$('#answer').focus();break;
 }
 case 'pass':answer(true);break;
 case 'next':advance();break;
 case 'sample':play(words[19],'word',b);break;
 case 'export':download(JSON.stringify(state));break;
 case 'import':$('#file').click();break;
 case 'recovery':try{download(localStorage.getItem(key)||'{}');}catch{toast('This browser cannot access saved data.');}break;
 }
});
document.addEventListener('submit',event=>{
 if(event.target.id==='goalForm'){event.preventDefault();saveGoal();}
 if(event.target.id==='startTest'){
  event.preventDefault();const pool=testPool(),size=$('#testSize').valueAsNumber;
  if(!C.validGoal(size)||size>pool.length)return;
  newRound('test',pool,size);render();revealTask();play(lookup[state.session.queue[0].id],'word',$('.listen'));
 }
 if(event.target.id==='spell'){event.preventDefault();answer();}
 if(event.target.id==='copy'){event.preventDefault();advance($('#correction').value,true);}
});
document.addEventListener('keydown',event=>{
 if(event.key!=='Enter'||event.isComposing)return;
 if(event.repeat&&['answer','correction','next'].includes(event.target.id)){event.preventDefault();return;}
 if(event.target.id==='correction'&&$('#copyContinue').disabled&&event.target.value.trim()){
  event.preventDefault();chime(false);
 }
});
for(const type of ['paste','drop'])document.addEventListener(type,e=>{
 if(e.target.id==='correction'){e.preventDefault();$('#copyNote').textContent='Type it yourself to help you remember.';}
});
document.addEventListener('input',event=>{
 if(event.target.id==='search'){search=event.target.value;updateBank();}
 if(event.target.id==='correction'){
  const input=event.target,word=lookup[state.session.results.at(-1).id].word;
  const value=C.normalize(input.value),target=C.normalize(word),done=value===target;
  $('#copyContinue').disabled=!done;
  $('#copyNote').textContent=done?'Correct! Press Enter or Continue.':target.startsWith(value)?'Keep going. Match the word above.':'Check the highlighted spelling and try again.';
  input.classList.toggle('matched',done);input.setAttribute('aria-invalid',String(!target.startsWith(value)));
 }
});
document.addEventListener('change',event=>{
 const el=event.target,v=el.value;
 if(el.id==='effects'){state.settings.effects=v==='on';save();stop();}
 if(el.id==='scope'){const n=testPool().length;$('#testSize').max=n;$('#testSize').value=n;$('#testLimit').textContent=plural(n)+' available';}
 if(el.id==='status'){filter=v;updateBank();}
 if(el.id==='file'){restore(el.files[0]);el.value='';}
 if(el.id==='voice'||el.id==='rate'){stop();state.settings[el.id]=el.id==='rate'?Number(v):v;save();}
});
document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();else if(day!==C.day()){rollover();render();}});
window.addEventListener('storage',event=>{
 if(event.key===key&&event.newValue)try{state=C.validate(JSON.parse(event.newValue),words);stop();rollover();render();}catch{warn('Changes in another tab could not be loaded. Please save a backup.');}
});
rollover();render();
})();
