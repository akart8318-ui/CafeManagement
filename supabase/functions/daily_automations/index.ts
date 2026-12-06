// Supabase Edge Function: daily_automations
// Scheduled Daily Jobs (runs in cafe timezone):
// (a) Come-back offers for customers inactive comeback_days or more (skipping past 14 days)
// (b) Birthday offers (matching today in cafe timezone)
// (c) Review request 2 hours after customer's second completed visit (visit_count = 2)
// Strictly enforces marketing_consent = true

import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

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

    // Fetch cafes
    const { data: cafes, error: cafeError } = await supabase.from('cafes').select('*');
    if (cafeError || !cafes) {
      return new Response(JSON.stringify({ success: false, error: 'Failed to load cafes' }), {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const now = new Date();
    const results = {
      timestamp: now.toISOString(),
      comeback_offers_sent: 0,
      birthday_offers_sent: 0,
      review_requests_sent: 0,
      details: [] as any[],
    };

    // Helper to send message via Twilio
    const sendTwilioWhatsApp = async (toNumber: string, bodyText: string) => {
      let cleanTo = toNumber.trim();
      if (!cleanTo.startsWith('+')) cleanTo = '+' + cleanTo;
      const toFormatted = cleanTo.startsWith('whatsapp:') ? cleanTo : `whatsapp:${cleanTo}`;
      let fromFormatted = twilioFrom.trim();
      if (fromFormatted && !fromFormatted.startsWith('whatsapp:')) {
        fromFormatted = `whatsapp:${fromFormatted.startsWith('+') ? fromFormatted : `+${fromFormatted}`}`;
      }

      if (twilioSid && twilioToken && fromFormatted && !twilioSid.includes('placeholder')) {
        const formData = new URLSearchParams();
        formData.append('From', fromFormatted);
        formData.append('To', toFormatted);
        formData.append('Body', bodyText);

        const res = await fetch(
          `https://api.twilio.com/2010-04-01/Accounts/${twilioSid}/Messages.json`,
          {
            method: 'POST',
            headers: {
              'Authorization': `Basic ${btoa(`${twilioSid}:${twilioToken}`)}`,
              'Content-Type': 'application/x-www-form-urlencoded',
            },
            body: formData.toString(),
          }
        );
        return await res.json();
      } else {
        // Simulated in dev
        return { sid: `SM_SIM_${Date.now()}`, simulated: true };
      }
    };

    for (const cafe of cafes) {
      // Time in cafe's timezone
      const cafeTz = cafe.timezone || 'Asia/Kolkata';
      const tzDateStr = now.toLocaleDateString('en-US', { timeZone: cafeTz });
      const tzDate = new Date(tzDateStr);
      const currentDay = tzDate.getDate();
      const currentMonth = tzDate.getMonth() + 1; // 1-12

      const comebackDays = cafe.comeback_days || 21;
      const comebackThreshold = new Date(now.getTime() - comebackDays * 86400 * 1000).toISOString();
      const fourteenDaysAgo = new Date(now.getTime() - 14 * 86400 * 1000).toISOString();
      const threeHundredDaysAgo = new Date(now.getTime() - 300 * 86400 * 1000).toISOString();
      const twoHoursAgo = new Date(now.getTime() - 2 * 3600 * 1000).toISOString();

      // =========================================================================
      // (a) COME-BACK OFFERS (inactive comeback_days+, consent=true, no offer in 14 days)
      // =========================================================================
      const { data: comebackCandidates } = await supabase
        .from('customers')
        .select('*')
        .eq('cafe_id', cafe.id)
        .eq('marketing_consent', true)
        .lte('last_visit_at', comebackThreshold);

      if (comebackCandidates) {
        for (const cust of comebackCandidates) {
          // Check 14-day anti-spam cooldown
          const { data: recentOffers } = await supabase
            .from('offers')
            .select('id')
            .eq('customer_id', cust.id)
            .gte('sent_at', fourteenDaysAgo)
            .limit(1);

          if (!recentOffers || recentOffers.length === 0) {
            const offerCode = `COMEBACK-${Math.random().toString(36).substring(2, 6).toUpperCase()}`;
            const firstName = cust.name.split(' ')[0];
            const fav = cust.favourite_item || 'specialty coffee';
            const msg = `Hi ${firstName}! ☕ We've missed having you at ${cafe.name}. Enjoy a complimentary ${fav} on us! Use code ${offerCode} at the counter. Valid for 14 days! ✨`;

            await sendTwilioWhatsApp(cust.whatsapp_number, msg);

            // Log in offers table
            await supabase.from('offers').insert({
              cafe_id: cafe.id,
              customer_id: cust.id,
              type: `comeback_${comebackDays}`,
              message: msg,
              sent_at: now.toISOString(),
            });

            // Create active reward
            await supabase.from('rewards').insert({
              cafe_id: cafe.id,
              customer_id: cust.id,
              code: offerCode,
              type: 'comeback_offer',
              status: 'active',
              expires_at: new Date(now.getTime() + 14 * 86400 * 1000).toISOString(),
            });

            results.comeback_offers_sent++;
            results.details.push({ job: 'comeback', customer: cust.name, code: offerCode });
          }
        }
      }

      // =========================================================================
      // (b) BIRTHDAY OFFERS (birthday today in cafe's tz, consent=true, not sent in 300d)
      // =========================================================================
      const { data: birthdayCandidates } = await supabase
        .from('customers')
        .select('*')
        .eq('cafe_id', cafe.id)
        .eq('marketing_consent', true)
        .eq('birthday_day', currentDay)
        .eq('birthday_month', currentMonth);

      if (birthdayCandidates) {
        for (const cust of birthdayCandidates) {
          // Check if already sent in last 300 days
          const { data: pastBdayOffers } = await supabase
            .from('offers')
            .select('id')
            .eq('customer_id', cust.id)
            .eq('type', 'birthday')
            .gte('sent_at', threeHundredDaysAgo)
            .limit(1);

          if (!pastBdayOffers || pastBdayOffers.length === 0) {
            const bdayCode = `BDAY-${Math.random().toString(36).substring(2, 6).toUpperCase()}`;
            const firstName = cust.name.split(' ')[0];
            const fav = cust.favourite_item || 'birthday treat';
            const msg = `Happy Birthday ${firstName}! 🎂 Wishing you a wonderful day from everyone at ${cafe.name}! Celebrate with a complimentary ${fav} on us. Use code ${bdayCode}. Valid for 30 days! 🎉`;

            await sendTwilioWhatsApp(cust.whatsapp_number, msg);

            // Log in offers
            await supabase.from('offers').insert({
              cafe_id: cafe.id,
              customer_id: cust.id,
              type: 'birthday',
              message: msg,
              sent_at: now.toISOString(),
            });

            // Create active reward (30 days validity)
            await supabase.from('rewards').insert({
              cafe_id: cafe.id,
              customer_id: cust.id,
              code: bdayCode,
              type: 'birthday_treat',
              status: 'active',
              expires_at: new Date(now.getTime() + 30 * 86400 * 1000).toISOString(),
            });

            results.birthday_offers_sent++;
            results.details.push({ job: 'birthday', customer: cust.name, code: bdayCode });
          }
        }
      }

      // =========================================================================
      // (c) REVIEW REQUEST 2 HOURS AFTER SECOND VISIT (visit_count=2, last_visit <= now-2h)
      // =========================================================================
      const { data: reviewCandidates } = await supabase
        .from('customers')
        .select('*')
        .eq('cafe_id', cafe.id)
        .eq('marketing_consent', true)
        .eq('visit_count', 2)
        .lte('last_visit_at', twoHoursAgo);

      if (reviewCandidates) {
        for (const cust of reviewCandidates) {
          // Check if already received review request
          const { data: existingReviews } = await supabase
            .from('reviews')
            .select('id')
            .eq('customer_id', cust.id)
            .limit(1);

          if (!existingReviews || existingReviews.length === 0) {
            const firstName = cust.name.split(' ')[0];
            const reviewLink = cafe.google_review_link || 'https://search.google.com/local/writereview?placeid=ChIJP9m4dABRmTkRgl-26Xyw0fo';
            const instaLink = cafe.instagram_url || 'https://www.instagram.com/globe__cafe_bkt/';
            const msg = `Hi ${firstName}! ☕ Thanks for visiting ${cafe.name} again today! As a valued regular, would you mind leaving us a quick Google review? ${reviewLink} • Follow us on Instagram: ${instaLink} ⭐`;

            await sendTwilioWhatsApp(cust.whatsapp_number, msg);

            // Log in reviews
            await supabase.from('reviews').insert({
              cafe_id: cafe.id,
              customer_id: cust.id,
              channel: 'google',
              requested_at: now.toISOString(),
            });

            // Log in offers history
            await supabase.from('offers').insert({
              cafe_id: cafe.id,
              customer_id: cust.id,
              type: 'review_request',
              message: msg,
              sent_at: now.toISOString(),
            });

            results.review_requests_sent++;
            results.details.push({ job: 'review_request', customer: cust.name });
          }
        }
      }
    }

    return new Response(JSON.stringify({ success: true, ...results }), {
      status: 200,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (err: any) {
    console.error('daily_automations error:', err);
    return new Response(JSON.stringify({ success: false, error: err?.message }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
