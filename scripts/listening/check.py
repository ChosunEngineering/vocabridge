"""만든 듣기 음성을 받아쓰기 모델(Whisper small.en)로 다시 들어 글과 다른 문장을 찾는다.
쓰는 법: python3 scripts/listening/check.py <모델 폴더> [이름표 앞글자 ...]   예: p2
  모델 폴더: github.com/k2-fsa/sherpa-onnx 의 asr-models 에서 받은 sherpa-onnx-whisper-small.en
  필요한 것: ffmpeg, pip install sherpa-onnx
다르다고 나온 문장은 표기 차이(숫자, 하이픈)인지 정말 잘못 읽은 것인지 사람이 확인한다.
"""
import json, os, re, subprocess, sys
import numpy as np
import sherpa_onnx
sys.path.insert(0, os.path.dirname(__file__))
from gen import OUT, ROOT, clips, name

d = sys.argv[1]
r = sherpa_onnx.OfflineRecognizer.from_whisper(encoder=f'{d}/small.en-encoder.int8.onnx', decoder=f'{d}/small.en-decoder.int8.onnx', tokens=f'{d}/small.en-tokens.txt', num_threads=4)
pack = json.load(open(f'{ROOT}/shared/lc-pack.json'))
pick = sys.argv[2:]
if pick: pack['items'] = [x for x in pack['items'] if any(x['id'].startswith(p) for p in pick)]
norm = lambda t: ' '.join(re.sub(r"[^a-z0-9' ]", ' ', t.lower().replace('-', ' ')).split())
bad = n = 0; secs = {}
for v, t in clips(pack):
    raw = subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', f'{OUT}/{name(v, t)}.mp3', '-f', 'f32le', '-ar', '16000', '-ac', '1', '-'], capture_output=True, check=True).stdout
    a = np.frombuffer(raw, np.float32); secs[t] = len(a) / 16000
    if len(t) == 1: continue
    s = r.create_stream(); s.accept_waveform(16000, np.concatenate([np.zeros(4000, np.float32), a, np.zeros(8000, np.float32)])); r.decode_stream(s)
    n += 1
    if norm(s.result.text) != norm(t): bad += 1; print(f'{v} | {t}\n   들림: {s.result.text.strip()}', flush=True)
print(f'문장 {n}개 가운데 글과 다르게 들린 것 {bad}개, 전체 {sum(secs.values()):.0f}초')
