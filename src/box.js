// Rounded boxes, each size worked out once. A crowd of Clawds is hundreds of the same few boxes, and building every one of them took most of No Drama's start-up. Shared, so never alter one: move or scale the mesh.
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
const made=new Map();export const rounded=(...a)=>{const k=a.join();if(!made.has(k))made.set(k,new RoundedBoxGeometry(...a));return made.get(k)};
