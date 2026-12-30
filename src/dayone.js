// Day One flies the same ride by a shorter route: a longer hello, three firsts, one star, the boat, home. No boss, no limits, no skyline.
// Each leg is [bar of this film, bar of the ride]. From there both run at the same speed, until the next leg. Every jump is a whole number of bars, so the ride stays on the beat. Bar 47 plays twice, for the tunnel.
export const MORE=2,LEGS=[[0,0],[5,5],[7,5],[19.55,19.55],[21.1,22.1],[23,47],[24,47],[26.4,50.4]],LAST=37.5625;
export const ride=b=>{if(b>=5&&b<7)return 5;let l=LEGS[0];for(const x of LEGS)if(b>=x[0]-1e-9)l=x;return l[1]+b-l[0]};
// where a moment of the ride falls in this film, or null if this film skips it
export const film=r=>{for(let i=LEGS.length-1;i>=0;i--){const[f,s]=LEGS[i],end=LEGS[i+1]?.[0]??99;if(i===1)continue;if(r>=s-1e-9&&f+r-s<=end+1e-9)return f+r-s}return null};
// Inside the sun is a jump to light speed, two bars long (warp.js draws it). We glide in at a steady speed, and then every boost comes from a hoop of light: we fly through it on the beat, and that is what kicks us forward. JUMP is the hoop where the lines close into a tunnel of light.
export const IN=22.86,OUT=24.86,JUMP=24,V0=110,V1=1150;
// [bar, how hard the camera is punched, its share of the boosts]
export const HOOPS=[[23.25,.8,.17],[23.5,.75,.17],[23.75,.6,.14],[24,1.2,.24],[24.25,.45,.10],[24.5,.75,.12],[24.625,0,.03],[24.75,0,.03]];
const T=OUT-IN,GO=HOOPS[0][0]-.015,sm=(a,b,x)=>{x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x)};
// Speed, 0 to 1. Level until the first hoop, then exponential, in steps: 45% of the growth is steady and the rest comes from the hoops. It never falls.
const speed=b=>(V0/V1)**(1-.45*Math.min(1,Math.max(0,(b-GO)/(OUT-GO)))-.55*HOOPS.reduce((n,[t,,w])=>n+w*sm(t-.015,t+.1,b),0));
const N=800,far=[0];for(let i=0;i<N;i++)far.push(far[i]+V1*speed(IN+T*(i+.5)/N)*T/N);
const dist=b=>{const x=Math.min(1,(b-IN)/T)*N,i=Math.min(N-1,Math.floor(x));return far[i]+(far[i+1]-far[i])*(x-i)};
// how far we have flown at a bar of this film, and how fast. Past the exit the speed falls away in a blink, and the lines are tokens again.
export const flight=b=>{if(b<IN)return{d:V0*(b-IN),v:V0/V1};if(b<OUT)return{d:dist(b),v:speed(b)};const x=b-OUT;return{d:far[N]+V1*(1-Math.exp(-x*20))/20,v:Math.exp(-x*20)}};
// One and a half turns: a quarter on the second hoop, a half on the jump, and the last three quarters in one swirl that finishes unwinding as we burst out in front of the marble. Returns the turn still to come, in radians.
const S0=24.35,T2=OUT-S0,W=1.5*Math.PI/(T2*(7/Math.log(8)-1)/7+1/9);
export const spin=b=>{if(b>OUT)return-W/9*Math.exp(-(b-OUT)*9);const u=Math.max(0,(b-S0)/T2);return-1.5*Math.PI+W*T2*((8**u-1)/Math.log(8)-u)/7-Math.PI*(.5*(1-sm(23.44,23.74,b))+(1-sm(23.94,24.28,b)))};
// The camera itself has to start level, so it makes one whole turn: the other half turn is only in where the tokens are, while there is nothing else to see. The writing on them follows the camera's turn, so it is the right way up at both ends.
export const roll=b=>b<=IN?0:spin(b)+Math.PI*(1-sm(IN,JUMP,b));
// which way the tunnel bends on the screen, -1 to 1 across and up. Straight until the first hoop, then a new bend on every other one, and dead straight for the exit.
const BENDS=[[23.24,.9,.25],[23.49,-1,.35],[23.99,.95,-.45],[24.44,-.55,.3],[24.62,0,0]];
export const bend=b=>{let x=0,y=0;for(const[t,X,Y]of BENDS){const k=sm(t,t+.2,b);x+=(X-x)*k;y+=(Y-y)*k}return[x,y]};
// the kick of a hoop: a short breath in, then a punch that dies away
export const kick=b=>{let k=0;for(const[t,a]of[...HOOPS,[OUT,.7]])k+=a*(-(t===HOOPS[0][0]?.15:.4)*sm(t-.1,t-.015,b)*(1-sm(t-.015,t+.02,b))+(b>t-.015?sm(t-.015,t+.02,b)*Math.exp(-Math.max(0,b-t)*8):0));return k};
const TUNNEL=far[N]+4;
// [bar, distance behind the clock, height, roll, lens]: the lens opens with the speed, so it holds still until the first hoop too
export const DIVE=Array.from({length:41},(_,i)=>{const u=i/40,b=IN+T*u;return[b,-5-dist(b),-.9*u*u,0,66+30*(speed(b)-V0/V1)]});
export const ORDER=[['P',0,0,0],['A',70,0,0],['B',95,20,0],['C',150,-16,0],['D',120,26,6],['G',Math.round(TUNNEL)+58,-24,2],['I',120,30,-6],['J',110,-22,4],['E',900,0,-300],['R',900,0,0],['K',900,0,0]];

// The Ride (the usual year) is the full ride up to the clock, and then takes Day One's jump one bar later, past the boss, the rush and the skyline, straight to the co-stars. SH: how many bars later everything in the tunnel happens.
const LONG=[[0,0],[24,47],[25,47]],END=39.5625,longRide=b=>{let l=LONG[0];for(const x of LONG)if(b>=x[0]-1e-9)l=x;return l[1]+b-l[0]},longFilm=r=>r<=24+1e-9?r:r>=47-1e-9?r-22:null;
export const FIRST={ride,film,LAST,SH:0},STEADY={ride:longRide,film:longFilm,LAST:END,SH:1};
