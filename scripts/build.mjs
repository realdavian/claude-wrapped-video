// maintainers only: bundles src/ + fonts into dist/film.js so that users need no dependencies
import {build} from 'esbuild';await build({entryPoints:['src/player.js'],bundle:true,minify:true,charset:'utf8',legalComments:'inline',outfile:'dist/film.js',loader:{'.ttf':'binary','.woff2':'binary'},logLevel:'info'});
// the friend check as one file that runs with nothing but Node
await build({entryPoints:['scripts/check.mjs'],bundle:true,platform:'node',format:'esm',target:'node18',charset:'utf8',outfile:'dist/claude-check.mjs',logLevel:'info'});
