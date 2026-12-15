import json,subprocess
from pathlib import Path
root=Path('.')
ffmpeg=root/'node_modules/@remotion/compositor-win32-x64-msvc/ffmpeg.exe'
ffprobe=root/'node_modules/@remotion/compositor-win32-x64-msvc/ffprobe.exe'
scenes=json.loads((root/'src/scenes.json').read_text(encoding='utf8'))
folder=root/'out/demo-insert/clips'
expected=sum(s['seconds'] for s in scenes)+3
for i,s in enumerate(scenes):
 clip=folder/f"{i+1:02d}-{s['kind']}.mp4"
 data=json.loads(subprocess.check_output([str(ffprobe),'-v','error','-show_entries','format=duration','-of','json',str(clip)]))
 assert abs(float(data['format']['duration'])-s['seconds'])<.04,(clip,data)
output=root/'out/PresenceGate_Final_WithDemo.mp4'
subprocess.run([str(ffmpeg),'-y','-hide_banner','-loglevel','error','-f','concat','-safe','0','-i',str(folder/'concat.txt'),'-i','out/PresenceGate_NurseRobot_Narration.wav','-map','0:v:0','-map','1:a:0','-c:v','copy','-af','apad','-c:a','aac','-b:a','192k','-t',str(expected),'-movflags','+faststart',str(output)],check=True)
data=json.loads(subprocess.check_output([str(ffprobe),'-v','error','-count_frames','-show_entries','format=duration,size:stream=codec_type,codec_name,width,height,avg_frame_rate,duration,nb_read_frames','-of','json',str(output)]))
assert abs(float(data['format']['duration'])-expected)<.04
video=next(s for s in data['streams'] if s['codec_type']=='video')
assert (video['width'],video['height'],video['avg_frame_rate'])==(1920,1080,'30/1')
assert int(video['nb_read_frames'])==expected*30
assert any(s['codec_type']=='audio' for s in data['streams'])
subprocess.run([str(ffmpeg),'-v','error','-i',str(output),'-map','0:a:0','-c:a','pcm_s16le','-f','null','-'],check=True)
(folder/'verification.json').write_text(json.dumps(data,indent=2),encoding='utf8')
print(json.dumps(data,indent=2))
print('Video, audio, all frames, scene durations verified.')
