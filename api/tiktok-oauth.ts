// Vercel Serverless Endpoint for TikTok OAuth 2.0 + PKCE token exchange & user profile lookup.
// Requires TIKTOK_CLIENT_KEY and TIKTOK_CLIENT_SECRET in Vercel Environment Variables.

interface TikTokTokenBody {
  code: string;
  redirectUri: string;
  codeVerifier: string;
  clientKey?: string;
}

export async function POST(request: Request): Promise<Response> {
  try {
    const body = (await request.json()) as Partial<TikTokTokenBody>;
    const clientKey = process.env.TIKTOK_CLIENT_KEY || body.clientKey?.trim();
    const clientSecret = process.env.TIKTOK_CLIENT_SECRET;

    if (!clientKey || !clientSecret) {
      return new Response(
        JSON.stringify({
          ok: false,
          configured: false,
          error:
            'TikTok server credentials (TIKTOK_CLIENT_KEY and TIKTOK_CLIENT_SECRET) are not configured in Vercel Environment Variables.'
        }),
        { status: 501, headers: { 'Content-Type': 'application/json' } }
      );
    }

    if (!body.code || !body.redirectUri || !body.codeVerifier) {
      return new Response(JSON.stringify({ ok: false, error: 'Missing OAuth code, redirectUri, or codeVerifier.' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    const params = new URLSearchParams({
      client_key: clientKey,
      client_secret: clientSecret,
      code: body.code,
      grant_type: 'authorization_code',
      redirect_uri: body.redirectUri,
      code_verifier: body.codeVerifier
    });

    const tokenResp = await fetch('https://open.tiktokapis.com/v2/oauth/token/', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: params.toString()
    });

    const tokenData = (await tokenResp.json()) as {
      access_token?: string;
      open_id?: string;
      scope?: string;
      expires_in?: number;
      error?: string;
      error_description?: string;
    };

    if (!tokenResp.ok || !tokenData.access_token) {
      return new Response(
        JSON.stringify({
          ok: false,
          configured: true,
          error: tokenData.error_description || tokenData.error || 'TikTok token exchange failed.'
        }),
        { status: tokenResp.status || 400, headers: { 'Content-Type': 'application/json' } }
      );
    }

    // Fetch basic TikTok user info
    let displayName = 'TikTok Creator';
    let avatarUrl = '';
    try {
      const userResp = await fetch(
        'https://open.tiktokapis.com/v2/user/info/?fields=open_id,display_name,avatar_url',
        {
          headers: { Authorization: `Bearer ${tokenData.access_token}` }
        }
      );
      if (userResp.ok) {
        const userJson = (await userResp.json()) as {
          data?: { user?: { display_name?: string; avatar_url?: string } };
        };
        displayName = userJson.data?.user?.display_name || displayName;
        avatarUrl = userJson.data?.user?.avatar_url || '';
      }
    } catch {
      // ignore optional profile fetch error
    }

    return new Response(
      JSON.stringify({
        ok: true,
        configured: true,
        accessToken: tokenData.access_token,
        openId: tokenData.open_id || '',
        scope: tokenData.scope || '',
        displayName,
        avatarUrl
      }),
      { status: 200, headers: { 'Content-Type': 'application/json' } }
    );
  } catch (err) {
    return new Response(
      JSON.stringify({ ok: false, error: err instanceof Error ? err.message : 'TikTok OAuth failed' }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    );
  }
}
