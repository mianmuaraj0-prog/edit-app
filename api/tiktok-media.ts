// Vercel Serverless Endpoint for listing an authenticated TikTok creator's accessible videos via Display API.

interface TikTokMediaRequest {
  accessToken: string;
  maxCount?: number;
}

export async function POST(request: Request): Promise<Response> {
  try {
    const body = (await request.json()) as Partial<TikTokMediaRequest>;
    const accessToken = body.accessToken?.trim();
    if (!accessToken) {
      return new Response(JSON.stringify({ ok: false, error: 'Missing TikTok accessToken.' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    const resp = await fetch(
      'https://open.tiktokapis.com/v2/video/list/?fields=id,title,video_description,duration,cover_image_url,share_url,embed_link,create_time',
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          max_count: Math.min(20, Math.max(1, body.maxCount ?? 12))
        })
      }
    );

    const payload = (await resp.json()) as {
      data?: {
        videos?: Array<{
          id: string;
          title?: string;
          video_description?: string;
          duration?: number;
          cover_image_url?: string;
          share_url?: string;
          embed_link?: string;
          create_time?: number;
        }>;
      };
      error?: { code?: string; message?: string };
    };

    if (!resp.ok || (payload.error?.code && payload.error.code !== 'ok')) {
      return new Response(
        JSON.stringify({
          ok: false,
          error: payload.error?.message || `TikTok video list request failed (${resp.status}).`
        }),
        { status: resp.status || 400, headers: { 'Content-Type': 'application/json' } }
      );
    }

    const items = (payload.data?.videos || []).map((v) => ({
      id: v.id,
      title: v.title || v.video_description || 'TikTok Video',
      coverImageUrl: v.cover_image_url,
      shareUrl: v.share_url,
      embedLink: v.embed_link,
      durationSec: Number(v.duration || 15),
      createdAt: (v.create_time || 0) * 1000
    }));

    return new Response(JSON.stringify({ ok: true, items }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' }
    });
  } catch (err) {
    return new Response(
      JSON.stringify({ ok: false, error: err instanceof Error ? err.message : 'Failed to fetch TikTok media' }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    );
  }
}
