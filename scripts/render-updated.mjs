import {bundle} from '@remotion/bundler';
import {openBrowser,selectComposition,renderMedia,renderStill} from '@remotion/renderer';
import fs from 'node:fs/promises';
import {spawnSync} from 'node:child_process';
const scenes=JSON.parse(await fs.readFile('src/scenes.json','utf8'));
const changed=new Set(['opening','concept','flow','date','worlds','playback','wind','integration','beforeDemo','summary']);
const folder='out/firmware-update';
await fs.mkdir(folder,{recursive:true});
const serveUrl=await bundle({entryPoint:'src/index.ts'});
const browser=await openBrowser('chrome',{browserExecutable:'C:/Program Files/Google/Chrome/Application/chrome.exe'});
const inputProps={demoVideo:null,narrationEnabled:false};
try {
 const composition=await selectComposition({serveUrl,id:'PresenceGateFinal',inputProps,puppeteerInstance:browser});
 let seconds=0;
 const files=[];
 for(const [i,scene] of scenes.entries()){
  const output=`${folder}/${String(i+1).padStart(2,'0')}-${scene.kind}.mp4`;
  if(['date','worlds','playback'].includes(scene.kind) && await fs.stat(output).then(()=>true).catch(()=>false)){
   console.log(scene.kind,'reused current completed clip');
  }else if(changed.has(scene.kind)){
   await renderStill({serveUrl,composition,inputProps,puppeteerInstance:browser,frame:seconds*30+300,output:`${folder}/${scene.kind}.png`});
   let last=-1;
   await renderMedia({serveUrl,composition,inputProps,puppeteerInstance:browser,codec:'h264',outputLocation:output,frameRange:[seconds*30,(seconds+scene.seconds)*30-1],concurrency:6,muted:true,onProgress:({progress})=>{const n=Math.floor(progress*10);if(n!==last){last=n;console.log(scene.kind,n*10+'%');}}});
  }else{
   const result=spawnSync('node_modules/@remotion/compositor-win32-x64-msvc/ffmpeg.exe',['-y','-loglevel','error','-ss',String(seconds),'-i','out/PresenceGateFinal.mp4','-t',String(scene.seconds),'-an','-c:v','libx264','-preset','veryfast','-crf','18','-pix_fmt','yuv420p','-video_track_timescale','90000',output],{encoding:'utf8'});
   if(result.status!==0)throw new Error(result.stderr);
   console.log(scene.kind,'reused verified source video');
  }
  files.push(`file '${output.split('/').pop()}'`);
  seconds+=scene.seconds;
  await fs.writeFile(`${folder}/progress.json`,JSON.stringify({scene:scene.kind,completed:i+1,total:scenes.length}));
 }
 // Credit has the same 30fps / 1080p format as the original export.
 await fs.copyFile('out/voice-credit.mp4',`${folder}/voice-credit.mp4`);
 files.push("file 'voice-credit.mp4'");
 await fs.writeFile(`${folder}/concat.txt`,files.join('\n')+'\n');
 console.log('All video scenes completed');
} finally {await browser.close({silent:true});}
