// VocaBridge v9.5 Server-Side Kokoro-82M TTS Proxy (Zero client download, 24kHz studio audio)
const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
};

const ALLOWED_VOICES = new Set(["af_heart", "af_bella", "am_michael", "bf_emma", "bm_george"]);
const HF_BASE = "https://hexgrad-kokoro-tts.hf.space";
const UA = "Mozilla/5.0 (compatible; VocaBridge-TTS/9.5)";

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: CORS_HEADERS });
  }

  try {
    let text = "";
    let voice = "af_heart";
    let speed = 0.95;

    if (req.method === "GET") {
      const u = new URL(req.url);
      text = (u.searchParams.get("text") || "").trim();
      voice = (u.searchParams.get("voice") || "af_heart").trim();
      speed = Number(u.searchParams.get("speed") || "0.95");
    } else if (req.method === "POST") {
      const body = await req.json();
      text = String(body?.text || "").trim();
      voice = String(body?.voice || "af_heart").trim();
      speed = Number(body?.speed ?? 0.95);
    } else {
      return new Response("Method Not Allowed", { status: 405, headers: CORS_HEADERS });
    }

    if (!text || text.length > 600) {
      return new Response(JSON.stringify({ error: "text must be 1..600 chars" }), {
        status: 400,
        headers: { ...CORS_HEADERS, "Content-Type": "application/json" },
      });
    }
    if (!ALLOWED_VOICES.has(voice)) voice = "af_heart";
    if (!Number.isFinite(speed)) speed = 0.95;
    speed = Math.max(0.6, Math.min(1.35, speed));

    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 14000);

    try {
      const sessionHash = crypto.randomUUID().replace(/-/g, "").slice(0, 12);
      const joinRes = await fetch(`${HF_BASE}/gradio_api/queue/join`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "User-Agent": UA },
        body: JSON.stringify({
          data: [text, voice, speed],
          event_data: null,
          fn_index: 9,
          trigger_id: 22,
          session_hash: sessionHash,
        }),
        signal: ctrl.signal,
      });
      if (!joinRes.ok) {
        return new Response(JSON.stringify({ error: `upstream join ${joinRes.status}` }), {
          status: 502,
          headers: { ...CORS_HEADERS, "Content-Type": "application/json" },
        });
      }

      const sseRes = await fetch(`${HF_BASE}/gradio_api/queue/data?session_hash=${sessionHash}`, {
        headers: { Accept: "text/event-stream", "User-Agent": UA },
        signal: ctrl.signal,
      });
      if (!sseRes.ok || !sseRes.body) {
        return new Response(JSON.stringify({ error: `upstream sse ${sseRes.status}` }), {
          status: 502,
          headers: { ...CORS_HEADERS, "Content-Type": "application/json" },
        });
      }

      const reader = sseRes.body.getReader();
      const dec = new TextDecoder();
      let buf = "";
      let audioUrl = "";

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buf += dec.decode(value, { stream: true });
        const lines = buf.split("\n");
        buf = lines.pop() || "";
        for (const rawLine of lines) {
          const line = rawLine.trim();
          if (!line.startsWith("data:")) continue;
          try {
            const evt = JSON.parse(line.slice(5).trim());
            if (evt.msg === "process_completed") {
              const first = evt?.output?.data?.[0];
              audioUrl = first?.url || (first?.path ? `${HF_BASE}/gradio_api/file=${first.path}` : "");
              break;
            }
          } catch (_) {}
        }
        if (audioUrl) {
          try { reader.cancel(); } catch (_) {}
          break;
        }
      }

      if (!audioUrl) {
        return new Response(JSON.stringify({ error: "no audio returned" }), {
          status: 502,
          headers: { ...CORS_HEADERS, "Content-Type": "application/json" },
        });
      }

      const wavRes = await fetch(audioUrl, { headers: { "User-Agent": UA }, signal: ctrl.signal });
      if (!wavRes.ok) {
        return new Response(JSON.stringify({ error: `audio fetch ${wavRes.status}` }), {
          status: 502,
          headers: { ...CORS_HEADERS, "Content-Type": "application/json" },
        });
      }
      const wavBuf = await wavRes.arrayBuffer();
      return new Response(wavBuf, {
        status: 200,
        headers: {
          ...CORS_HEADERS,
          "Content-Type": "audio/wav",
          "Cache-Control": "public, max-age=604800, immutable",
        },
      });
    } finally {
      clearTimeout(timer);
    }
  } catch (err) {
    return new Response(JSON.stringify({ error: String(err) }), {
      status: 502,
      headers: { ...CORS_HEADERS, "Content-Type": "application/json" },
    });
  }
});
