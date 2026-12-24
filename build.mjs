import {readCatalog,catalogScript} from './scripts/catalog.mjs';
import './scripts/artwork.mjs';
import {readFileSync as read, writeFileSync as write, mkdirSync} from 'node:fs';
import {copyFileSync} from 'node:fs';
const get=name=>read(new URL('./src/'+name,import.meta.url),'utf8');
const mobile=process.argv.includes('--native');
const testing=process.argv.includes('--test-ui');
const pack=readCatalog();
let src=[mobile?'native':'web','model','art','app','features090','retail093','shops092','archive039','actions']
 .map(f=>f==='archive039'?catalogScript(pack):get(f+'.js')).join('\n');
const manifest=JSON.parse(get('art050.json'));
const drafts=Object.keys(manifest).filter(key=>manifest[key][1]==='concept');
src="globalThis.PopShelfDrafts050="+JSON.stringify(drafts)+";\n"+src;
if(testing){
 if(mobile)throw Error('Use a browser for UI tests.');
 const suite=process.argv.includes('--collection')?'ui.js':'ui093.js';
 src=src.replace('boot();',()=>get('../tests/'+suite)).replace("'popshelf.v1'","'popshelf.uiTest'");
}
const css=get('style.css');
let script;
if(mobile){
 const {build}=await import('esbuild');
 await import('./tests/art050.mjs');
 mkdirSync('www050/src/assets',{recursive:true});
 copyFileSync('src/assets/popshelf.webp','www050/src/assets/popshelf.webp');

 const keys=[...pack.designs.map(d=>d.key),'flavor-chili'];
 if(new Set(keys).size!==893)throw Error('Art pack expects the 0.9.7 catalogue');
 mkdirSync('www050/icons',{recursive:true});
 for(const key of keys){
   if(!/^[a-z0-9-]+$/.test(key))throw Error('Bad key');
   copyFileSync('icons/'+key+'.webp','www050/icons/'+key+'.webp');
 }
 await build({stdin:{contents:src,resolveDir:process.cwd()},bundle:true,loader:{'.sql':'text'},format:'iife',target:'es2022',outfile:'www050/app.js'});
 script='<script src="app.js"></script>';
}else script='<script>(()=>{\n'+src+'\n})();</script>';
write(mobile?'www050/index.html':testing?'UITest.html':'PopShelf.html',`<!doctype html>
<html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="theme-color" content="#ffffff"><link rel="icon" type="image/webp" href="src/assets/popshelf.webp"><title>Popshelf</title>
<style>${css}</style></head>
<body><div id="app"></div>${script}</body></html>`);
// PopShelf 0.4.9 004---
