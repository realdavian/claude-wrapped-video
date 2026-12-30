// When things happen in a quiet year, in bars. No imports, so the tests can read it.
export const LAST=16.5,FOUND=6.7,PACE=.088;                 // bars; PACE is the time between two words
export const LINES=[6.95,8.75,9.95,11.8,13.5];              // when each line of the note starts
const M=['January','February','March','April','May','June','July','August','September','October','November','December'],MON0=4.35,STEP=.1;
export const looking=b=>b<4?'Thinking':b<MON0?'Looking through 2026':b<MON0+12*STEP?`Looking through ${M[Math.floor((b-MON0)/STEP+1e-6)]}`:'Looking once more';
