import io, json, math, re, urllib.request, urllib.parse, wave, hashlib
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor

root = Path('.')
base = 'http://127.0.0.1:50021'

SPOKEN_REPLACEMENTS = [
    ('TOBIRAPOLIS', 'トビラポリス'),
    ('PresenceGate', 'プレゼンスゲート'),
    ('TobiraKnock', 'トビラノック'),
    ('AWS IoT Core', 'エーダブリューエスのアイオーティー・コア'),
    ('Raspberry Pi', 'ラズベリーパイ'),
    ('JavaScript', 'ジャバスクリプト'),
    ('PySide6', 'パイサイドシックス'),
    ('Web API', 'ウェブ・エーピーアイ'),
    ('Python', 'パイソン'),
    ('lgpio', 'エルジーピーアイオー'),
    ('Flask', 'フラスク'),
    ('MQTT', 'エムキューティーティー'),
    ('GPIO', 'ジーピーアイオー'),
    ('SNS', 'エスエヌエス'),
    ('TLS', 'ティーエルエス'),
    ('LAN', 'ラン'),
    ('GPU', 'ジーピーユー'),
    ('IoT', 'アイオーティー'),
    ('VR', 'ブイアール'),
    ('AWS', 'エーダブリューエス'),
    ('PC', 'ピーシー'),
    ('IT', 'アイティー'),
    ('UI', 'ユーアイ'),
    ('3D', 'スリーディー'),
    ('OFF', 'オフ'),
    ('ON', 'オン'),
    ('ペルチェ素子', 'ペルチェそし'),
    ('最初に行っていた', '最初におこなっていた'),
    ('1000ミリ秒', 'せんミリ秒'),
    ('約1秒間', 'やくいちびょうかん'),
    ('15日後', 'じゅうごにちご'),
    ('60秒間', 'ろくじゅうびょうかん'),
    ('60秒', 'ろくじゅうびょう'),
    ('2ステップ', 'ツーステップ'),
    ('1台・1言語', 'いちだい・いちげんご'),
    ('1台', 'いちだい'),
    ('4種類', 'よんしゅるい'),
    ('・', '、'),
]


def to_spoken(text: str) -> str:
    spoken = text
    for src, dst in SPOKEN_REPLACEMENTS:
        spoken = spoken.replace(src, dst)
    return spoken


def split_sentences(part: str) -> list[str]:
    """Split a highlight part into sentences keeping trailing punctuation."""
    items = [s.strip() for s in re.split(r'(?<=。)', part.strip()) if s.strip()]
    return items


def split_subtitle_clauses(sentence: str, max_chars: int = 38) -> list[str]:
    """Split a long sentence into readable subtitle lines at commas if needed."""
    if len(sentence) <= max_chars:
        return [sentence]
    # Split keeping commas
    chunks = [c for c in re.split(r'(?<=、)', sentence) if c]
    if len(chunks) <= 1:
        return [sentence]
    # Balance into 2 (or more) lines near max_chars
    lines: list[str] = []
    cur = ''
    for chunk in chunks:
        if cur and len(cur) + len(chunk) > max_chars:
            lines.append(cur)
            cur = chunk
        else:
            cur += chunk
    if cur:
        lines.append(cur)
    # Avoid tiny trailing orphan (< 10 chars)
    if len(lines) >= 2 and len(lines[-1]) < 10:
        lines[-2] += lines[-1]
        lines.pop()
    return lines


def query_clause_durations(query: dict, clauses: list[str], total_sec: float) -> list[float]:
    """Estimate exact duration of each clause using VOICEVOX accent_phrases and pause_mora."""
    if len(clauses) == 1:
        return [total_sec]
    speed = query.get('speedScale', 1.0) or 1.0
    # Gather phrase durations and positions where pause_mora exists
    phrase_durs = []
    pause_indices = []
    for i, ap in enumerate(query.get('accent_phrases', [])):
        dur = 0.0
        for m in ap.get('moras', []):
            dur += (m.get('consonant_length') or 0.0) + (m.get('vowel_length') or 0.0)
        pm = ap.get('pause_mora')
        if pm:
            dur += (pm.get('consonant_length') or 0.0) + (pm.get('vowel_length') or 0.0)
            pause_indices.append(i)
        phrase_durs.append(dur / speed)
    pre = (query.get('prePhonemeLength') or 0.0) / speed
    post = (query.get('postPhonemeLength') or 0.0) / speed
    raw_total = pre + sum(phrase_durs) + post
    scale = total_sec / raw_total if raw_total > 0 else 1.0

    # Target cumulative character ratios for clause boundaries
    total_chars = sum(len(c) for c in clauses)
    target_ratios = []
    acc = 0
    for c in clauses[:-1]:
        acc += len(c)
        target_ratios.append(acc / total_chars)

    # Cumulative time ratios at each phrase boundary
    cum = []
    t = pre
    for d in phrase_durs:
        t += d
        cum.append(t / raw_total if raw_total > 0 else 0.0)

    # Prefer pause_mora indices when available and reasonably close to target ratio
    boundary_times = [0.0]
    prev_idx = -1
    for ratio in target_ratios:
        candidates = [idx for idx in pause_indices if idx > prev_idx and idx < len(phrase_durs) - 1]
        best_idx = None
        if candidates:
            best_idx = min(candidates, key=lambda idx: abs(cum[idx] - ratio))
            if abs(cum[best_idx] - ratio) > 0.22:
                best_idx = None
        if best_idx is not None:
            prev_idx = best_idx
            boundary_times.append((pre + sum(phrase_durs[: best_idx + 1])) * scale)
        else:
            boundary_times.append(ratio * total_sec)
    boundary_times.append(total_sec)

    durations = []
    for a, b in zip(boundary_times[:-1], boundary_times[1:]):
        durations.append(max(0.2, b - a))
    # Normalize to total_sec
    s = sum(durations)
    return [d * (total_sec / s) for d in durations]


def api(route, params=None, data=None):
    url = base + route + ('?' + urllib.parse.urlencode(params) if params else '')
    req = urllib.request.Request(
        url,
        data=data if data is not None else b'',
        headers={'Content-Type': 'application/json'},
    )
    with urllib.request.urlopen(req, timeout=240) as res:
        return res.read()


speakers = json.loads(urllib.request.urlopen(base + '/speakers').read())
speaker = next(s for s in speakers if s['name'] == 'ナースロボ＿タイプＴ')
style = next(s for s in speaker['styles'] if s['name'] == 'ノーマル')

scenes = json.loads((root / 'src/scenes.json').read_text(encoding='utf-8-sig'))
md = (root / 'documents/最終発表_ナレーション台本.md').read_text(encoding='utf-8-sig')
sections = re.split(r'^## .+\n', md, flags=re.M)[1:]
assert len(sections) == len(scenes), f'Mismatch: {len(sections)} sections vs {len(scenes)} scenes'

folder = root / 'public/narration-final'
folder.mkdir(exist_ok=True)
(root / 'out').mkdir(exist_ok=True)

metadata = []
tracks = []
timeline = bytearray()
sample_rate = 24000
fps = 30
lead_frames = 20

old_tracks_path = root / 'src/narrationTracks.json'
old_tracks = (
    {track['sceneId']: track for track in json.loads(old_tracks_path.read_text(encoding='utf8'))}
    if old_tracks_path.exists()
    else {}
)
old_meta_path = root / 'documents/voicevox-narration.json'
old_metadata = (
    {item['sceneId']: item for item in json.loads(old_meta_path.read_text(encoding='utf8'))}
    if old_meta_path.exists()
    else {}
)


def synthesize_sentence(sentence: str):
    spoken = to_spoken(sentence)
    query = json.loads(api('/audio_query', {'text': spoken, 'speaker': style['id']}))
    query.update(
        outputSamplingRate=sample_rate,
        outputStereo=False,
        prePhonemeLength=0.05,
        postPhonemeLength=0.05,
        speedScale=1.05,
    )
    data = api('/synthesis', {'speaker': style['id']}, json.dumps(query).encode())
    with wave.open(io.BytesIO(data), 'rb') as w:
        assert (w.getnchannels(), w.getsampwidth(), w.getframerate()) == (1, 2, sample_rate)
        frames = w.readframes(w.getnframes())
        dur = w.getnframes() / sample_rate
        return sentence, query, frames, dur


for scene, section in zip(scenes, sections):
    text = section.strip()
    if scene['kind'] in ('demo', 'knockDemo'):
        tracks.append(
            dict(
                sceneId=scene['kind'],
                file=None,
                fromFrame=lead_frames,
                version='',
                highlightFrames=[],
                subtitles=[],
            )
        )
        timeline.extend(bytes(scene['seconds'] * sample_rate * 2))
        continue

    parts = text.split('｜')
    previous = old_metadata.get(scene['kind'], {})
    track = old_tracks.get(scene['kind'], {})

    if (
        previous.get('text') == text
        and abs((previous.get('speedScale') or 0) - 1.05) < 1e-6
        and track.get('highlightFrames')
        and track.get('subtitles')
        and (folder / (scene['kind'] + '.wav')).exists()
    ):
        wav = (folder / (scene['kind'] + '.wav')).read_bytes()
        query_out = json.loads((folder / (scene['kind'] + '.query.json')).read_text(encoding='utf8'))
        with wave.open(io.BytesIO(wav), 'rb') as w:
            pcm = w.readframes(w.getnframes())
            duration = w.getnframes() / sample_rate
        cues = track['highlightFrames']
        if scene['kind'] == 'opening':
            cues = [0] + cues
        subtitles = track['subtitles']
    else:
        part_sentences = [split_sentences(p) for p in parts]
        flat_sentences = [s for group in part_sentences for s in group]
        with ThreadPoolExecutor(max_workers=3) as pool:
            synth_results = list(pool.map(synthesize_sentence, flat_sentences))

        pcm = bytearray()
        cues = []
        subtitles = []
        queries = []
        res_idx = 0

        for part_index, sentences in enumerate(part_sentences):
            if part_index > 0:
                gap = 1.6 if scene['kind'] == 'closing' and part_index == 3 else 0.25
                pcm.extend(bytes(round(gap * sample_rate) * 2))
            if scene['kind'] == 'opening' and part_index == 1:
                target_bytes = round((6.0 - lead_frames / fps) * sample_rate) * 2
                if target_bytes > len(pcm):
                    pcm.extend(bytes(target_bytes - len(pcm)))
            cues.append(lead_frames + round((len(pcm) / 2 / sample_rate + 0.05) * fps))

            for sent_index, _ in enumerate(sentences):
                if sent_index > 0:
                    pcm.extend(bytes(round(0.18 * sample_rate) * 2))
                sentence, query, seg_pcm, seg_dur = synth_results[res_idx]
                res_idx += 1
                queries.append(query)

                sent_start_sec = len(pcm) / 2 / sample_rate
                pcm.extend(seg_pcm)

                clauses = split_subtitle_clauses(sentence)
                clause_durs = query_clause_durations(query, clauses, seg_dur)
                t_cursor = sent_start_sec
                for clause, c_dur in zip(clauses, clause_durs):
                    start_f = lead_frames + round(t_cursor * fps)
                    end_f = lead_frames + round((t_cursor + c_dur) * fps) + 4
                    subtitles.append(
                        dict(
                            startFrame=start_f,
                            endFrame=end_f,
                            text=clause,
                        )
                    )
                    t_cursor += c_dur

        # Prevent adjacent subtitles from overlapping
        for i in range(len(subtitles) - 1):
            if subtitles[i]['endFrame'] > subtitles[i + 1]['startFrame']:
                subtitles[i]['endFrame'] = subtitles[i + 1]['startFrame']

        duration = len(pcm) / 2 / sample_rate
        buffer = io.BytesIO()
        with wave.open(buffer, 'wb') as w:
            w.setnchannels(1)
            w.setsampwidth(2)
            w.setframerate(sample_rate)
            w.writeframes(pcm)
        wav = buffer.getvalue()
        query_out = {'speedScale': 1.05, 'segments': queries}

    scene['seconds'] = math.ceil(duration + lead_frames / fps + 1.0)
    (folder / (scene['kind'] + '.wav')).write_bytes(wav)
    (folder / (scene['kind'] + '.query.json')).write_text(
        json.dumps(query_out, ensure_ascii=False, indent=2), encoding='utf8'
    )
    tracks.append(
        dict(
            sceneId=scene['kind'],
            file='narration-final/' + scene['kind'] + '.wav',
            fromFrame=lead_frames,
            version=hashlib.sha256(wav).hexdigest()[:12],
            highlightFrames=cues[1:] if scene['kind'] == 'opening' else cues[:3],
            subtitles=subtitles,
        )
    )
    metadata.append(
        dict(
            sceneId=scene['kind'],
            text=text,
            durationSeconds=duration,
            sceneSeconds=scene['seconds'],
            speedScale=query_out['speedScale'],
            speaker=speaker['name'],
            style=style['name'],
            speakerId=style['id'],
        )
    )
    lead = round(lead_frames / fps * sample_rate) * 2
    chunk = bytes(lead) + pcm
    timeline.extend(chunk + bytes(scene['seconds'] * sample_rate * 2 - len(chunk)))
    print(
        scene['kind'],
        round(duration, 2),
        's ->',
        scene['seconds'],
        's,',
        len(subtitles),
        'subtitles',
        flush=True,
    )

(root / 'src/scenes.json').write_text(
    json.dumps(scenes, ensure_ascii=False, indent=2) + '\n', encoding='utf8'
)
intro = re.split(r'^## .+\n', md, maxsplit=1, flags=re.M)[0]
updated_sections = [
    f"## {scene['label']} / {scene['seconds']}秒\n\n{section.strip()}\n\n"
    for scene, section in zip(scenes, sections, strict=True)
]
(root / 'documents/最終発表_ナレーション台本.md').write_text(
    intro + ''.join(updated_sections), encoding='utf8'
)
(root / 'src/narrationTracks.json').write_text(
    json.dumps(tracks, ensure_ascii=False, indent=2) + '\n', encoding='utf8'
)
(root / 'documents/voicevox-narration.json').write_text(
    json.dumps(metadata, ensure_ascii=False, indent=2) + '\n', encoding='utf8'
)
with wave.open(str(root / 'out/PresenceGate_NurseRobot_Narration.wav'), 'wb') as w:
    w.setnchannels(1)
    w.setsampwidth(2)
    w.setframerate(sample_rate)
    w.writeframes(timeline)
print('Generated narration with full scene-aligned timeline and synced subtitles.', flush=True)
