// Supabase Edge Function: send_whatsapp
// Sends personalized WhatsApp messages using Twilio WhatsApp API
// Required Secrets:
// - TWILIO_SID: Twilio Account SID
// - TWILIO_TOKEN: Twilio Auth Token
// - TWILIO_FROM: Twilio WhatsApp sender number (e.g. 'whatsapp:+14155238886' or '+14155238886')
// - SUPABASE_URL: automatically injected by Supabase
// - SUPABASE_SERVICE_ROLE_KEY: automatically injected by Supabase

import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface SendWhatsAppPayload {
  customer_id: string;
  template_name?: string; // e.g. 'comeback', 'free_coffee'
  variables?: {
    name?: string;
    favourite_item?: string;
    code?: string;
    expiry?: string;
    cafe?: string;
    message?: string;
    [key: string]: string | undefined;
  };
}

serve(async (req: Request) => {
  // 1. Handle CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL') || '';
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || '';

    // Initialize Supabase admin client
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Read Twilio secrets
    const twilioSid = Deno.env.get('TWILIO_SID') || '';
    const twilioToken = Deno.env.get('TWILIO_TOKEN') || '';
    const twilioFrom = Deno.env.get('TWILIO_FROM') || '';

    // Parse request JSON
    const payload: SendWhatsAppPayload = await req.json();
    const { customer_id, template_name = 'comeback', variables = {} } = payload;

    if (!customer_id) {
      return new Response(
        JSON.stringify({ success: false, error: 'Missing required field: customer_id' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // 2. Fetch customer from database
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

    // Verify marketing consent
    if (!customer.marketing_consent) {
      return new Response(
        JSON.stringify({
          success: false,
          error: `Customer ${customer.name} has not consented to WhatsApp marketing.`,
        }),
        { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // 3. Fetch cafe details for branding
    const { data: cafe } = await supabase
      .from('cafes')
      .select('name')
      .eq('id', customer.cafe_id)
      .single();

    const cafeName = variables.cafe || cafe?.name || 'Our Cafe';
    const customerFirstName = variables.name || customer.name.split(' ')[0];
    const favItem = variables.favourite_item || customer.favourite_item || 'specialty coffee';
    const offerCode = variables.code || `COMEBACK-${Math.random().toString(36).substring(2, 6).toUpperCase()}`;
    const expiryStr = variables.expiry || '14 days';

    // 4. Compile Message Content
    let messageBody = variables.message;
    if (!messageBody) {
      if (template_name === 'comeback' || template_name.startsWith('comeback')) {
        messageBody = `Hi ${customerFirstName}! ☕ We've missed having you at ${cafeName}. Enjoy a complimentary ${favItem} on us! Use code ${offerCode} at the counter. Valid until ${expiryStr}. See you soon! ✨`;
      } else {
        messageBody = `Hi ${customerFirstName}! Here is a special treat from ${cafeName}: use code ${offerCode} on your next order! ✨`;
      }
    } else {
      // Interpolate any placeholders
      messageBody = messageBody
        .replace(/\{name\}/g, customerFirstName)
        .replace(/\{cafe\}/g, cafeName)
        .replace(/\{favourite_item\}/g, favItem)
        .replace(/\{code\}/g, offerCode)
        .replace(/\{expiry\}/g, expiryStr);
    }

    // 5. Format WhatsApp addresses for Twilio
    // Twilio requires format 'whatsapp:+[country_code][number]'
    let cleanToNumber = customer.whatsapp_number.trim();
    if (!cleanToNumber.startsWith('+')) {
      cleanToNumber = '+' + cleanToNumber;
    }
    const toFormatted = cleanToNumber.startsWith('whatsapp:')
      ? cleanToNumber
      : `whatsapp:${cleanToNumber}`;

    let fromFormatted = twilioFrom.trim();
    if (fromFormatted && !fromFormatted.startsWith('whatsapp:')) {
      fromFormatted = `whatsapp:${fromFormatted.startsWith('+') ? fromFormatted : `+${fromFormatted}`}`;
    }

    let twilioResult: any = null;
    let isSimulated = false;

    // 6. Call Twilio API if credentials are provided
    if (twilioSid && twilioToken && fromFormatted && !twilioSid.includes('placeholder')) {
      const twilioUrl = `https://api.twilio.com/2010-04-01/Accounts/${twilioSid}/Messages.json`;
      const formData = new URLSearchParams();
      formData.append('From', fromFormatted);
      formData.append('To', toFormatted);
      formData.append('Body', messageBody);

      const twilioResponse = await fetch(twilioUrl, {
        method: 'POST',
        headers: {
          'Authorization': `Basic ${btoa(`${twilioSid}:${twilioToken}`)}`,
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: formData.toString(),
      });

      twilioResult = await twilioResponse.json();

      if (!twilioResponse.ok) {
        console.error('Twilio API Error:', twilioResult);
        return new Response(
          JSON.stringify({
            success: false,
            error: twilioResult.message || 'Twilio WhatsApp sending failed',
            details: twilioResult,
          }),
          { status: 502, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
    } else {
      // In development/test mode without live Twilio credentials: simulate successful send
      isSimulated = true;
      twilioResult = {
        sid: `SM_SIMULATED_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
        status: 'queued',
        date_created: new Date().toISOString(),
      };
      console.log(`[Twilio WhatsApp Simulated] To: ${toFormatted} Body: "${messageBody}"`);
    }

    // 7. Log result in "offers" table
    const { data: offerRecord, error: offerError } = await supabase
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

    if (offerError) {
      console.warn('Failed to log into offers table:', offerError);
    }

    // 8. If offer code exists, also create active reward voucher so customer can redeem it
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

    // 9. Return success response
    return new Response(
      JSON.stringify({
        success: true,
        messageId: twilioResult?.sid,
        simulated: isSimulated,
        recipient: {
          customer_id: customer.id,
          name: customer.name,
          phone: toFormatted,
        },
        offer: offerRecord,
        code: offerCode,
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
