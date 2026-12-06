-- ==============================================================================
-- CafeLoop Daily Automations & Scheduled Jobs (pg_cron & Functions)
-- Runs in the cafe's timezone:
-- (a) Come-back offers for customers inactive comeback_days or more
-- (b) Birthday offers
-- (c) Review request 2 hours after a customer's second completed visit
-- Plus: Handles 'STOP' replies to revoke marketing consent
-- ==============================================================================

-- 1. Main Daily Automation Stored Procedure
create or replace function run_daily_automations(p_cafe_id uuid default null)
returns jsonb
language plpgsql
security definer
as $$
declare
  v_cafe record;
  v_cust record;
  v_now timestamptz := now();
  v_cafe_now timestamptz;
  v_cafe_day integer;
  v_cafe_month integer;
  v_code text;
  v_msg text;
  v_fav_item text;
  v_comeback_count integer := 0;
  v_birthday_count integer := 0;
  v_review_count integer := 0;
  v_log jsonb := '[]'::jsonb;
begin
  -- Loop through each cafe (or specific cafe)
  for v_cafe in select * from cafes where (p_cafe_id is null or id = p_cafe_id)
  loop
    -- Determine current time in cafe's timezone (default Asia/Kolkata)
    v_cafe_now := timezone(coalesce(v_cafe.timezone, 'Asia/Kolkata'), v_now);
    v_cafe_day := extract(day from v_cafe_now)::integer;
    v_cafe_month := extract(month from v_cafe_now)::integer;

    -- =========================================================================
    -- JOB (A): Come-back offers for customers inactive comeback_days or more
    -- Skip anyone sent an offer in the last 14 days. Marketing consent required.
    -- =========================================================================
    for v_cust in
      select c.*
      from customers c
      where c.cafe_id = v_cafe.id
        and c.marketing_consent = true
        and c.last_visit_at is not null
        and c.last_visit_at <= (v_now - (coalesce(v_cafe.comeback_days, 21) || ' days')::interval)
        and not exists (
          select 1 from offers o
          where o.customer_id = c.id
            and o.sent_at >= (v_now - interval '14 days')
        )
    loop
      v_code := 'COMEBACK-' || upper(substring(md5(random()::text || clock_timestamp()::text) from 1 for 4));
      v_fav_item := coalesce(v_cust.favourite_item, 'specialty coffee');
      v_msg := format(
        'Hi %s! ☕ We''ve missed having you at %s. Enjoy a complimentary %s on us! Use code %s at the counter. Valid for 14 days! ✨',
        split_part(v_cust.name, ' ', 1),
        v_cafe.name,
        v_fav_item,
        v_code
      );

      -- Log offer
      insert into offers (cafe_id, customer_id, type, message, sent_at)
      values (v_cafe.id, v_cust.id, 'comeback_' || v_cafe.comeback_days, v_msg, v_now);

      -- Create active reward voucher
      insert into rewards (cafe_id, customer_id, code, type, status, expires_at)
      values (v_cafe.id, v_cust.id, v_code, 'comeback_offer', 'active', v_now + interval '14 days');

      v_comeback_count := v_comeback_count + 1;
      v_log := v_log || jsonb_build_object('type', 'comeback', 'customer', v_cust.name, 'code', v_code);
    end loop;

    -- =========================================================================
    -- JOB (B): Birthday offers
    -- Matching birthday_day and birthday_month today in cafe's timezone.
    -- Marketing consent required. Not sent in the last 300 days.
    -- =========================================================================
    for v_cust in
      select c.*
      from customers c
      where c.cafe_id = v_cafe.id
        and c.marketing_consent = true
        and c.birthday_day = v_cafe_day
        and c.birthday_month = v_cafe_month
        and not exists (
          select 1 from offers o
          where o.customer_id = c.id
            and o.type = 'birthday'
            and o.sent_at >= (v_now - interval '300 days')
        )
    loop
      v_code := 'BDAY-' || upper(substring(md5(random()::text || clock_timestamp()::text) from 1 for 4));
      v_fav_item := coalesce(v_cust.favourite_item, 'birthday treat');
      v_msg := format(
        'Happy Birthday %s! 🎂 Wishing you a wonderful day from everyone at %s! Celebrate with a complimentary %s on us. Use code %s. Valid for 30 days! 🎉',
        split_part(v_cust.name, ' ', 1),
        v_cafe.name,
        v_fav_item,
        v_code
      );

      -- Log offer
      insert into offers (cafe_id, customer_id, type, message, sent_at)
      values (v_cafe.id, v_cust.id, 'birthday', v_msg, v_now);

      -- Create active birthday reward voucher (30 days validity)
      insert into rewards (cafe_id, customer_id, code, type, status, expires_at)
      values (v_cafe.id, v_cust.id, v_code, 'birthday_treat', 'active', v_now + interval '30 days');

      v_birthday_count := v_birthday_count + 1;
      v_log := v_log || jsonb_build_object('type', 'birthday', 'customer', v_cust.name, 'code', v_code);
    end loop;

    -- =========================================================================
    -- JOB (C): Review request 2 hours after a customer's second completed visit
    -- visit_count = 2, last_visit_at <= now() - 2 hours.
    -- Marketing consent required. Has not already received a review request.
    -- =========================================================================
    for v_cust in
      select c.*
      from customers c
      where c.cafe_id = v_cafe.id
        and c.marketing_consent = true
        and c.visit_count = 2
        and c.last_visit_at is not null
        and c.last_visit_at <= (v_now - interval '2 hours')
        and not exists (
          select 1 from reviews r
          where r.customer_id = c.id
        )
    loop
      v_msg := format(
        'Hi %s! ☕ Thanks for visiting %s again today! As a valued regular, would you mind leaving us a quick Google review? It helps our small independent cafe enormously: %s Thank you so much! ⭐',
        split_part(v_cust.name, ' ', 1),
        v_cafe.name,
        coalesce(v_cafe.google_review_link, 'https://search.google.com/local/writereview?placeid=ChIJP9m4dABRmTkRgl-26Xyw0fo')
      );

      -- Log in reviews table
      insert into reviews (cafe_id, customer_id, channel, requested_at)
      values (v_cafe.id, v_cust.id, 'google', v_now);

      -- Also log in offers history
      insert into offers (cafe_id, customer_id, type, message, sent_at)
      values (v_cafe.id, v_cust.id, 'review_request', v_msg, v_now);

      v_review_count := v_review_count + 1;
      v_log := v_log || jsonb_build_object('type', 'review_request', 'customer', v_cust.name);
    end loop;

  end loop;

  return jsonb_build_object(
    'success', true,
    'timestamp', v_now,
    'comeback_offers_sent', v_comeback_count,
    'birthday_offers_sent', v_birthday_count,
    'review_requests_sent', v_review_count,
    'total_dispatched', v_comeback_count + v_birthday_count + v_review_count,
    'log', v_log
  );
end;
$$;

-- 2. Function to handle STOP replies from customer
create or replace function handle_whatsapp_incoming(
  p_phone text,
  p_body text
)
returns jsonb
language plpgsql
security definer
as $$
declare
  v_clean_phone text;
  v_keyword text;
  v_cust record;
  v_new_consent boolean;
  v_reply text;
begin
  -- Sanitize phone number (strip whitespace and 'whatsapp:' prefix)
  v_clean_phone := regexp_replace(p_phone, '^whatsapp:', '', 'i');
  v_clean_phone := trim(v_clean_phone);
  if not v_clean_phone like '+%' then
    v_clean_phone := '+' || v_clean_phone;
  end if;

  v_keyword := upper(trim(p_body));

  -- Find customer by phone
  select * into v_cust from customers where whatsapp_number = v_clean_phone limit 1;
  if not found then
    return jsonb_build_object('success', false, 'error', 'Customer not found for phone ' || v_clean_phone);
  end if;

  -- Check keywords: STOP, UNSUBSCRIBE, CANCEL, OPT OUT
  if v_keyword in ('STOP', 'UNSUBSCRIBE', 'CANCEL', 'OPT OUT', 'OPTOUT', 'QUIT') then
    v_new_consent := false;
    update customers
    set marketing_consent = false,
        consent_at = null
    where id = v_cust.id;

    v_reply := 'You have been unsubscribed from WhatsApp offers. You will no longer receive automated messages. Reply START at any time to opt back in.';
  elsif v_keyword in ('START', 'YES', 'UNSTOP', 'SUBSCRIBE') then
    v_new_consent := true;
    update customers
    set marketing_consent = true,
        consent_at = now()
    where id = v_cust.id;

    v_reply := 'Welcome back! You are now opted in to VIP loyalty treats and offers from your cafe. Reply STOP at any time to opt out.';
  else
    v_reply := 'Thank you for your message! To manage offer preferences, reply STOP to unsubscribe or START to subscribe.';
  end if;

  return jsonb_build_object(
    'success', true,
    'customer_id', v_cust.id,
    'name', v_cust.name,
    'phone', v_clean_phone,
    'keyword', v_keyword,
    'marketing_consent', v_new_consent,
    'reply_message', v_reply
  );
end;
$$;

-- 3. Scheduled pg_cron job (if pg_cron extension enabled in Supabase)
-- Runs daily at 09:00 AM Europe/London
-- select cron.schedule('cafeloop-daily-automations', '0 9 * * *', 'select run_daily_automations()');
