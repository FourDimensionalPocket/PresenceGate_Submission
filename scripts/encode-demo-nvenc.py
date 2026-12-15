import subprocess, sys
import numpy as np
from pathlib import Path

ffmpeg = str(Path('node_modules/@remotion/compositor-win32-x64-msvc/ffmpeg.exe'))
inp, outp, seconds_s, is_portrait_s = sys.argv[1], sys.argv[2], sys.argv[3], sys.argv[4]
seconds = int(seconds_s)
is_portrait = is_portrait_s == '1'
total_frames = seconds * 30

W, H = 1920, 1080
if is_portrait:
    sw, sh = 608, 1080
    x0 = (W - sw) // 2  # 656 (even)
else:
    sw, sh = 1920, 1080
    x0 = 0

dec_cmd = [
    ffmpeg, '-hide_banner', '-loglevel', 'error',
    '-i', inp,
    '-vf', f'scale={sw}:{sh},format=yuv420p',
    '-r', '30',
    '-f', 'rawvideo', '-pix_fmt', 'yuv420p', '-'
]
enc_cmd = [
    ffmpeg, '-y', '-hide_banner', '-loglevel', 'error',
    '-f', 'rawvideo', '-pix_fmt', 'yuv420p', '-s', f'{W}x{H}', '-r', '30', '-i', '-',
    '-i', inp,
    '-map', '0:v:0', '-map', '1:a:0',
    '-af', 'aresample=48000,aformat=channel_layouts=stereo,apad',
    '-t', str(seconds),
    '-c:v', 'h264_nvenc', '-preset', 'p4', '-cq', '19',
    '-pix_fmt', 'yuv420p', '-r', '30', '-video_track_timescale', '15360',
    '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-ac', '2',
    outp
]

dec = subprocess.Popen(dec_cmd, stdout=subprocess.PIPE)
enc = subprocess.Popen(enc_cmd, stdin=subprocess.PIPE)

y_in_size = sw * sh
uv_in_size = (sw // 2) * (sh // 2)
frame_in_size = y_in_size + 2 * uv_in_size

out_y = np.zeros((H, W), dtype=np.uint8)
out_u = np.full((H // 2, W // 2), 128, dtype=np.uint8)
out_v = np.full((H // 2, W // 2), 128, dtype=np.uint8)

last_out_bytes = None
written = 0

while written < total_frames:
    buf = dec.stdout.read(frame_in_size)
    if len(buf) < frame_in_size:
        break
    if is_portrait:
        arr = np.frombuffer(buf, dtype=np.uint8)
        y = arr[:y_in_size].reshape((sh, sw))
        u = arr[y_in_size:y_in_size + uv_in_size].reshape((sh // 2, sw // 2))
        v = arr[y_in_size + uv_in_size:].reshape((sh // 2, sw // 2))
        out_y[:, x0:x0 + sw] = y
        out_u[:, x0 // 2:(x0 + sw) // 2] = u
        out_v[:, x0 // 2:(x0 + sw) // 2] = v
        out_bytes = out_y.tobytes() + out_u.tobytes() + out_v.tobytes()
    else:
        out_bytes = buf
    last_out_bytes = out_bytes
    enc.stdin.write(out_bytes)
    written += 1

while written < total_frames and last_out_bytes is not None:
    enc.stdin.write(last_out_bytes)
    written += 1

dec.stdout.close()
enc.stdin.close()
dec.wait()
rc = enc.wait()
if rc != 0:
    raise SystemExit(rc)
print(f'Encoded {outp}: {written} frames ({seconds}s) via NVENC', flush=True)
