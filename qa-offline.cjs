const fs=require('fs'),vm=require('vm'),assert=require('assert'),path=require('path');
const name=fs.readdirSync(__dirname).find(x=>x.endsWith('.html'));
const html=fs.readFileSync(path.join(__dirname,name),'utf8');
const script=html.match(/<script>([\s\S]*?)<\/script>/)[1];
class E{
 constructor(tag="div"){this.tagName=tag.toUpperCase();this.children=[];this.style={};this.textContent="";this.className="";this.hidden=false;this.disabled=false;this.dataset={};this.attributes={};this.value="";this.options=[];this.events={};this.classList={add:(s)=>{this.className=[...new Set((this.className+" "+s).trim().split(/\s+/))].join(" ")}}}
 append(...n){this.children.push(...n)}
 replaceChildren(...n){this.children=n.slice()}
 setAttribute(k,v){this.attributes[k]=String(v)}
 getAttribute(k){return this.attributes[k]??null}
 get selectedOptions(){return this.options.filter(o=>String(o.value)===String(this.value))}
 addEventListener(k,f){(this.events[k]??=[]).push(f)}
 focus(){}
 click(){if(!this.disabled){if(this.onclick)this.onclick();for(const f of this.events.click??[])f({})}}
}
const ids={};for(const m of html.matchAll(/<([a-z0-9]+)\b([^>]*?)\bid="([^"]+)"([^>]*?)>/g)){const x=new E(m[1]);const a=m[2]+" "+m[4];x.hidden=/\bhidden\b/.test(a);x.value=(a.match(/\bvalue="([^"]*)"/)||[])[1]||"";ids[m[3]]=x}
for(const m of html.matchAll(/<select id="([^"]+)"[^>]*>([\s\S]*?)<\/select>/g)){const e=ids[m[1]];e.options=[...m[2].matchAll(/<option value="([^"]+)"([^>]*)>/g)].map(o=>({value:o[1],disabled:false,selected:/\bselected\b/.test(o[2])}));e.value=(e.options.find(o=>o.selected)||e.options[0]).value}
let now=10000,timerId=0;let timers={};let keyed={};
const doc={getElementById:(id)=>{assert(ids[id],id);return ids[id]},createElement:(tag)=>new E(tag),addEventListener:(k,fn)=>keyed[k]=fn};
const context=vm.createContext({document:doc,window:{scrollTo(){}},performance:{now:()=>now},setInterval:(cb)=>{timers[++timerId]=cb;return timerId},clearInterval:(id)=>delete timers[id],alert:(m)=>{throw Error(m)},confirm:()=>true,console});
vm.runInContext(script,context,{filename:name});
const run=x=>vm.runInContext(x,context);
const click=id=>ids[id].click();
assert.equal(run('BANK.length'),48);assert.equal(ids.bankCount.textContent,'48');
for(const c of ['乐理','乐器','音乐常识'])assert.equal(run(`BANK.filter(q=>q[0]===${JSON.stringify(c)}).length`),16);
assert.equal(run('BANK.every(q=>q.length===5&&q[2].length===4&&new Set(q[2]).size===4&&q[3]>=0&&q[3]<4)'),true);
assert.equal(run('new Set(BANK.map(q=>q[1])).size'),48);
ids.event.value="年会知识赛"; ids.p1.value="试测甲";ids.rounds.value="5";click('start');
assert.equal(ids.eventName.textContent,"年会知识赛");assert(!ids.game.hidden&&!ids.questionPanel.hidden);
for(let i=0;i<5;i++){now+=2000;let correct=run('S.correctChoice');ids.answers.children[i===2?(correct+1)%4:correct].click();assert(!ids.feedback.hidden);assert.equal(ids.answers.children.filter(x=>x.className.includes("correct")).length,1);let length=run('S.history.length');ids.answers.children[correct].click();assert.equal(run('S.history.length'),length);click('next')}
assert(!ids.result.hidden);assert.equal(run('S.players[0].done'),5);assert.equal(run('S.players[0].correct'),4);assert.equal(run('S.players[0].score'),580);assert.equal(ids.history.children.length,5);click('again');assert.equal(run('S.history.length'),0);click('leave');assert(!ids.setup.hidden);
console.log("PASS: solo scoring, explanation, double-answer lock, result, replay, quit");
click('duelMode');ids.category.value='乐理';ids.category.onchange();assert(ids.rounds.options.find(o=>o.value==="10").disabled);ids.rounds.value='8';ids.p2.value='试测乙';click('start');assert.equal(run('S.queue.length'),16);assert.equal(run('new Set(S.queue.map(o=>o.q[1])).size'),16);
for(let i=0;i<16;i++){assert(!ids.handoff.hidden&&ids.questionPanel.hidden);assert.equal(Object.keys(timers).length,0);click('ready');assert(!ids.questionPanel.hidden);now+=2000;let c=run('S.correctChoice');ids.answers.children[i%2===0?c:(c+1)%4].click();click('next')}
assert.equal(run('S.players[0].done'),8);assert.equal(run('S.players[1].done'),8);assert.equal(run('S.players[0].correct'),8);assert.equal(run('S.players[1].correct'),0);assert(ids.resultTitle.textContent.includes('试测甲'));assert.equal(ids.history.children.length,16);
console.log("PASS: fair turn count, duplicate-free draw, handoff paused timer, correct winner, category bounds");
click('back');click('soloMode');ids.rounds.value='5';ids.time.value='15';click('start');now+=15100;for(const cb of Object.values(timers))cb();assert(ids.feedback.children[0].textContent.includes('时间到'));assert.equal(run('S.players[0].score'),0);click('next');let c=run('S.correctChoice');keyed.keydown({key:String(c+1),preventDefault(){}});assert.equal(run('S.players[0].correct'),1);
console.log('PASS: timeout, keyboard shortcut, exact score');
