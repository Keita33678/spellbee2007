'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const words = require('../dist/words.js');
const C = require('../dist/core.js');
const read = file => fs.readFileSync(path.join(__dirname, '../dist', file));
new vm.Script(read('app.js').toString());
for (const file of ['index.html','styles.css','icon.svg','Nunito.ttf','meadow.png','art.png','Fredoka.ttf']) assert.ok(read(file).length > 100);
assert.equal(words.length, 300);
assert.equal(new Set(words.map(w=>w.id)).size,300);
assert.equal(new Set(words.map(w=>C.normalize(w.word))).size,300);
assert.equal(new Set(words.map(w=>w.definition)).size,300);
for (const w of words) {
  assert.ok(C.normalize(w.sentence).includes(C.normalize(w.word)), w.word);
  assert.ok(w.definition?.trim().length>8 && w.definition.endsWith('.'), w.word+' needs a definition');
  assert.ok(!C.normalize(w.definition).includes(C.normalize(w.word)), w.word+' is visible in its definition');
  for (const suffix of ['','-example','-definition']) {
    const name='audio/'+w.id+suffix+'.wav', buf=read(name);
    assert.equal(buf.toString('ascii',0,4),'RIFF',name);
    assert.equal(buf.toString('ascii',8,12),'WAVE',name);
    const start=buf.indexOf('data')+8;
    assert.ok(start>=44 && buf.length-start>=6000,name);
    let peak=0;
    for(let i=start;i<buf.length-1;i+=2) peak=Math.max(peak,Math.abs(buf.readInt16LE(i)));
    assert.ok(peak>1000,name+' contains no clear signal');
  }
}
console.log('300 distinct words with examples and definitions, 900 non-silent WAVs and static assets verified.');
assert.equal(C.normalize('  PIÑATA '),'pinata');
assert.notEqual(C.normalize('cul-de-sac'),C.normalize('cul de sac'));
assert.equal(C.normalize('Addis   Ababa'),'addis ababa');
const state=C.empty(), id=words[0].id;
assert.equal(state.settings.goal,100);
assert.equal(C.makeSession(words,state,'daily').base,100);
const day='2026-12-30';
const answer=(offset,correct,assisted=false)=>C.recordAnswer(state,id,correct?words[0].word:'oops',correct,assisted,C.addDays(day,offset));
answer(0,false);answer(0,true);
assert.equal(state.records[id].stage,0);
// The missed word waits until the 299 new words have had their turn.
assert.ok(!C.queue(words,state,'daily',C.addDays(day,1),299).some(x=>x.id===id));
assert.equal(C.queue(words,state,'daily',C.addDays(day,1),300).at(-1).id,id);
answer(1,true);answer(1,true);assert.equal(state.records[id].stage,1);
answer(2,true);answer(3,true);assert.equal(state.records[id].stage,2);
answer(5,true);answer(12,true);
assert.equal(C.status(state.records[id]),'mastered');
assert.equal(state.records[id].due,C.addDays(day,26));
answer(26,true,true);
assert.equal(C.status(state.records[id]),'tricky');
assert.equal(state.records[id].due,C.addDays(day,27));
state.session={mode:'daily',base:1,queue:[{id,retry:false},{id,retry:true}],index:0,phase:'feedback',results:[state.history.at(-1)],assisted:true,date:C.addDays(day,26)};
assert.deepEqual(C.validate(JSON.parse(JSON.stringify(state)),words),state);
assert.throws(()=>C.validate({...state,session:{...state.session,queue:[]}},words));
assert.throws(()=>C.validate({...state,records:{invalid:{}}},words));
for(const size of [1,7,19,150,299,300]){
 const s=C.empty();s.settings.goal=size;
 for(const w of words.slice(0,194))C.recordAnswer(s,w.id,w.word,true,false,day);
 for(const mode of ['daily','test']){
  const q=C.queue(words,s,mode,day);
  assert.equal(q.length,size);
  assert.equal(new Set(q.map(x=>x.id)).size,size);
 }
}
for(const mode of ['daily','test','tricky']){
 const s=C.empty();s.settings.goal=300;
 if(mode==='tricky')for(const w of words)C.recordAnswer(s,w.id,'',false,false,day);
 s.session=C.makeSession(words,s,mode,day);
 const q=s.session;
 assert.equal(q.base,300);
 for(let i=0;i<300;i++){
   const w=words.find(w=>w.id===q.queue[i].id);
   C.submit(s,words,'wrong',day);
   assert.equal(q.phase,'feedback');
   assert.equal(C.advance(s,words,'still wrong',day),false);
   assert.equal(q.index,i);
   assert.equal(C.advance(s,words,w.word,day),true);
   if(i===139)assert.deepEqual(C.validate(JSON.parse(JSON.stringify(s)),words),s);
 }
 assert.equal(q.queue.length,600);
 {
  for(const item of q.queue.slice(300)){
   const w=words.find(w=>w.id===item.id);
   C.submit(s,words,w.word,day);
   C.advance(s,words,'',day);
   assert.equal(s.records[item.id].stage,0);
  }
  assert.equal(q.phase,'complete');
 }
 if(mode==='test')assert.equal(s.tests[0].misses.length,300);
 assert.deepEqual(C.validate(JSON.parse(JSON.stringify(s)),words),s);
}
const cover=C.empty(),seen=new Set();
for(let n=0;n<3;n++){
 for(const {id} of C.queue(words,cover,'daily',C.addDays(day,n))){
  assert.ok(!seen.has(id),'repeated before all words were covered');
  seen.add(id);C.recordAnswer(cover,id,'',true,false,C.addDays(day,n));
 }
}
assert.equal(seen.size,300);
// A test repeats a missed word as often as needed, scoring the first try only.
const again=C.empty();again.session=C.makeSession(words.slice(0,2),again,'test',day,2);
const target=again.session.queue[0].id;
const spell=ok=>{const q=again.session,w=words.find(w=>w.id===q.queue[q.index].id);C.submit(again,words,ok?w.word:'no',day);C.advance(again,words,w.word,day);};
spell(false);spell(true);
for(let i=0;i<4;i++){spell(false);assert.equal(again.session.phase,'answer');assert.deepEqual(C.validate(JSON.parse(JSON.stringify(again)),words),again);}
const early=JSON.parse(JSON.stringify(again));C.endTest(early,day);
assert.equal(early.session.base,2);assert.deepEqual(early.tests[0].misses,[target]);
assert.deepEqual(C.validate(JSON.parse(JSON.stringify(early)),words),early);
spell(true);
assert.equal(again.session.phase,'complete');
assert.deepEqual(again.tests,[{date:day,total:2,misses:[target]}]);
const resize=C.empty();
resize.session=C.makeSession(words,resize,'daily',day);
const current=resize.session.queue[0].id;
C.submit(resize,words,'wrong',day);
C.advance(resize,words,words.find(w=>w.id===current).word,day);
C.resizeDaily(words,resize,300,day);
assert.equal(resize.session.base,300);
assert.equal(new Set(resize.session.queue.map(x=>x.id)).size,300);
assert.equal(resize.session.queue[300].id,current);
assert.deepEqual(C.validate(JSON.parse(JSON.stringify(resize)),words),resize);
for(const goal of [0,.5,-1,301,NaN])assert.throws(()=>C.resizeDaily(words,resize,goal));
const legacy={version:1,settings:{level:'advanced',goal:10,voice:'',rate:.85},records:state.records,history:state.history,session:null};
assert.deepEqual(C.validate(legacy,words).records,legacy.records);
assert.equal(C.validate(legacy,words).settings.goal,10);
console.log('Verified combined lists, goals up to 300, 600-turn restore, mandatory corrections, unchanged first scores, review scheduling and older backups.');
