import array,json,math,wave,re
from pathlib import Path
p=Path('.')
scenes=json.loads((p/'src/scenes.json').read_text(encoding='utf8'))
meta=json.loads((p/'documents/voicevox-narration.json').read_text(encoding='utf8'))
for item in meta:
 assert item['durationSeconds']+20/30<=item['sceneSeconds']-0.8
 with wave.open(str(p/'public/narration-final'/f"{item['sceneId']}.wav"),'rb') as w:
  samples=array.array('h',w.readframes(w.getnframes()))
  peak=max(map(abs,samples)); rms=math.sqrt(sum(x*x for x in samples)/len(samples))
  assert 0<peak<32767 and rms>100
with wave.open(str(p/'out/PresenceGate_NurseRobot_Narration.wav'),'rb') as w:
 assert w.getnframes()/w.getframerate()==sum(s['seconds'] for s in scenes)
 position=0
 for scene in scenes:
  if scene['kind'] in ('demo','knockDemo'):
   w.setpos(position*w.getframerate());assert not any(w.readframes(scene['seconds']*w.getframerate()))
  position+=scene['seconds']
print(f'Validated {len(meta)} narration files, scene durations, and silent demo segments.')
