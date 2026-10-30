// Supabase Edge Function: whatsapp_webhook
// Inbound Twilio WhatsApp Webhook:
// Handles customer incoming messages.
// If customer replies "STOP" (or "UNSUBSCRIBE", "CANCEL"): sets marketing_consent = false.
// If customer replies "START": sets marketing_consent = true.

import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

serve(async (req: Request) => {
  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL') || '';
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || '';
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    let fromNumber = '';
    let bodyText = '';

    const contentType = req.headers.get('content-type') || '';

    if (contentType.includes('application/x-www-form-urlencoded')) {
      const rawText = await req.text();
      const params = new URLSearchParams(rawText);
      fromNumber = params.get('From') || '';
      bodyText = params.get('Body') || '';
    } else {
      const json = await req.json().catch(() => ({}));
      fromNumber = json.From || json.from || '';
      bodyText = json.Body || json.body || '';
    }

    // Clean phone number: remove 'whatsapp:' prefix
    let cleanPhone = fromNumber.replace(/^whatsapp:/i, '').trim();
    if (cleanPhone && !cleanPhone.startsWith('+')) {
      cleanPhone = '+' + cleanPhone;
    }

    const keyword = bodyText.trim().toUpperCase();
    console.log(`[Twilio Inbound WhatsApp] From: ${cleanPhone} Keyword: "${keyword}"`);

    let replyMessage = '';

    if (['STOP', 'UNSUBSCRIBE', 'CANCEL', 'OPT OUT', 'OPTOUT', 'QUIT'].includes(keyword)) {
      // 1. REVOKE MARKETING CONSENT
      const { data, error } = await supabase
        .from('customers')
        .update({
          marketing_consent: false,
          consent_at: null,
        })
        .eq('whatsapp_number', cleanPhone)
        .select();

      replyMessage =
        'You have been unsubscribed from WhatsApp offers. You will no longer receive promotional messages. Reply START at any time to opt back in.';
      console.log(`[Opt-Out Recorded] Customer ${cleanPhone} consent set to false.`);
    } else if (['START', 'YES', 'UNSTOP', 'SUBSCRIBE'].includes(keyword)) {
      // 2. RE-ENABLE MARKETING CONSENT
      const { data, error } = await supabase
        .from('customers')
        .update({
          marketing_consent: true,
          consent_at: new Date().toISOString(),
        })
        .eq('whatsapp_number', cleanPhone)
        .select();

      replyMessage =
        "Welcome back! You are now subscribed to loyalty treats and offers from your cafe. Reply STOP at any time to opt out.";
      console.log(`[Opt-In Recorded] Customer ${cleanPhone} consent set to true.`);
    } else {
      replyMessage =
        'Thank you for reaching out! To manage your message preferences, reply STOP to unsubscribe or START to subscribe.';
    }

    // Return TwiML XML for Twilio
    const twiml = `<?xml version="1.0" encoding="UTF-8"?>
<Response>
  <Message>${replyMessage}</Message>
</Response>`;

    return new Response(twiml, {
      status: 200,
      headers: {
        'Content-Type': 'text/xml',
      },
    });
  } catch (err: any) {
    console.error('whatsapp_webhook error:', err);
    return new Response(
      `<?xml version="1.0" encoding="UTF-8"?><Response><Message>Error processing request.</Message></Response>`,
      { status: 500, headers: { 'Content-Type': 'text/xml' } }
    );
  }
});
