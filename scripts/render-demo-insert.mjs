import {bundle} from '@remotion/bundler';
import {openBrowser,selectComposition,renderMedia,renderStill} from '@remotion/renderer';
import fs from 'node:fs/promises';
const scenes=JSON.parse(await fs.readFile('src/scenes.json','utf8'));
const dir='out/demo-insert/clips';await fs.mkdir(dir,{recursive:true});
const serveUrl=await bundle({entryPoint:'src/index.ts'});
const browser=await openBrowser('chrome',{browserExecutable:'C:/Program Files/Google/Chrome/Application/chrome.exe'});
const inputProps={demoVideo:'demo/presencegate-1x.mp4',narrationEnabled:false};
try{
 const composition=await selectComposition({serveUrl,id:'PresenceGateFinal',inputProps,puppeteerInstance:browser});
 let offset=0;const entries=[];
 for(const [i,s] of scenes.entries()){
  const name=`${String(i+1).padStart(2,'0')}-${s.kind}.mp4`;
  if(['beforeDemo','demo'].includes(s.kind)){
   await renderStill({serveUrl,composition,inputProps,puppeteerInstance:browser,frame:offset*30+300,output:`out/demo-insert/${s.kind}-preview.png`});
   let last=-1;await renderMedia({serveUrl,composition,inputProps,puppeteerInstance:browser,codec:'h264',outputLocation:`${dir}/${name}`,frameRange:[offset*30,(offset+s.seconds)*30-1],muted:true,concurrency:6,onProgress:({progress})=>{const n=Math.floor(progress*10);if(n!==last){last=n;console.log(s.kind,n*10+'%');}}});
  }else await fs.copyFile(`out/firmware-update/${name}`,`${dir}/${name}`);
  entries.push(`file '${name}'`);offset+=s.seconds;
 }
 await fs.copyFile('out/voice-credit.mp4',`${dir}/voice-credit.mp4`);entries.push("file 'voice-credit.mp4'");
 await fs.writeFile(`${dir}/concat.txt`,entries.join('\n')+'\n');console.log('All scenes ready');
}finally{await browser.close({silent:true});}
