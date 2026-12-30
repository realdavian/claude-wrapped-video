// Turns stats into the film's script: every word and number that appears on screen. Edit the result to make the film yours.
import {demo} from './demo.mjs';
const MON=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'],MONTH=['January','February','March','April','May','June','July','August','September','October','November','December'];
export const num=n=>Math.round(n).toLocaleString('en-US');
export const big=n=>{const f=(x,u)=>`${x<10?String(+x.toFixed(1)):Math.round(x)} ${u}`;return n>=9.995e8?f(n/1e9,'billion'):n>=9.995e5?f(n/1e6,'million'):num(n)};
const s=(n,w,p=w+'s')=>`${num(n)} ${n===1?w:p}`,round2=n=>n<100?Math.round(n):+n.toPrecision(2);
const D=x=>{if(typeof x==='string'){const[y,m,d]=x.split('-');return new Date(+y,m-1,+d,12)}return new Date(x)},md=x=>`${MON[D(x).getMonth()]} ${D(x).getDate()}`,mdl=x=>`${MONTH[D(x).getMonth()]} ${D(x).getDate()}`;
const clock=(x,min=true)=>{const d=new Date(x),h=d.getHours();return`${h%12||12}${min?':'+String(d.getMinutes()).padStart(2,'0'):''} ${h<12?'AM':'PM'}`};
const dayKey=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const HOL={'12-24':'on Christmas Eve','12-25':'on Christmas Day','12-31':'on New Year’s Eve','01-01':'on New Year’s Day','10-31':'on Halloween','02-14':'on Valentine’s Day'},onDay=k=>HOL[k.slice(5)]||`on ${mdl(k)}`;
export const modelName=id=>{let m=/claude-([a-z]+)-(\d+)(?:-(\d{1,2}))?(?:-|$)/.exec(id);if(m)return`${m[1][0].toUpperCase()+m[1].slice(1)} ${m[2]}${m[3]?'.'+m[3]:''}`;m=/claude-(\d+)(?:-(\d))?-([a-z]+)/.exec(id);if(m)return`${m[3][0].toUpperCase()+m[3].slice(1)} ${m[1]}${m[2]?'.'+m[2]:''}`;return id.replace(/^.*\//,'').slice(0,14)};
const dur=ms=>{const m=ms/6e4;if(m>=90)return`${(m/60).toFixed(1).replace(/\.0$/,'')} hours`;return m>=1.5?`${Math.round(m)} minutes`:s(Math.max(1,Math.round(ms/1000)),'second')};
// [key, line 1, line 2, line]. The key picks the emblem in src/aura.js. First match wins, and it never depends on the story.
// Tools and prompts come from the same days: the last month or so, as older logs are deleted. The hours cover the whole year.
// The five auras, their order and their cut-offs are from claude-wrapped by Rald Helbiro (potakaaa), MIT. What counts as reading, editing or an agent, and the days covered, are ours.
// getHours() is the time zone of the computer that makes the film, so 10 PM is the person's own 10 PM.
export function aura(t){const r=t.recent||{prompts:t.prompts,agent:0,edit:0,read:0,run:0,other:0},all=r.agent+r.edit+r.read+r.run+r.other||1,night=(t.hours.slice(0,5).reduce((a,b)=>a+b,0)+t.hours[22]+t.hours[23])/(t.prompts||1);
  if(r.agent>=5&&r.agent>r.prompts*.3)return['conductor','The','Conductor','You ran an orchestra of agents.'];if(night>.35)return['night','The Night','Shift','Your best ideas showed up after 10 PM.'];
  if(r.edit/all>.4)return['shipper','The','Shipper','Less talk, more diffs.'];if(r.read/all>.45)return['detective','The','Detective','You read before you write.'];return['pair','The Pair','Programmer','Back and forth, prompt by prompt.']}
// peace: hit the weekly limit in the holiday offer, had a reset, left both alone. away: used Claude for weeks, then not once from the start of the offer to Christmas.
// break: No Drama, had the double usage, used Claude a lot in those days (h.over, see stats.mjs), and never hit the weekly limit. Not if the logs from those days are gone (h.sure): then nobody knows.
// first: Day One, for anyone who began in the last 30 days, whatever happened in the holidays.
// ride: everyone else, and the usual film. Hitting limits again and again adds the wall to any film with the sea of tokens (tokens.ran), so it is not a story of its own.
export function pick(t){const L=t.limit,h=t.holiday||{};return t.fresh&&t.firsts?.prompt?'first':L?.banked?'reset':h.rested&&h.reset?'peace':h.quiet&&h.double&&h.before>=20?'away':h.double&&h.over&&!h.wall&&h.sure!==false?'break':'ride'}
// A quiet year: nothing on this computer before today (being asked for a wrap-up is a prompt too). It gets the chat and a kind note, and none of the numbers.
// The words never say that someone didn't use Claude, only that there is nothing here. "/" starts a new row.
export const resting=t=>(!t.fresh||!t.prompts)&&t.active.every(d=>d===dayKey(new Date(t.now)));
export const quiet=()=>({story:'quiet',app:{model:'Claude',thought:'Looked twice',note:['I looked through 2026 on this computer, and there’s nothing here to wrap up.','I hope that means you got some rest.','You don’t have to make something every year for it to be a good one.','No catching up to do. I’ll be here whenever you feel like it.','Happy holidays, / Claude']}});
// what an edited script still needs. card is only there for people who were offered the free reset
export const missing=f=>Object.keys(f.story==='quiet'?quiet():script(demo())).filter(k=>k!=='card'&&!(k in f));
export function script(t,story=pick(t)){
  if(resting(t))return quiet();
  const y=t.year,nx=t.prompts,tok=t.tokens.total,wp=tok/750000,ph=t.hours.indexOf(Math.max(...t.hours)),lh=t.late.getHours(),L=t.limit;
  const top=Object.entries(t.short).sort((a,b)=>b[1]-a[1])[0];let word=top?.[0]||'please',wc=top?.[1]||0,wl=`was the whole prompt. ${s(wc,'time')}.`;if(wc<3&&t.please>=3){word='please';wc=t.please;wl=`${s(wc,'time')}. I noticed.`}else if(wc<3&&t.wait>=3){word='wait';wc=t.wait;wl=`is how you started ${num(wc)} prompts.`}else if(wc<3){word='hello';wc=12;wl='Every one of them started somewhere.'}
  const mods=Object.entries(t.models).filter(([m,n])=>n>0&&m!=='unknown').sort((a,b)=>b[1]-a[1]).slice(0,4).map(([m,n])=>[modelName(m),big(n)]),tl=Object.entries(t.tools).sort((a,b)=>b[1]-a[1]).map(([n,c])=>[n.slice(0,14),s(c,'call')]);
  const cast=[...mods];for(const x of tl)if(cast.length<4)cast.push(x);if(!mods.length)cast.unshift(['Claude','']);
  for(const x of[['You',s(nx,'prompt')],['Your keyboard',s(t.words,'word')],['Your calendar',s(t.active.length,'active day')]])if(cast.length<4)cast.push(x);   // one model and few tools: the person joins the cast, so the scene is never empty
  const lead=mods[0]||['Claude',big(tok)];
  const gapDays=t.gap?t.gap.ms/864e5:0,gapS=gapDays>=1.5?`${Math.round(gapDays)} days`:gapDays*24>=1.5?`${Math.round(gapDays*24)} hours`:'a moment',pk=t.peakDay||t.last,pkTok=t.daily[pk]||0,a=aura(t);
  const promo=new Date('2026-12-21T19:00:00Z'),hrs=L?Math.max(1,Math.round((L.at-L.start)/36e5)):0;
  const end=L&&(L.weekly?`resets ${md(L.end)} at ${clock(L.end,L.end.getMinutes()>0).replace(' ','').toLowerCase()}`:`resets ${clock(L.end,L.end.getMinutes()>0).replace(' ','').toLowerCase()}`);
  // prompts from the app are only known for about a month: if the person was active long before the first one we can see, say so
  const part=t.promptsFrom&&(D(t.promptsFrom)-D(t.first))/864e5>=14,mostly=(t.terminal??nx)>=nx/2,where=t.cowork?'Claude Code and Cowork':'Claude Code';
  const f={story,...(t.holiday?.reset?{card:true}:{}),
  app:{length:{peace:'2:09',away:'1:39',break:'1:44',ride:'1:16'}[story]||'1:58',model:lead[0],thinking:`Reading ${s(t.active.length,'day')} of us`},
  title:{range:`${md(t.first)} — ${md(t.last)}, ${y}`,line:part?`${s(t.active.length,'day')} and one extremely busy Claude.`:`${s(nx,'prompt')} and one extremely busy ${mostly?'terminal':'Claude'}.`},
  prompts:{intro:nx>=300?'You had a lot to say.':'You had something to say.',big:num(nx),label:part?`${nx===1?'prompt':'prompts'} since ${md(t.promptsFrom)}`:`${nx===1?'prompt':'prompts'} sent in ${y}`,line:`${num(round2(t.words)===t.words?t.words:+t.words.toPrecision(3))} words. ${t.words>=500000?'You typed a whole shelf of novels at me.':t.words>=20000?'You typed a small novel at me.':t.words>=5000?'That is a proper short story.':'You know how to keep it short.'}`,word,count:Math.min(25,wc),wordLine:wl},
  tokens:{about:tok>=1e6?'about':'exactly',big:big(tok),line:wp>=1.5?`Enough to read War and Peace ${num(round2(wp))} times.`:`That is ${Math.max(1,Math.round(wp*100))}% of War and Peace.`,share:`${Math.round(t.tokens.cacheShare*100)}%`,s1:'was me re-reading',s2:'our conversations.',s3:'I really was listening.',...(t.limitsMonth>=3?{ran:{n:t.limitsMonth,line:'And you still ran out.',big:`${num(t.limitsMonth)} times.`,small:'In one month.'}}:{})},
  clock:{hours:t.hours,peakHour:ph,peakLabel:`Peak hour · ${s(t.hours[ph],'prompt')}`,peak:clock(new Date(y,0,1,ph),false),lateHour:lh+t.late.getMinutes()/60,lateLabel:`Latest night · ${md(t.late)}`,late:clock(t.late),line:lh>=4&&lh<6?'We should have been asleep.':lh<4?'One more prompt, you said.':'In bed by midnight. Respect.'},
  boss:{date:`${mdl(promo)}.`},
  rush:[story==='reset'||story==='peace'?[big(L.before),`tokens in ${s(hrs,'hour')}.`]:[big(t.week),'tokens in your wildest week.'],t.longestTurn>=6e4?['One request.',`${dur(t.longestTurn)}.`]:['One day.',`${s(t.dayTools,'tool call')}.`],t.busiestMinute>=3?[`${num(t.busiestMinute)} tool calls`,'in a single minute.']:[s(t.toolCalls,'tool call'),'and counting.']],
  wall:!L||story==='break'||story==='away'||story==='ride'?{title:gapDays*24>=1.5?`No prompts for ${gapS}`:'Claude is resting',sub:mostly?'the terminal went quiet':'everything went quiet',when:t.gap?`${md(t.gap.from)}${md(t.gap.from)===md(t.gap.to)?'':' — '+md(t.gap.to)}`:md(t.last)}:{title:`You’ve hit your ${L.weekly?'weekly':'5-hour'} limit`,sub:end,when:`${md(L.at)} · ${clock(L.at)}`},
  chip:story==='reset'||story==='peace'?{title:'1 banked reset',sub:'expires on Christmas',button:'Use it'}:{title:'Claude is still here',sub:'right where you left off',button:'Go'},
  burn:story==='reset'?{big:big(L.after),line:L.word?`more. On one “${L.word}”.`:'more. On one reset.'}:t.busiestMinute>=3?{big:num(t.toolCalls),line:'tool calls this year.'}:{big:num(t.words),line:'words, typed by you.'},
  peak:{day:pk,big:big(pkTok),line:`tokens ${onDay(pk)}.`,quip:'Claude has asked for a day off.'},
  cast:{lead:lead[0],leadLine:mods.length?`as your lead, with ${lead[1]} tokens.`:'as your lead.',others:cast.slice(1,4)},
  aura:{key:a[0],l1:a[1],l2:a[2],line:a[3],manners:t.please+t.thanks+t.wait?[t.please&&s(t.please,'please'),t.thanks&&s(t.thanks,'thank-you'),t.wait&&`${num(t.wait)} “wait”${t.wait===1?'':'s'}`].filter(Boolean).join('. ')+'.':'All business. No small talk.'},
  end:{lines:[part?`${s(nx,'prompt')} since ${md(t.promptsFrom)}.`:`${s(nx,'prompt')}.`,`${big(tok)} tokens.`,`${s(t.active.length,'active day')}.`,t.streak>1?`A ${t.streak}-day streak.`:'One day at a time.',story==='reset'?'One banked reset.':story==='ride'&&t.limitsMonth>=3?`${num(t.limitsMonth)} limits in a month.`:'One good break.','Zero regrets.'],foot:`${where} on this computer.${t.tokens.est>tok*.005?' Includes estimates for lost logs.':''}`},
  days:Object.fromEntries(Object.entries(t.daily).map(([k,n])=>[k,Math.round(n)]))};
  return story==='first'?{...f,...dayOne(t,lead[0],f)}:f}
// Day One: no totals and no comparisons, because small numbers can feel like a bad score. Only firsts, and only the ones that happened.
const later=ms=>{const m=ms/6e4;return m<1.5?'Moments':m<90?`${Math.round(m)} minutes`:m<36*60?`${Math.round(m/60)} hours`:`${Math.round(m/1440)} days`};
function dayOne(t,lead,f){const o=t.firsts,p=new Date(o.prompt),n=Math.max(1,Math.round((D(t.last)-D(dayKey(p)))/864e5)+1),e=o.edit&&new Date(o.edit),th=o.thanks&&new Date(o.thanks),l=o.late&&new Date(o.late),took=e&&later(e-p);
  const second=e?{ink:['The first','file we','changed'],about:md(e),big:took,line:took==='Moments'?'after your first prompt. No warm-up.':'after your first prompt.',end:`First file, ${took.toLowerCase()} in.`}:th?{ink:['The first','thank','you'],about:md(th),big:clock(th),line:'I noticed.',end:`First thank-you, ${md(th)}.`}:o.back?{ink:['The first','time you','came back'],about:'back on',big:md(o.back),line:'I was hoping you would.',end:`First comeback, ${md(o.back)}.`}:{ink:['Your','first','words'],about:'typed by you',big:num(t.words),line:'And I read every one.',end:`${num(t.words)} first words.`};
  return{app:{...f.app,length:'1:12',say:o.met===false?'We only just started building, so there isn’t a year yet.|But I kept our firsts.|Turn the sound on.':'We only just met, so there isn’t a year to look back on yet.|But I kept our firsts.|Turn the sound on.',thought:`Thought for ${s(n,'day')}`},
    title:{l1:'Our first',l2:n===1?'day.':`${n} days.`,range:n===1?`${mdl(p)}, ${t.year}`:f.title.range,line:`Day 1 was ${mdl(p)}.`},
    prompts:{intro:'Your first prompt.',big:md(p),label:clock(p),line:'Everything started here.',word:'hello',count:25,wordLine:'Nice to meet you.'},
    tokens:{about:second.about,big:second.big,line:second.line,ink:second.ink,share:'',s1:'',s2:'',s3:''},
    clock:{...f.clock,one:true,lateHour:(l||t.late).getHours()+(l||t.late).getMinutes()/60,lateLabel:l?`First late night · ${md(l)}`:`Latest prompt so far · ${md(t.late)}`,late:clock(l||t.late),line:l?'One more prompt, you said.':'Good hours. Keep them.'},
    cast:{lead,leadLine:'as your first co-star.',you:'And you, as yourself.',others:[]},
    aura:{key:'voyager',l1:'The',l2:'Voyager',line:'You just set sail.',manners:'Welcome aboard.'},
    end:{head:n===1?'My first day with Claude':'My first days with Claude',lines:[`Day 1: ${mdl(p)}.`,second.end,l?`First late night, ${md(l)}.`:`${s(n,'day')} so far.`,`First co-star, ${lead}.`,'One new voyager.','2026 was the hello.'],foot:f.end.foot}}}
