/**
 * VocaBridge Neural TTS Proxy (Cloudflare Workers Web-Standard Runtime)
 * - Supports open-weight Kokoro-82M (env.KOKORO_TTS_URL, OpenAI-compatible /v1/audio/speech)
 * - Falls back to Google Cloud Neural2 TTS (env.GOOGLE_TTS_API_KEY)
 * - Uses Web Uint8Array + AbortController timeout + 30-day CDN caching
 */
function base64ToUint8Array(b64) {
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes;
}

export default {
  async fetch(request, env) {
    if (request.method !== 'GET') {
      return Response.json({ error: 'Method not allowed' }, { status: 405 });
    }
    const { searchParams } = new URL(request.url);
    const text = (searchParams.get('text') || '').trim().slice(0, 180);
    const accent = searchParams.get('accent') === 'uk' ? 'en-GB' : 'en-US';
    const rate = Math.min(1.2, Math.max(0.5, parseFloat(searchParams.get('rate') || '0.95') || 0.95));

    if (!text) {
      return Response.json({ error: 'Missing text parameter' }, { status: 400 });
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    try {
      if (env && env.KOKORO_TTS_URL) {
        const kokoroVoice = accent === 'en-GB' ? 'bf_emma' : 'af_heart';
        const kRes = await fetch(`${env.KOKORO_TTS_URL.replace(/\/+$/, '')}/v1/audio/speech`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: controller.signal,
          body: JSON.stringify({ model: 'kokoro', input: text, voice: kokoroVoice, speed: rate, response_format: 'mp3' })
        });
        if (kRes.ok) {
          const buf = new Uint8Array(await kRes.arrayBuffer());
          return new Response(buf, {
            status: 200,
            headers: { 'Content-Type': 'audio/mpeg', 'Cache-Control': 'public, max-age=2592000' }
          });
        }
      }

      const apiKey = env && env.GOOGLE_TTS_API_KEY;
      if (!apiKey) {
        return Response.json({ error: 'TTS service not configured' }, { status: 503 });
      }
      const voiceName = accent === 'en-GB' ? 'en-GB-Neural2-B' : 'en-US-Neural2-J';
      const ttsRes = await fetch(`https://texttospeech.googleapis.com/v1/text:synthesize?key=${encodeURIComponent(apiKey)}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          input: { text },
          voice: { languageCode: accent, name: voiceName },
          audioConfig: { audioEncoding: 'MP3', speakingRate: rate }
        })
      });
      if (!ttsRes.ok) {
        return Response.json({ error: 'Upstream TTS error', status: ttsRes.status }, { status: 502 });
      }
      const data = await ttsRes.json();
      const audioBytes = base64ToUint8Array(data.audioContent || '');
      return new Response(audioBytes, {
        status: 200,
        headers: { 'Content-Type': 'audio/mpeg', 'Cache-Control': 'public, max-age=2592000' }
      });
    } catch (err) {
      return Response.json({ error: 'TTS request timeout or network error' }, { status: 504 });
    } finally {
      clearTimeout(timer);
    }
  }
};
