// Vercel Serverless Proxy for Gemini API so GEMINI_API_KEY stays private on server.
// Set GEMINI_API_KEY in Vercel Project Environment Variables.

interface GeminiProxyBody {
  parts: Array<{ text?: string; inlineData?: { mimeType: string; data: string } }>;
  temperature?: number;
}

export async function POST(request: Request): Promise<Response> {
  try {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return new Response(
        JSON.stringify({ ok: false, configured: false, error: 'Server GEMINI_API_KEY not configured.' }),
        { status: 501, headers: { 'Content-Type': 'application/json' } }
      );
    }

    const body = (await request.json()) as Partial<GeminiProxyBody>;
    if (!body.parts || !Array.isArray(body.parts) || body.parts.length === 0) {
      return new Response(JSON.stringify({ ok: false, error: 'Missing prompt parts.' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    const resp = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: body.parts }],
          generationConfig: {
            responseMimeType: 'application/json',
            temperature: body.temperature ?? 0.45
          }
        })
      }
    );

    if (!resp.ok) {
      const errText = await resp.text();
      return new Response(
        JSON.stringify({ ok: false, configured: true, error: `Gemini error (${resp.status}): ${errText.slice(0, 140)}` }),
        { status: resp.status, headers: { 'Content-Type': 'application/json' } }
      );
    }

    const data = await resp.json();
    const raw = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!raw) {
      return new Response(JSON.stringify({ ok: false, configured: true, error: 'Gemini returned empty JSON.' }), {
        status: 502,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    return new Response(JSON.stringify({ ok: true, configured: true, result: JSON.parse(raw) }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' }
    });
  } catch (err) {
    return new Response(
      JSON.stringify({ ok: false, error: err instanceof Error ? err.message : 'Gemini proxy failed' }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    );
  }
}
