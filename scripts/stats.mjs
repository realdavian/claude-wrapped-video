#!/usr/bin/env node
// Reads local Claude Code history (~/.claude*/) and Cowork sessions (in the Claude desktop app's folder) and returns one plain object. Zero dependencies, no network code.
// Only counts, dates, model/tool names and a short whitelist of one-word prompts ever leave this file: no prompt text, no project names.
import fs from 'node:fs';import os from 'node:os';import path from 'node:path';import readline from 'node:readline';
export const YEAR=2026;
// Holiday 2026 offer, from support.claude.com/en/articles/19096155: 2x usage from Dec 21 11am PT for accounts made before 10am PT that day; one reset for plans started before then, gone after Dec 24 11:59pm PT.
export const PROMO={start:new Date('2026-12-21T19:00:00Z'),cutoff:new Date('2026-12-21T18:00:00Z'),reset:new Date('2026-12-25T07:59:59Z')};
// Everyone on Pro, Max, Ultra or Team had the 2x, unless the account is newer than the offer. The reset goes by when the plan (or the Team seat) started, so an older account that subscribed during the offer has the 2x and no reset.
// Not included: the API, Bedrock and the like, and some Enterprise plans. The files can't tell the Enterprise plans apart, so those count as no.
// "A lot" in the holiday offer: twice a usual working day, every day of it. Hitting the weekly limit counts too.
export const OVER=2;
// what this person was offered; false whenever the local files do not prove it
export function offer(a){const paid=/^claude_(pro|max|ultra|team)$/.test(a?.organizationType||''),before=x=>!!x&&new Date(x)<PROMO.cutoff;return{double:paid&&before(a.accountCreatedAt),reset:paid&&before(a.subscriptionCreatedAt)}}
function account(){const h=os.homedir(),c=process.env.CLAUDE_CONFIG_DIR;for(const p of[c&&path.join(c,'.claude.json'),path.join(h,'.claude.json')].filter(Boolean))try{const a=JSON.parse(fs.readFileSync(p,'utf8')).oauthAccount;if(a)return a}catch{}return null}
// When this person began. One date can mislead (a new laptop, a second settings folder), so take the earliest of everything that is known. Without Claude Code's own date, nobody is called new.
function began(dirs,seen){const own=[];for(const p of new Set([path.join(os.homedir(),'.claude.json'),...dirs.map(d=>path.join(d,'.claude.json'))]))try{const j=JSON.parse(fs.readFileSync(p,'utf8'));for(const k of['firstStartTime','claudeCodeFirstTokenDate'])if(+new Date(j[k]||NaN))own.push(+new Date(j[k]))}catch{}return own.length?new Date(Math.min(...own,...seen.map(x=>+new Date(x)).filter(x=>x>0))):null}
const SAFE=['continue','yes','ok','okay','go','go on','go ahead','proceed','next','retry','try again','again','do it','fix it','keep going','sure','yep','thanks','commit','push','run it','undo','stop','wait','no','why','hi','hello'];
const day=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const sum=o=>Object.values(o).reduce((a,b)=>a+b,0),inc=(o,k,n=1)=>{o[k]=(o[k]||0)+n};
function roots(){const h=os.homedir(),r=new Set();if(process.env.CLAUDE_CONFIG_DIR)r.add(process.env.CLAUDE_CONFIG_DIR);else for(const d of fs.readdirSync(h))if(/^\.claude(-|$)/.test(d)&&fs.existsSync(path.join(h,d,'projects')))r.add(path.join(h,d));return[...r]}
function*walk(dir){let e;try{e=fs.readdirSync(dir,{withFileTypes:true})}catch{return}for(const x of e){const p=path.join(dir,x.name);if(x.isDirectory())yield*walk(p);else if(x.name.endsWith('.jsonl'))yield p}}
// Cowork keeps one folder per session, each with its own .claude/projects in Claude Code's format, plus audit.jsonl: a second copy of the same messages, read only when the first is missing
export const appDirs=()=>{const h=os.homedir(),l=process.env.LOCALAPPDATA,d=process.platform==='win32'?[path.join(process.env.APPDATA||path.join(h,'AppData','Roaming'),'Claude')]:process.platform==='darwin'?[path.join(h,'Library','Application Support','Claude')]:[path.join(process.env.XDG_CONFIG_HOME||path.join(h,'.config'),'Claude')];if(process.platform==='win32'&&l)try{for(const x of fs.readdirSync(path.join(l,'Packages')))if(/^Claude_/.test(x))d.push(path.join(l,'Packages',x,'LocalCache','Roaming','Claude'))}catch{}return d.filter(x=>fs.existsSync(x))};
function cowork(){const out=[],find=(d,n)=>{let e;try{e=fs.readdirSync(d,{withFileTypes:true})}catch{return}for(const x of e)if(x.isDirectory()){const p=path.join(d,x.name);if(x.name.startsWith('local_')){const f=[...walk(path.join(p,'.claude','projects'))],a=path.join(p,'audit.jsonl');if(f.length)out.push(...f);else if(fs.existsSync(a))out.push(a)}else if(n<3)find(p,n+1)}};for(const d of appDirs())find(path.join(d,'local-agent-mode-sessions'),0);return out}
// The desktop app's own usage meter covers every device. True if the weekly meter rose between a and b while this computer was quiet.
function meterRose(a,b){for(const d of appDirs())try{const s=JSON.parse(fs.readFileSync(path.join(d,'plan-usage-history.json'),'utf8')).samples.filter(x=>x.t>=+a&&x.t<=+b).sort((x,y)=>x.t-y.t);for(let i=1;i<s.length;i++)if(s[i].org===s[i-1].org&&(s[i].u?.sd||0)>(s[i-1].u?.sd||0))return true}catch{}return false}
// What a tool call was for. Claude does much of its reading and editing through Bash, so look at how the command starts. The command itself is never kept.
const LEAD=/^\s*(?:(?:cd|export|source|set)\b[^\n;&]*(?:&&|;|\n)\s*|[A-Z_]+=\S+\s+)*/,DOES_EDIT=/^(?:(?:cat|tee)\b[^\n|]*<<|(?:cat|tee)\s*>|sed -i|apply_patch|git (?:apply|commit)|python3? - <<|patch\b)/,DOES_READ=/^(?:cat|head|tail|ls|grep|rg|ugrep|find|sed -n|wc|stat|du|tree|jq|diff|git (?:log|diff|show|status|blame|grep))\b/;
export function use(n,i){if(/^(Edit|Write|MultiEdit|NotebookEdit)$/.test(n))return'edit';if(/^(Read|Grep|Glob)$/.test(n))return'read';if(n==='Agent'||n==='Task')return'agent';if(!/(^|__)bash$/i.test(n))return'other';const c=String(i?.command||'').replace(LEAD,'');return DOES_EDIT.test(c)?'edit':DOES_READ.test(c)?'read':'run'}
// Typed by the person: not Claude's own summaries, notifications, scripts that call Claude, or copies
const typedBy=o=>!(o.isMeta||o.isSidechain||o.isCompactSummary||o.isReplay||o.isSynthetic||o.textNotTyped||o.hostSaysNotTyped)&&['human',undefined].includes(o.origin?.kind)&&['human',undefined,null].includes(o.turnOrigin)&&o.promptSource!=='system'&&!/^sdk/.test(o.entrypoint||'');
async function*lines(f){try{for await(const l of readline.createInterface({input:fs.createReadStream(f),crlfDelay:Infinity}))yield l}catch{}}
// "You've hit your weekly limit · resets Dec 29 at 8pm (Zone)" -> when that window ends
export function resetTime(text,at){const m=/resets (?:([A-Z][a-z]{2}) (\d+),? (?:at )?)?(\d+)(?::(\d+))?(am|pm)/.exec(text);if(!m)return null;const h=(+m[3]%12)+(m[5]==='pm'?12:0),d=new Date(at);
  if(m[1]){const mo='JanFebMarAprMayJunJulAugSepOctNovDec'.indexOf(m[1])/3;d.setMonth(mo,+m[2]);d.setHours(h,+(m[4]||0),0,0);if(d<at)d.setFullYear(d.getFullYear()+1)}else{d.setHours(h,+(m[4]||0),0,0);if(d<=at)d.setDate(d.getDate()+1)}return d}
export async function stats(now=new Date()){
  const T=['input_tokens','output_tokens','cache_read_input_tokens','cache_creation_input_tokens'],msg=new Map(),raw={},tools=new Map(),turns=new Map(),limits=new Map(),seen=new Set(),tdays=new Set(),tprompts=[],hist=[],inHist=new Map(),from={};let cache={},firstLog=null,act={},last='',usage={},first='';
  for(const r of roots()){
    try{const c=JSON.parse(fs.readFileSync(path.join(r,'stats-cache.json'),'utf8'));for(const x of c.dailyModelTokens||[]){cache[x.date]??={};for(const[m,n]of Object.entries(x.tokensByModel))inc(cache[x.date],m,n)}for(const x of c.dailyActivity||[]){const a=act[x.date]??={m:0,t:0};a.m+=x.messageCount||0;a.t+=x.toolCallCount||0}
      for(const[m,u]of Object.entries(c.modelUsage||{}))inc(usage,m,(u.inputTokens||0)+(u.outputTokens||0)+(u.cacheReadInputTokens||0)+(u.cacheCreationInputTokens||0));if((c.lastComputedDate||'')>last)last=c.lastComputedDate;if(!first||c.firstSessionDate<first)first=c.firstSessionDate||first}catch{}
    for await(const l of lines(path.join(r,'history.jsonl'))){try{const o=JSON.parse(l);if(o.timestamp){const s=String(o.display||'');hist.push({t:new Date(o.timestamp),s});if(!inHist.has(o.sessionId))inHist.set(o.sessionId,new Set());inHist.get(o.sessionId).add(s.trim())}}catch{}}}
  {const logs=[];for(const r of roots())for(const f of walk(path.join(r,'projects')))logs.push([f,false]);for(const f of cowork())logs.push([f,true]);
    for(const[f,co]of logs){try{if(fs.statSync(f).mtimeMs<Date.UTC(YEAR,0,1)-864e5)continue}catch{continue}
      for await(const l of lines(f)){if(!l.includes('timestamp"'))continue;let o;try{o=JSON.parse(l)}catch{continue}if(!o||typeof o!=='object')continue;
        o.timestamp??=o._audit_timestamp;if(typeof o.timestamp!=='string')continue;const t=new Date(o.timestamp);if(t.getFullYear()!==YEAR)continue;
        if(o.type==='system'&&o.subtype==='turn_duration'){turns.set(o.uuid,o.durationMs||0);continue}
        if(o.type!=='user'&&o.type!=='assistant')continue;const d=day(t),m=o.message||{},c=m.content;
        if(o.type==='user'){if(!typedBy(o)||seen.has(o.uuid))continue;seen.add(o.uuid);const s=typeof c==='string'?c:Array.isArray(c)&&c.length&&c.every(x=>x.type==='text')?c.map(x=>x.text).join('\n'):'';if(s&&!s.startsWith('<')&&!s.startsWith('[Request interrupted')){tprompts.push({t,s,id:o.sessionId,app:o.entrypoint==='claude-desktop',co});tdays.add(d);const k=co?'cowork':o.entrypoint||'unknown',e=from[k]??={prompts:0,replies:0,first:d};e.prompts++}continue}
        if(o.isApiErrorMessage){const s=Array.isArray(c)&&c[0]?.text||'';const q=o.quotaLimits;if(/(hit|reached) your .*limit/.test(s)||q?.status==='rejected'){const k=q?.rateLimitType||'',weekly=k?k.startsWith('seven_day'):/week/.test(s),end=q?.resetsAt?new Date(q.resetsAt*1000):resetTime(s,t);limits.set(o.uuid,{t,s,weekly,end,whole:k?k==='seven_day':/hit your weekly limit/.test(s),paid:!!q?.overageStatus&&q.overageStatus!=='rejected'})}continue}
        if(!m.id||m.model==='<synthetic>')continue;tdays.add(d);if(!firstLog||t<firstLog)firstLog=t;if(!msg.has(m.id)){const e=from[co?'cowork':o.entrypoint||'unknown']??={prompts:0,replies:0,first:d};e.replies++;if(d<e.first)e.first=d}const u=m.usage||{},v=T.map(k=>u[k]||0),n=v[0]+v[1]+v[2]+v[3];if(!co&&last&&d<=last){raw[d]??={};inc(raw[d],m.model,n)}
        const old=msg.get(m.id);if(!old||n>=old.n)msg.set(m.id,{t,d,m:m.model||'unknown',v,n,co});
        if(Array.isArray(c))for(const b of c)if(b?.type==='tool_use'&&b.id&&!tools.has(b.id))tools.set(b.id,{t,d,n:b.name||'?',k:use(b.name||'',b.input),sub:!!o.isSidechain})}}}
  // tokens: counted once per message from the logs that survive; days whose logs were cleaned up are estimated from Claude Code's own daily cache
  const ded={},types=[0,0,0,0],models={},daily={};for(const x of msg.values()){if(!x.co){ded[x.d]??={};inc(ded[x.d],x.m,x.n)}inc(daily,x.d,x.n);inc(models,x.m,x.n);x.v.forEach((n,i)=>types[i]+=n)}
  const cdays=Object.keys(cache).filter(d=>d<=last&&d.startsWith(YEAR+'-'));
  // Does this computer's cache count each message once, or once per line? Compare it with the days that still have logs. On the one real computer checked it is exactly once; if no day agrees, scale by how much more it counts.
  const over1=cdays.filter(d=>ded[d]).map(d=>sum(cache[d])/(sum(ded[d])||1)).sort((a,b)=>a-b),R=!over1.length||over1.some(k=>Math.abs(k-1)<.02)?1:Math.max(1,over1[over1.length>>1]);let est=0;
  for(const d of cdays)for(const[m,n]of Object.entries(cache[d])){const e=Math.max(0,n/R-(ded[d]?.[m]||0));if(e<=n*.02)continue;est+=e;inc(models,m,e);inc(daily,d,e)}
  if(first&&new Date(first).getFullYear()===YEAR){const d0=cdays.sort()[0];for(const[m,n]of Object.entries(usage)){const dated=cdays.reduce((a,d)=>a+(cache[d][m]||0),0);if(n>dated&&(!dated||cache[d0]?.[m])){const e=(n-dated)/R;est+=e;inc(models,m,e)}}}
  const measured=types.reduce((a,b)=>a+b,0);
  // prompts: the terminal's history, plus those from anywhere else (desktop app, editors, Cowork), which only the logs have
  const once=new Set(),extra=tprompts.filter(x=>!once.has(+x.t+x.s)&&once.add(+x.t+x.s)).filter(x=>!inHist.has(x.id)||(x.app&&!inHist.get(x.id).has(x.s.trim()))),P=[...hist.filter(x=>x.t.getFullYear()===YEAR),...extra].sort((a,b)=>a.t-b.t);
  // the terminal shortens pasted text to a tag; elsewhere it arrives whole, so tagged blocks and anything over 20 lines count as pasted, not typed
  const own=x=>x.id===undefined?x.s:(q=>q.split('\n').length>20?'':q)(x.s.replace(/<([a-z_-]+)[^>]*>[\s\S]*?<\/\1>/g,'').trim());
  const typed=P.filter(x=>!x.s.startsWith('/')).map(x=>own(x).replace(/\[(Pasted|Image)[^\]]*\]/g,'').toLowerCase()),hours=Array(24).fill(0),short={};let words=0,please=0,thanks=0,wait=0;
  for(const x of P)hours[x.t.getHours()]++;
  for(const s of typed){const w=s.replace(/https?:\/\/\S+|[~/][\w./-]+/g,'').match(/[\p{L}']+/gu)||[];words+=w.length;if(/\b(please|pls|plz)\b/.test(s))please++;if(/\b(thanks|thank you|thx|ty)\b/.test(s))thanks++;if(w[0]==='wait')wait++;const k=s.trim().replace(/[.!?]+$/,'');if(SAFE.includes(k))inc(short,k)}
  const nights={};for(const x of P){const q=new Date(x.t-6*36e5);(nights[day(q)]??=[]).push(x.t)}
  let late=null,lk=-1;for(const v of Object.values(nights)){const t=v[v.length-1],q=new Date(t-6*36e5),k=q.getHours()*60+q.getMinutes();if(k>lk){lk=k;late=t}}
  let gap=null;for(let i=1;i<P.length;i++){const ms=P[i].t-P[i-1].t;if(!gap||ms>gap.ms)gap={ms,from:P[i-1].t,to:P[i].t}}
  const active=[...new Set([...P.map(x=>day(x.t)),...tdays,...Object.keys(act).filter(d=>d.startsWith(YEAR+'-')&&act[d].m>=10)])].sort();
  let streak=0,run=0,prev=0;for(const d of active){const t=Date.UTC(...d.split('-').map((x,i)=>i===1?x-1:+x));run=t-prev===864e5?run+1:1;streak=Math.max(streak,run);prev=t}
  const tn={},pm={},td={};for(const x of tools.values()){if(!x.n.startsWith('mcp__'))inc(tn,x.n);inc(pm,Math.floor(x.t/6e4));inc(td,x.d)}for(const d in act)if(d.startsWith(YEAR+'-'))td[d]=Math.max(td[d]||0,act[d].t);
  const dk=Object.keys(daily).sort((a,b)=>daily[b]-daily[a]);let week=0;for(const d of dk){const t0=new Date(d+'T12:00:00');let s=0;for(let i=0;i<7;i++){const q=new Date(t0);q.setDate(q.getDate()+i);s+=daily[day(q)]||0}week=Math.max(week,s)}
  // the holiday story: a weekly limit during the double-usage promotion, and work that carried on before that limit was due to reset
  const between=(a,b)=>{let n=0;for(const x of msg.values())if(x.t>=a&&x.t<b)n+=x.n;return n};let limit=null;
  const promo0=PROMO.start,promo1=PROMO.reset,acc=account(),off=offer(acc),all=[...msg.values()],GRACE=12e4;
  // Went on before the limit was due to end: a used reset only if they were offered one and had no paid usage. Stopped until the reset was gone: it was left alone.
  const worked=(a,b)=>all.some(x=>+x.t>+a+GRACE&&x.t<b)||P.some(x=>+x.t>+a+GRACE&&x.t<b&&!x.s.startsWith('/')),replied=(a,b)=>all.some(x=>+x.t>+a+GRACE&&x.t<b),later=(a,b)=>a>b?a:b;
  for(const x of[...limits.values()].sort((a,b)=>a.t-b.t)){const{weekly,end}=x,inPromo=x.t>=promo0&&x.t<=promo1;if(!end)continue;const start=new Date(end-(weekly?7*24:5)*36e5),went=replied(x.t,end),
    L={at:x.t,weekly,end,start,text:x.s,inPromo,before:between(start,x.t),after:between(x.t,end<now?end:now),
      banked:inPromo&&x.whole&&went&&off.reset&&!x.paid&&!acc?.hasExtraUsageEnabled,rested:inPromo&&x.whole&&now>promo1&&!worked(x.t,later(end,promo1))&&!meterRose(+x.t+36e5,later(end<now?end:now,promo1))};
    const score=(L.banked||L.rested?4:0)+(weekly?2:0);if(!limit||score>limit.score||(score===limit.score&&+end!==+limit.end))limit={...L,score}}
  if(limit){const p=[...P,...tprompts].filter(x=>x.t>limit.at&&!x.s.startsWith('/')).sort((a,b)=>a.t-b.t)[0],k=p?.s.trim().toLowerCase();limit.word=SAFE.includes(k)?k:null}
  // the quiet holidays: nothing at all from the start of the offer to the reset's last minute, here or on the account's meter
  const inWeek=x=>x.t>=promo0&&x.t<=promo1,quiet=now>promo1&&!all.some(inWeek)&&!P.some(inWeek)&&![...limits.values()].some(inWeek)&&!meterRose(promo0,promo1),before=active.filter(d=>d<day(promo0)).length,rested=!!limit?.rested,wall=[...limits.values()].some(x=>x.weekly&&inWeek(x));   // wall: any weekly limit in those days, whatever came of it
  // the threshold: how hard they went in those days (about three and a half), next to a usual working day of theirs. A usual day: the average of the days they used Claude in the four weeks before, and there must be at least five of those.
  // Both sides come from the daily totals, which outlive the logs, so the answer doesn't drift as logs are deleted.
  const usual=Array.from({length:28},(_,i)=>daily[day(new Date(+promo0-(i+1)*864e5))]||0).filter(Boolean),rush=[0,1,2,3,4].map(i=>new Date(day(new Date(+promo0+i*864e5))+'T12:00:00')).filter(inDay=>inDay>=promo0&&inDay<=promo1).map(d=>daily[day(d)]||0);
  const pace=usual.length>=5&&rush.length?sum(rush)/rush.length/(sum(usual)/usual.length):null,over=wall||pace>=OVER;
  // sure: the logs go back to before the offer. If not, a weekly limit in those days may have been deleted with them, and nobody can be told that they never hit it.
  const oldest=x=>Math.min(...all.filter(x).map(m=>+m.t)),sure=Math.min(oldest(m=>!m.co),Infinity)<=+promo0||!all.some(m=>!m.co)&&oldest(()=>true)<=+promo0;
  // the aura: how the last month of logs was spent. Tools and prompts are counted over the same days, because older logs are deleted.
  const newest=Math.max(0,...all.map(x=>+x.t)),since=newest-31*864e5,recent={prompts:P.filter(x=>+x.t>=since).length,agent:0,edit:0,read:0,run:0,other:0,days:new Set(all.filter(x=>+x.t>=since).map(x=>x.d)).size};for(const x of tools.values())if(!x.sub&&+x.t>=since)recent[x.k]++;
  // the firsts, for people who are new. Only when they happened, never what was said or which file it was
  const start0=began(roots(),[...hist.map(x=>x.t),...P.map(x=>x.t),first||NaN,active[0]?active[0]+'T12:00:00':NaN].filter(x=>+new Date(x)>0)),p1=(P.find(x=>!x.s.startsWith('/'))||P[0])?.t||null,after=x=>x&&p1&&x>=p1?x:null;
  const newest1=start0&&now-start0<=30*864e5&&now>=start0,firsts={prompt:p1,edit:after([...tools.values()].filter(x=>/^(Edit|Write|MultiEdit|NotebookEdit)$/.test(x.n)).map(x=>x.t).sort((a,b)=>a-b)[0]),late:P.find(x=>x.t.getHours()>=22||x.t.getHours()<5)?.t||null,thanks:P.find(x=>!x.s.startsWith('/')&&/\b(thanks|thank you|thx|ty)\b/.test(own(x).toLowerCase()))?.t||null,back:active[1]||null,
    met:!acc?.accountCreatedAt||!start0||start0-new Date(acc.accountCreatedAt)<30*864e5};   // met: false if they knew Claude from before, for example from the chat app
  const limitDays=new Set([...limits.values()].filter(x=>x.end).map(x=>day(x.t))).size,promptsFrom=P.length?day(P[0].t):null;
  // one limit can print many messages: the same kind, ending at the same time, is one. Logs get deleted, so this is a minimum, and only ever said about 30 days.
  const hits=[];for(const x of[...limits.values()].filter(x=>x.end).sort((a,b)=>a.t-b.t))if(!hits.some(y=>y.weekly===x.weekly&&Math.abs(y.end-x.end)<6e5))hits.push(x);const limitsMonth=Math.max(0,...hits.map((x,i)=>hits.filter((y,j)=>j>=i&&y.t-x.t<30*864e5).length));
  return{started:start0,fresh:!!newest1,firsts,holiday:{quiet:quiet&&(sure||!sum(rush)),rested,wall,pace,over,sure,before,...off},year:YEAR,now,prompts:P.length,promptsFrom,recent,limitDays,limitHits:hits.length,limitsMonth,from,cowork:P.filter(x=>x.co).length,terminal:P.length-extra.length,firstLog,words,please,thanks,wait,short,hours,late,gap,active,streak,first:active[0],last:active[active.length-1],tokens:{total:measured+est,measured,est,cacheShare:measured?types[2]/measured:0},models,daily,peakDay:dk[0]||null,week,
    tools:tn,toolCalls:sum(td),dayTools:Math.max(0,...Object.values(td)),busiestMinute:Math.max(0,...Object.values(pm)),longestTurn:Math.max(0,...turns.values()),limit}}
if(/[\\/]stats\.mjs$/.test(process.argv[1]||''))console.log(JSON.stringify(await stats(),null,1));
