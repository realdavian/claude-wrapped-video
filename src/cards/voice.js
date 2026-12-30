// In the film Claude talks to the person. A card is posted by the person, so here they talk: you becomes I, and Claude's "I" becomes Claude.
// Only the lines a card shows. A line someone wrote themselves isn't in the list, so it stays as it is.
const SAY=[[/^You had (a lot|something) to say\.$/,'I had $1 to say.'],[/^Your first prompt\.$/,'My first prompt.'],
 [/^Every one of them started somewhere\.$/,'Every prompt started somewhere.'],[/^is how you started /,'is how I started '],[/ I noticed\.$/,' Claude noticed.'],[/^I noticed\.$/,'Claude noticed.'],
 [/^after your first prompt\./,'after my first prompt.'],[/^I was hoping you would\.$/,'Claude was hoping I would.'],[/^And I read every one\.$/,'And Claude read every one.'],[/^typed by you$/,'typed by me'],[/^time you$/,'time I'],[/^file we$/,'file'],[/^Your$/,'My'],
 [/^as your /,'as my '],[/^And you, as yourself\.$/,'And me, as myself.'],[/^You$/,'me'],[/^Your (keyboard|calendar)$/,'my $1'],
 [/^You ran an orchestra of agents\.$/,'I ran an orchestra of agents.'],[/^Your best ideas /,'My best ideas '],[/^You read before you write\.$/,'I read before I write.'],[/^You just set sail\.$/,'O Captain! My Captain!']];
const say=s=>{if(typeof s!=='string')return s;for(const[a,b]of SAY)if(a.test(s))return s.replace(a,b);return s};
export function mine(F){if(F.story==='quiet')return F;const o=(k,...f)=>({...F[k],...Object.fromEntries(f.filter(x=>x in F[k]).map(x=>[x,say(F[k][x])]))});
 // "The first thank you" is the thing that was said, so its you stays
 const ink=F.tokens.ink?{ink:F.tokens.ink.join(' ')==='The first thank you'?F.tokens.ink:F.tokens.ink.map(say)}:{};
 return{...F,prompts:o('prompts','intro','wordLine'),tokens:{...o('tokens','about','line'),...ink},cast:{...o('cast','leadLine','you'),others:F.cast.others.map(([n,...x])=>[say(n),...x])},aura:o('aura','line')}}
