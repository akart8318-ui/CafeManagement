// Supabase Edge Function: send_whatsapp
// Sends personalized & automated WhatsApp messages using Twilio WhatsApp API OR Meta WhatsApp Cloud API
// Required Secrets (either Twilio OR Meta Cloud):
// - TWILIO_SID, TWILIO_TOKEN, TWILIO_FROM
// - OR WHATSAPP_CLOUD_TOKEN, WHATSAPP_PHONE_NUMBER_ID
// - SUPABASE_URL & SUPABASE_SERVICE_ROLE_KEY (auto-injected)

import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface SendWhatsAppPayload {
  customer_id: string;
  template_name?: string; // 'comeback', 'birthday', 'review', 'order_confirmation', 'order_ready', 'payment_receipt'
  bypass_consent_for_transactional?: boolean;
  variables?: {
    name?: string;
    favourite_item?: string;
    code?: string;
    expiry?: string;
    cafe?: string;
    order_id?: string;
    table?: string;
    amount?: string;
    review_link?: string;
    instagram_url?: string;
    message?: string;
    [key: string]: string | undefined;
  };
}

const DEFAULT_REVIEW_URL =
  'https://search.google.com/local/writereview?placeid=ChIJP9m4dABRmTkRgl-26Xyw0fo';
const DEFAULT_INSTAGRAM_URL = 'https://www.instagram.com/globe__cafe_bkt/';

serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL') || '';
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || '';
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    const twilioSid = Deno.env.get('TWILIO_SID') || '';
    const twilioToken = Deno.env.get('TWILIO_TOKEN') || '';
    const twilioFrom = Deno.env.get('TWILIO_FROM') || '';
    const metaToken = Deno.env.get('WHATSAPP_CLOUD_TOKEN') || '';
    const metaPhoneId = Deno.env.get('WHATSAPP_PHONE_NUMBER_ID') || '';

    const payload: SendWhatsAppPayload = await req.json();
    const {
      customer_id,
      template_name = 'comeback',
      bypass_consent_for_transactional = false,
      variables = {},
    } = payload;

    if (!customer_id) {
      return new Response(
        JSON.stringify({ success: false, error: 'Missing required field: customer_id' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const { data: customer, error: custError } = await supabase
      .from('customers')
      .select('*')
      .eq('id', customer_id)
      .single();

    if (custError || !customer) {
      return new Response(
        JSON.stringify({ success: false, error: 'Customer not found' }),
        { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const isTransactional = ['order_confirmation', 'order_ready', 'payment_receipt'].includes(template_name);

    if (!customer.marketing_consent && !(isTransactional && bypass_consent_for_transactional)) {
      return new Response(
        JSON.stringify({
          success: false,
          error: `Customer ${customer.name} has not consented to promotional WhatsApp marketing.`,
        }),
        { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const { data: cafe } = await supabase
      .from('cafes')
      .select('name, google_review_link, instagram_url')
      .eq('id', customer.cafe_id)
      .single();

    const cafeName = variables.cafe || cafe?.name || 'Globe Bakers & Cafe, BKT';
    const customerFirstName = variables.name || customer.name.split(' ')[0];
    const favItem = variables.favourite_item || customer.favourite_item || 'Cold Coffee';
    const reviewLink = variables.review_link || cafe?.google_review_link || DEFAULT_REVIEW_URL;
    const instagramUrl = variables.instagram_url || cafe?.instagram_url || DEFAULT_INSTAGRAM_URL;
    const isPromoTemplate = template_name === 'comeback' || template_name.startsWith('comeback') || template_name === 'birthday';
    const offerCode = variables.code || (isPromoTemplate ? `GLOBE-${Math.random().toString(36).substring(2, 6).toUpperCase()}` : '');
    const expiryStr = variables.expiry || '14 days';

    let messageBody = variables.message;
    if (!messageBody) {
      if (template_name === 'order_confirmation') {
        messageBody = `Hi ${customerFirstName}! ✅ Your order #${variables.order_id || ''} (Table ${variables.table || '1'}, ${variables.amount || ''}) at ${cafeName} is confirmed!`;
      } else if (template_name === 'order_ready') {
        messageBody = `Hi ${customerFirstName}! ☕ Your order #${variables.order_id || ''} at ${cafeName} is ready! ⭐ Google Review: ${reviewLink} | 📸 Instagram: ${instagramUrl}`;
      } else if (template_name === 'payment_receipt') {
        messageBody = `Hi ${customerFirstName}! ✅ Payment of ${variables.amount || ''} received at ${cafeName}. ⭐ Leave a Google Review: ${reviewLink} | 📸 ${instagramUrl}`;
      } else if (template_name === 'review') {
        messageBody = `Hi ${customerFirstName}! ⭐ Thank you for visiting ${cafeName}! Share your feedback here: ${reviewLink} | 📸 Instagram: ${instagramUrl}`;
      } else if (template_name === 'comeback' || template_name.startsWith('comeback')) {
        messageBody = `Hi ${customerFirstName}! ☕ We've missed having you at ${cafeName}. Enjoy a complimentary ${favItem} on us! Use code ${offerCode} at the counter. Valid until ${expiryStr}. ✨`;
      } else {
        messageBody = `Hi ${customerFirstName}! Here is a special treat from ${cafeName}: use code ${offerCode} on your next order! ✨`;
      }
    } else {
      messageBody = messageBody
        .replace(/\{name\}/g, customerFirstName)
        .replace(/\{cafe\}/g, cafeName)
        .replace(/\{favourite_item\}/g, favItem)
        .replace(/\{code\}/g, offerCode)
        .replace(/\{expiry\}/g, expiryStr)
        .replace(/\{review_link\}/g, reviewLink)
        .replace(/\{instagram_url\}/g, instagramUrl);
    }

    let cleanToNumber = customer.whatsapp_number.trim();
    if (!cleanToNumber.startsWith('+')) {
      cleanToNumber = '+' + cleanToNumber;
    }
    const toFormatted = cleanToNumber.startsWith('whatsapp:') ? cleanToNumber : `whatsapp:${cleanToNumber}`;
    let fromFormatted = twilioFrom.trim();
    if (fromFormatted && !fromFormatted.startsWith('whatsapp:')) {
      fromFormatted = `whatsapp:${fromFormatted.startsWith('+') ? fromFormatted : `+${fromFormatted}`}`;
    }

    let providerResult: any = null;
    let isSimulated = false;

    if (metaToken && metaPhoneId) {
      // Option A: Meta WhatsApp Cloud API
      const metaRes = await fetch(`https://graph.facebook.com/v19.0/${metaPhoneId}/messages`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${metaToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          messaging_product: 'whatsapp',
          to: cleanToNumber.replace('+', ''),
          type: 'text',
          text: { body: messageBody },
        }),
      });
      providerResult = await metaRes.json();
      if (!metaRes.ok) {
        return new Response(
          JSON.stringify({ success: false, error: providerResult?.error?.message || 'Meta Cloud API failed' }),
          { status: 502, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
      providerResult.sid = providerResult?.messages?.[0]?.id || `META_${Date.now()}`;
    } else if (twilioSid && twilioToken && fromFormatted && !twilioSid.includes('placeholder')) {
      // Option B: Twilio WhatsApp API
      const twilioUrl = `https://api.twilio.com/2010-04-01/Accounts/${twilioSid}/Messages.json`;
      const formData = new URLSearchParams();
      formData.append('From', fromFormatted);
      formData.append('To', toFormatted);
      formData.append('Body', messageBody);

      const twilioResponse = await fetch(twilioUrl, {
        method: 'POST',
        headers: {
          Authorization: `Basic ${btoa(`${twilioSid}:${twilioToken}`)}`,
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: formData.toString(),
      });

      providerResult = await twilioResponse.json();
      if (!twilioResponse.ok) {
        return new Response(
          JSON.stringify({
            success: false,
            error: providerResult.message || 'Twilio WhatsApp sending failed',
            details: providerResult,
          }),
          { status: 502, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
    } else {
      isSimulated = true;
      providerResult = {
        sid: `SM_SIMULATED_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
        status: 'queued',
      };
    }

    const { data: offerRecord } = await supabase
      .from('offers')
      .insert({
        cafe_id: customer.cafe_id,
        customer_id: customer.id,
        type: template_name,
        message: messageBody,
        sent_at: new Date().toISOString(),
      })
      .select()
      .single();

    if (offerCode) {
      await supabase.from('rewards').insert({
        cafe_id: customer.cafe_id,
        customer_id: customer.id,
        code: offerCode,
        type: 'comeback_offer',
        status: 'active',
        expires_at: new Date(Date.now() + 14 * 86400 * 1000).toISOString(),
        created_at: new Date().toISOString(),
      });
    }

    return new Response(
      JSON.stringify({
        success: true,
        messageId: providerResult?.sid,
        simulated: isSimulated,
        recipient: {
          customer_id: customer.id,
          name: customer.name,
          phone: toFormatted,
        },
        offer: offerRecord,
        code: offerCode || undefined,
        message: messageBody,
      }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (err: any) {
    console.error('send_whatsapp Edge Function unhandled error:', err);
    return new Response(
      JSON.stringify({ success: false, error: err?.message || 'Internal Server Error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
