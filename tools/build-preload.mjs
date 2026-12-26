// Lists every script the game imports (and the first artwork) in index.html, so the
// browser fetches them together instead of discovering them one import at a time.
// Run after changing any import or ?v= string: node tools/build-preload.mjs
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
const dist=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../dist');
export async function preloadTags(){
 const html=fs.readFileSync(path.join(dist,'index.html'),'utf8'),seen=new Set(),queue=[html.match(/src="(game\.js[^"]*)"/)[1]];
 for(const url of queue){if(seen.has(url))continue;seen.add(url);for(const [,next]of fs.readFileSync(path.join(dist,url.split('?')[0]),'utf8').matchAll(/^\s*(?:import|export)\b[^;]*?from\s*'\.\/([^']+)'/gm))queue.push(next);}
 const {ART,PACKED}=await import(pathToFileURL(path.join(dist,'art-packs.js')));
 return '<!--preload-->'+[...seen].slice(1).map(u=>`<link rel="modulepreload" href="${u}">`).join('')+`<link rel="preload" as="fetch" crossorigin href="${PACKED+ART.menu.file}">`+'<!--/preload-->';
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
 const file=path.join(dist,'index.html'),html=fs.readFileSync(file,'utf8').replace(/<!--preload-->.*<!--\/preload-->/s,'');
 fs.writeFileSync(file,html.replace('<link rel="manifest"',await preloadTags()+'<link rel="manifest"'));
}
