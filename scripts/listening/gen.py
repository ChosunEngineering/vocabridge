"""듣기 음성 만들기. shared/lc-pack.json 의 모든 문장을 media/audio/v1/<이름>.mp3 로 만든다.
쓰는 법: python3 scripts/listening/gen.py <모델 폴더> [--all]
  모델 폴더: kokoro-v1.0.onnx, voices-v1.0.bin (github.com/thewh1teagle/kokoro-onnx 의 model-files-v1.0), cmudict.dict
  필요한 것: ffmpeg, pip install kokoro-onnx soundfile
이미 있는 파일은 건너뛴다. 끝나면 media/audio/v1/list.json 과 발음 사전(media/pron/dict-v1.json)의 빠진 낱말을 채운다.
이름 규칙은 shared/listen.mjs 의 vbLcClip 과 같다: 'lc1|목소리|글' 의 FNV-1a (끝 문장부호를 떼고 소문자로).
"""
import json, os, re, subprocess, sys
import numpy as np
from concurrent.futures import ThreadPoolExecutor

ROOT = os.path.join(os.path.dirname(__file__), '..', '..')
OUT = os.path.join(ROOT, 'media/audio/v1')
LETTER = {'A': 'ˈA', 'B': 'bˈi', 'C': 'sˈi', 'D': 'dˈi'}
FIX = {'p.m.': 'P M', 'a.m.': 'A M'}

def plain(t): return re.sub(r'[\[\]]', '', t)

def name(voice, text):
    s = re.sub(r'[.!?,;:\s]+$', '', f'lc1|{voice}|{text}').lower()
    h = 0x811c9dc5
    for b in s.encode(): h = ((h ^ b) * 0x01000193) & 0xffffffff
    return '%08x' % h

def clips(pack):
    """(목소리, 글) 목록. 화면에 나오는 모든 듣기 버튼이 여기 있어야 한다."""
    out = []
    for it in pack['items']:
        for ln in it.get('lines', []): out.append((ln['v'], plain(ln['t'])))
        if it['part'] < 3:
            v = it['optVoice']
            for o in it['asks'][0]['opts']: out.append((v, plain(o['t'])))
            for c in 'ABCD'[:len(it['asks'][0]['opts'])]: out.append((v, c))
    return list(dict.fromkeys(out))

def finish(a, sr):
    e = np.abs(a); w = sr // 100
    m = np.array([e[i:i + w].max() for i in range(0, max(1, len(e) - w), w)])
    k = np.where(m > 0.012 * max(1e-6, m.max()))[0]
    a = a[max(0, k[0] * w - w * 3):min(len(a), k[-1] * w + w * 12)].copy()
    a[:240] *= np.linspace(0, 1, 240); a[-960:] *= np.linspace(1, 0, 960)
    loud = np.sqrt(np.mean(a[np.abs(a) > 0.01] ** 2))
    return np.clip(a * min(0.11 / max(loud, 1e-6), 0.92 / np.abs(a).max()), -1, 1)

def words(pack):
    out = set()
    for it in pack['items']:
        for t in [l['t'] for l in it.get('lines', [])] + [o['t'] for a in it['asks'] for o in a['opts']]:
            out |= set(re.findall(r"[a-zé]+(?:'[a-z]+)*", plain(t).lower().replace('’', "'")))
    return out

if __name__ == '__main__':
    models = sys.argv[1]
    pack = json.load(open(os.path.join(ROOT, 'shared/lc-pack.json')))
    todo = [(v, t) for v, t in clips(pack) if '--all' in sys.argv or not os.path.exists(f'{OUT}/{name(v, t)}.mp3')]
    if todo:
        from kokoro_onnx import Kokoro
        k = Kokoro(f'{models}/kokoro-v1.0.onnx', f'{models}/voices-v1.0.bin')
        def one(job):
            v, t = job
            say = LETTER.get(t, t)
            for a, b in FIX.items(): say = say.replace(a, b)
            a, sr = k.create(say, voice=v, speed=1.0, lang='en-gb' if v[0] == 'b' else 'en-us', is_phonemes=t in LETTER)
            f = f'{OUT}/{name(v, t)}.mp3'
            subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'f32le', '-ar', str(sr), '-ac', '1', '-i', '-', '-c:a', 'libmp3lame', '-b:a', '48k', '-write_xing', '0', '-id3v2_version', '0', f], input=finish(a, sr).astype(np.float32).tobytes(), check=True)
        for j in todo: one(j)
    print('made', len(todo))
    names = sorted(f[:-4] for f in os.listdir(OUT) if f.endswith('.mp3'))
    old = json.load(open(f'{OUT}/list.json'))
    json.dump({**old, 'names': ''.join(names)}, open(f'{OUT}/list.json', 'w'), separators=(',', ':'))
    # 발음 사전: 이미 있는 낱말은 건드리지 않는다
    cmu = {}
    for l in open(f'{models}/cmudict.dict', encoding='latin1'):
        p = l.split('#')[0].split()
        if p: cmu.setdefault(re.sub(r'\(\d\)$', '', p[0]), []).append(' '.join(p[1:]))
    f = os.path.join(ROOT, 'media/pron/dict-v1.json')
    d = json.load(open(f)); own = {'northside': 'N AO1 R TH S AY2 D', 'ms': 'M IH1 Z', 'mr': 'M IH1 S T ER0'}; miss = []
    for w in sorted(words(pack)):
        if w in d: continue
        if w in own: d[w] = own[w]
        elif w in cmu: d[w] = '|'.join(dict.fromkeys(cmu[w][:4]))
        else: miss.append(w)
    json.dump(d, open(f, 'w'), separators=(',', ':'), ensure_ascii=False)
    print('발음을 찾지 못한 낱말:', miss)
