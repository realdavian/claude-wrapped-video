// Draws the story cards, one after another. #render hands finished frames to the local recorder; without it the first card just plays, over and over.
import {stage} from './stage.js';import {CARDS} from './cards.js';import {mine} from './voice.js';import {save} from '../save.js';
const o=JSON.parse(document.querySelector('#script').textContent),q=new URLSearchParams(location.hash.slice(1)),F=mine(o.script),C=o.cards||[o.card];
const make=(id,w,h,x)=>stage(document.createElement('canvas'),w,h,CARDS[id],F,x);
async function play(){const E=await make(C[0],540,960,{});document.body.prepend(E.shown);const t0=performance.now(),loop=()=>{requestAnimationFrame(loop);E.frame((performance.now()-t0)/1000%E.DUR)};loop()}
q.has('render')?save((k,w,h,o)=>make(C[k],w,h,o),{parts:C.length,seeds:50}):play();
