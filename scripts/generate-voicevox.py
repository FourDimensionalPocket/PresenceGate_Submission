import io,json,math,re,urllib.request,urllib.parse,wave,hashlib
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
root=Path('.')
base='http://127.0.0.1:50021'
def api(route,params=None,data=None):
 url=base+route+('?' + urllib.parse.urlencode(params) if params else '')
 req=urllib.request.Request(url,data=data if data is not None else b'',headers={'Content-Type':'application/json'})
 with urllib.request.urlopen(req,timeout=240) as res:return res.read()
speakers=json.loads(urllib.request.urlopen(base+'/speakers').read())
speaker=next(s for s in speakers if s['name']=='ナースロボ＿タイプＴ')
style=next(s for s in speaker['styles'] if s['name']=='ノーマル')
scenes=json.loads((root/'src/scenes.json').read_text(encoding='utf-8-sig'))
md=(root/'documents/最終発表_ナレーション台本.md').read_text(encoding='utf-8-sig')
sections=re.split(r'^## .+\n',md,flags=re.M)[1:]
assert len(sections)==len(scenes)
folder=root/'public/narration-final';folder.mkdir(exist_ok=True)
metadata=[];tracks=[];timeline=bytearray();sample_rate=24000
old_tracks_path=root/'src/narrationTracks.json'
old_tracks={track['sceneId']:track for track in json.loads(old_tracks_path.read_text(encoding='utf8'))}
old_metadata={item['sceneId']:item for item in json.loads((root/'documents/voicevox-narration.json').read_text(encoding='utf8'))}
for scene,section in zip(scenes,sections):
 text=section.strip()
 if scene['kind'] in ('demo','knockDemo'):
  tracks.append(dict(sceneId=scene['kind'],file=None,fromFrame=20,version='',highlightFrames=[]));timeline.extend(bytes(scene['seconds']*sample_rate*2));continue
 text=text.replace('次の枠には、撮影した実機動作の動画を挿入します。','続いて、実機動作をご紹介する映像枠です。')
 parts=text.split('｜')
 def synthesize(part):
  spoken=part.replace('ペルチェ素子','ペルチェそし').replace('最初に行っていた','最初におこなっていた')
  query=json.loads(api('/audio_query',{'text':spoken,'speaker':style['id']}))
  query.update(outputSamplingRate=sample_rate,outputStereo=False,prePhonemeLength=0.05,postPhonemeLength=0.05,speedScale=1.0)
  data=api('/synthesis',{'speaker':style['id']},json.dumps(query).encode())
  with wave.open(io.BytesIO(data),'rb') as w:
   assert (w.getnchannels(),w.getsampwidth(),w.getframerate())==(1,2,sample_rate)
   return query,w.readframes(w.getnframes())
 previous=old_metadata.get(scene['kind'],{})
 track=old_tracks.get(scene['kind'],{})
 if previous.get('text')==text and track.get('highlightFrames') and (folder/(scene['kind']+'.wav')).exists():
  wav=(folder/(scene['kind']+'.wav')).read_bytes()
  query=json.loads((folder/(scene['kind']+'.query.json')).read_text(encoding='utf8'))
  with wave.open(io.BytesIO(wav),'rb') as w:
   pcm=w.readframes(w.getnframes())
   duration=w.getnframes()/sample_rate
  cues=track['highlightFrames']
  if scene['kind']=='opening': cues=[0]+cues
 else:
  with ThreadPoolExecutor(max_workers=3) as pool:
   segments=list(pool.map(synthesize,parts))
  pcm=bytearray()
  cues=[]
  for index,(query,segment) in enumerate(segments):
   if index:
    gap=1.9 if scene['kind']=='closing' and index==3 else 0.25
    pcm.extend(bytes(round(gap*sample_rate)*2))
   if scene['kind']=='opening' and index==1:
    pcm.extend(bytes(max(0,round((6-20/30)*sample_rate)*2-len(pcm))))
   cues.append(20+round((len(pcm)/2/sample_rate+0.05)*30))
   pcm.extend(segment)
  duration=len(pcm)/2/sample_rate
  buffer=io.BytesIO()
  with wave.open(buffer,'wb') as w:
   w.setnchannels(1);w.setsampwidth(2);w.setframerate(sample_rate);w.writeframes(pcm)
  wav=buffer.getvalue()
  query={'speedScale':1.0,'segments':[query for query,_ in segments]}
 scene["seconds"] = math.ceil(duration + 20/30 + 1.0)
 (folder/(scene['kind']+'.wav')).write_bytes(wav)
 (folder/(scene['kind']+'.query.json')).write_text(json.dumps(query,ensure_ascii=False,indent=2),encoding='utf8')
 tracks.append(dict(sceneId=scene['kind'],file='narration-final/'+scene['kind']+'.wav',fromFrame=20,version=hashlib.sha256(wav).hexdigest()[:12],highlightFrames=cues[1:] if scene['kind']=='opening' else cues[:3]))
 metadata.append(dict(sceneId=scene['kind'],text=text,durationSeconds=duration,sceneSeconds=scene['seconds'],speedScale=query['speedScale'],speaker=speaker['name'],style=style['name'],speakerId=style['id']))
 lead=round(20/30*sample_rate)*2
 chunk=bytes(lead)+pcm
 timeline.extend(chunk+bytes(scene['seconds']*sample_rate*2-len(chunk)))
 print(scene['kind'],round(duration,2),'seconds, speed',round(query['speedScale'],3),flush=True)
(root/'src/scenes.json').write_text(json.dumps(scenes,ensure_ascii=False,indent=2)+'\n',encoding='utf8')
intro=re.split(r'^## .+\n',md,maxsplit=1,flags=re.M)[0]
updated_sections=[f"## {scene['label']} / {scene['seconds']}秒\n\n{section.strip()}\n\n" for scene,section in zip(scenes,sections,strict=True)]
(root/'documents/最終発表_ナレーション台本.md').write_text(intro+''.join(updated_sections),encoding='utf8')
(root/'src/narrationTracks.json').write_text(json.dumps(tracks,ensure_ascii=False,indent=2),encoding='utf8')
(root/'documents/voicevox-narration.json').write_text(json.dumps(metadata,ensure_ascii=False,indent=2),encoding='utf8')
with wave.open(str(root/'out/PresenceGate_NurseRobot_Narration.wav'),'wb') as w:
 w.setnchannels(1);w.setsampwidth(2);w.setframerate(sample_rate);w.writeframes(timeline)
print('Generated narration with full scene-aligned timeline.',flush=True)
