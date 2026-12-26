// 미리 녹음해 둔 단어·표현 음성 (media/audio/v1/<이름>.mp3). 누를 때마다 서버에서 만들지 않고 파일을 바로 튼다.
//  이름 = 글을 소문자로 바꾸고 끝 문장부호를 뗀 뒤 FNV-1a 32비트. 만드는 법은 docs/pronunciation.md

const VB_VOICE_DIR = '../media/audio/v1/';
const VB_VOICE_CACHE = 'vb-audio-v1';
const VB_VOICE_KEEP = 80;
const vbVoice = { names: null, wait: null, urls: new Map(), loading: new Map() };

export function vbVoiceName(text) {
  let h = 0x811c9dc5;
  new TextEncoder().encode(String(text || '').replace(/[.!?,;:\s]+$/, '').toLowerCase()).forEach((b) => { h = Math.imul(h ^ b, 0x01000193) >>> 0; });
  return h.toString(16).padStart(8, '0');
}

/** 녹음된 파일 목록. 이름 8자를 이어 붙인 한 줄이다. */
function vbVoiceList() {
  if (!vbVoice.wait) {
    vbVoice.wait = fetch(`${VB_VOICE_DIR}list.json`).then((r) => { if (!r.ok) throw new Error('list'); return r.json(); })
      .then((d) => { vbVoice.names = new Set(d.names.match(/.{8}/g)); return vbVoice.names; }).catch(() => { vbVoice.wait = null; return null; });
  }
  return vbVoice.wait;
}

/** 재생할 주소(blob). 기기에 저장된 것이 있으면 그것을, 없으면 받아서 저장한다. 녹음이 없으면 null */
function vbVoiceUrl(text) { return vbVoiceUrlByName(vbVoiceName(text)); }

async function vbVoiceUrlByName(name) {
  const kept = vbVoice.urls.get(name);
  if (kept) { vbVoice.urls.delete(name); vbVoice.urls.set(name, kept); return kept; }
  if (!vbVoice.names) await vbVoiceList();
  if (!vbVoice.names || !vbVoice.names.has(name)) return null;
  if (!vbVoice.loading.has(name)) {
    vbVoice.loading.set(name, (async () => {
      const url = `${VB_VOICE_DIR}${name}.mp3`;
      const cache = typeof caches === 'undefined' ? null : await caches.open(VB_VOICE_CACHE).catch(() => null);
      let res = cache && await cache.match(url);
      if (!res) {
        res = await fetch(url);
        if (!res.ok) return null;
        if (cache) await cache.put(url, res.clone()).catch(() => {});
      }
      const blob = URL.createObjectURL(await res.blob());
      vbVoice.urls.set(name, blob);
      if (vbVoice.urls.size > VB_VOICE_KEEP) {
        const [old, was] = vbVoice.urls.entries().next().value;
        vbVoice.urls.delete(old);
        URL.revokeObjectURL(was);
      }
      return blob;
    })().catch(() => null).finally(() => vbVoice.loading.delete(name)));
  }
  return vbVoice.loading.get(name);
}

/** 곧 들을 말을 미리 받아 둔다 (한 번에 4개씩) */
function vbVoiceReady(texts) {
  if (typeof vbIsServerKokoroOn === 'function' && !vbIsServerKokoroOn()) return;
  const line = [...new Set(texts)].slice(0, 40).map(vbNormalizeSpeechText).filter(Boolean);
  const next = async () => { while (line.length) await vbVoiceUrl(line.shift()); };
  for (let i = 0; i < 4; i += 1) next();
}
/** 녹음이 없는 문장은 화면에 나올 때 서버에 미리 부탁해, 누를 때 기다리지 않게 한다 */
let vbVoiceAsked = '';
async function vbVoiceAhead(text) {
  const clean = vbNormalizeSpeechText(text);
  if (!clean || clean === vbVoiceAsked || !vbIsServerKokoroOn() || clean.length > 460) return;
  vbVoiceAsked = clean;
  if (await vbVoiceUrl(clean)) return;
  const key = `af_heart|1.00|${clean}`;
  if (vbKokoroAudioCache.has(key)) return;
  const res = await fetch(`${VB_KOKORO_ENDPOINT}?${new URLSearchParams({ text: clean, voice: 'af_heart', speed: '1.00' })}`).catch(() => null);
  if (res && res.ok && (res.headers.get('content-type') || '').includes('audio') && !vbKokoroAudioCache.has(key)) vbKokoroAudioCache.set(key, URL.createObjectURL(await res.blob()));
}

if (typeof window !== 'undefined' && typeof fetch === 'function' && /^https?:$/.test(window.location ? window.location.protocol : '')) setTimeout(vbVoiceList, 1500);
