// Vercel Serverless Endpoint for sending transactional emails via Resend (https://resend.com)
// Set RESEND_API_KEY and optionally EMAIL_FROM in your Vercel Project Environment Variables.

interface SendEmailPayload {
  to: string;
  subject: string;
  html: string;
  text?: string;
}

export async function POST(request: Request): Promise<Response> {
  try {
    const body = (await request.json()) as Partial<SendEmailPayload>;
    const to = body.to?.trim();
    const subject = body.subject?.trim();
    const html = body.html?.trim();

    if (!to || !subject || !html) {
      return new Response(JSON.stringify({ ok: false, error: 'Missing required email fields.' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    const resendKey = process.env.RESEND_API_KEY;
    if (!resendKey) {
      return new Response(
        JSON.stringify({
          ok: false,
          configured: false,
          error: 'RESEND_API_KEY is not configured in server environment.'
        }),
        {
          status: 501,
          headers: { 'Content-Type': 'application/json' }
        }
      );
    }

    const from = process.env.EMAIL_FROM || 'ClipCraft AI <onboarding@resend.dev>';
    const resp = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${resendKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        from,
        to: [to],
        subject,
        html,
        text: body.text || subject
      })
    });

    const data = await resp.json();
    if (!resp.ok) {
      return new Response(
        JSON.stringify({ ok: false, configured: true, error: data?.message || 'Email provider error' }),
        { status: resp.status, headers: { 'Content-Type': 'application/json' } }
      );
    }

    return new Response(JSON.stringify({ ok: true, configured: true, id: data?.id }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' }
    });
  } catch (err) {
    return new Response(
      JSON.stringify({ ok: false, error: err instanceof Error ? err.message : 'Email dispatch failed' }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    );
  }
}
