import pg from 'pg';

const { Client } = pg;

function pickPostgresUrls(): string[] {
  const priorityKeys = [
    'POSTGRES_URL_NON_POOLING',
    'POSTGRES_URL',
    'DATABASE_URL',
    'SUPABASE_DB_URL',
    'DIRECT_URL',
  ];

  const found: string[] = [];
  for (const key of priorityKeys) {
    const val = process.env[key];
    if (val && val.trim() && !found.includes(val.trim())) {
      found.push(val.trim());
    }
  }

  for (const [k, v] of Object.entries(process.env)) {
    if (
      (/_POSTGRES_URL_NON_POOLING$/.test(k) ||
        /_POSTGRES_URL$/.test(k) ||
        /_DATABASE_URL$/.test(k)) &&
      typeof v === 'string' &&
      v.trim() &&
      !found.includes(v.trim())
    ) {
      found.push(v.trim());
    }
  }

  return found;
}

function buildPgClientConfig(connectionString: string): any {
  try {
    const parsed = new URL(connectionString);
    return {
      host: parsed.hostname,
      port: Number(parsed.port || 5432),
      user: decodeURIComponent(parsed.username),
      password: decodeURIComponent(parsed.password),
      database: parsed.pathname.replace(/^\//, '') || 'postgres',
      ssl: { rejectUnauthorized: false },
    };
  } catch {
    const stripped = connectionString
      .replace(/([?&])sslmode=[^&]*(&?)/i, (_m, p1, p2) => (p2 ? p1 : ''))
      .replace(/[?&]$/, '');
    return {
      connectionString: stripped,
      ssl: { rejectUnauthorized: false },
    };
  }
}

const SCHEMA_SQL = `
create extension if not exists "uuid-ossp";
create extension if not exists pgcrypto;

create table if not exists cafes (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  tagline text default 'BAKERS & CAFE · BKT · SINCE 1969',
  location text default 'BKT, Lucknow',
  logo_url text default '/globe-logo.png',
  accent_colour text not null default '#173A2C',
  gold_colour text default '#D4A13E',
  currency text not null default '₹',
  timezone text not null default 'Asia/Kolkata',
  google_review_link text default 'https://search.google.com/local/writereview?placeid=ChIJP9m4dABRmTkRgl-26Xyw0fo',
  instagram_url text default 'https://www.instagram.com/globe__cafe_bkt/',
  upi_id text default '8318505249-2@ybl',
  stamp_target integer not null default 5,
  comeback_days integer not null default 21,
  table_count integer not null default 12,
  wifi_ssid text default 'GlobeCafe_BKT',
  wifi_password text default 'since1969',
  automation_config jsonb not null default '{}'::jsonb,
  offer_templates jsonb not null default '{}'::jsonb,
  super_admin_pin text not null default '1969',
  last_autosweep_at timestamptz,
  created_at timestamptz not null default now()
);

alter table cafes add column if not exists tagline text default 'BAKERS & CAFE · BKT · SINCE 1969';
alter table cafes add column if not exists location text default 'BKT, Lucknow';
alter table cafes add column if not exists gold_colour text default '#D4A13E';
alter table cafes add column if not exists instagram_url text default 'https://www.instagram.com/globe__cafe_bkt/';
alter table cafes add column if not exists upi_id text default '8318505249-2@ybl';
alter table cafes add column if not exists table_count integer not null default 12;
alter table cafes add column if not exists wifi_ssid text default 'GlobeCafe_BKT';
alter table cafes add column if not exists wifi_password text default 'since1969';
alter table cafes add column if not exists automation_config jsonb not null default '{}'::jsonb;
alter table cafes add column if not exists offer_templates jsonb not null default '{}'::jsonb;
alter table cafes add column if not exists super_admin_pin text not null default '1969';
alter table cafes add column if not exists last_autosweep_at timestamptz;

create table if not exists customers (
  id uuid primary key default gen_random_uuid(),
  cafe_id uuid not null references cafes(id) on delete cascade,
  name text not null,
  whatsapp_number text not null,
  birthday_day integer check (birthday_day between 1 and 31),
  birthday_month integer check (birthday_month between 1 and 12),
  visit_count integer not null default 0,
  last_visit_at timestamptz,
  favourite_item text,
  marketing_consent boolean not null default false,
  consent_at timestamptz,
  created_at timestamptz not null default now(),
  constraint unique_cafe_whatsapp unique (cafe_id, whatsapp_number)
);

create table if not exists menu_items (
  id uuid primary key default gen_random_uuid(),
  cafe_id uuid not null references cafes(id) on delete cascade,
  name text not null,
  category text not null,
  price numeric(10, 2) not null,
  half_price numeric(10, 2),
  dietary text not null default 'veg' check (dietary in ('veg', 'non_veg')),
  earns_stamp boolean not null default true,
  is_available boolean not null default true,
  created_at timestamptz not null default now()
);

alter table menu_items add column if not exists half_price numeric(10, 2);
alter table menu_items add column if not exists dietary text not null default 'veg';

create table if not exists orders (
  id uuid primary key default gen_random_uuid(),
  cafe_id uuid not null references cafes(id) on delete cascade,
  customer_id uuid references customers(id) on delete set null,
  table_number text not null,
  items jsonb not null default '[]'::jsonb,
  amount numeric(10, 2) not null default 0,
  status text not null default 'new' check (status in ('new', 'preparing', 'completed', 'cancelled')),
  payment_status text not null default 'pending' check (payment_status in ('pending', 'paid')),
  payment_method text default 'counter',
  paid_at timestamptz,
  notes text,
  created_at timestamptz not null default now()
);

alter table orders add column if not exists payment_status text not null default 'pending';
alter table orders add column if not exists payment_method text default 'counter';
alter table orders add column if not exists payment_ref text;
alter table orders add column if not exists paid_at timestamptz;

create table if not exists stamps (
  id uuid primary key default gen_random_uuid(),
  cafe_id uuid not null references cafes(id) on delete cascade,
  customer_id uuid not null references customers(id) on delete cascade,
  order_id uuid references orders(id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists rewards (
  id uuid primary key default gen_random_uuid(),
  cafe_id uuid not null references cafes(id) on delete cascade,
  customer_id uuid not null references customers(id) on delete cascade,
  code text not null,
  type text not null default 'free_tea',
  status text not null default 'active' check (status in ('active', 'redeemed', 'expired')),
  expires_at timestamptz,
  redeemed_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists reviews (
  id uuid primary key default gen_random_uuid(),
  cafe_id uuid not null references cafes(id) on delete cascade,
  customer_id uuid references customers(id) on delete set null,
  channel text not null default 'google',
  requested_at timestamptz not null default now(),
  clicked_at timestamptz
);

create table if not exists offers (
  id uuid primary key default gen_random_uuid(),
  cafe_id uuid not null references cafes(id) on delete cascade,
  customer_id uuid not null references customers(id) on delete cascade,
  type text not null default 'comeback',
  message text not null,
  sent_at timestamptz not null default now(),
  returned_at timestamptz
);

create table if not exists whatsapp_logs (
  id uuid primary key default gen_random_uuid(),
  cafe_id uuid not null references cafes(id) on delete cascade,
  customer_id text,
  customer_name text not null,
  whatsapp_number text not null,
  template_name text not null,
  message text not null,
  provider text not null default 'Supabase Edge',
  status text not null default 'sent',
  message_id text,
  created_at timestamptz not null default now()
);

create index if not exists idx_customers_cafe_whatsapp on customers(cafe_id, whatsapp_number);
create index if not exists idx_customers_last_visit on customers(cafe_id, last_visit_at);
create index if not exists idx_menu_items_cafe on menu_items(cafe_id, category);
create index if not exists idx_orders_cafe_status on orders(cafe_id, status, created_at desc);
create index if not exists idx_stamps_customer on stamps(customer_id, created_at desc);
create index if not exists idx_rewards_customer on rewards(customer_id, status);
create index if not exists idx_offers_customer on offers(customer_id, sent_at desc);
create index if not exists idx_whatsapp_logs_cafe on whatsapp_logs(cafe_id, created_at desc);

alter table cafes enable row level security;
alter table customers enable row level security;
alter table menu_items enable row level security;
alter table orders enable row level security;
alter table stamps enable row level security;
alter table rewards enable row level security;
alter table reviews enable row level security;
alter table offers enable row level security;
alter table whatsapp_logs enable row level security;

drop policy if exists "Multi-device cafes access" on cafes;
drop policy if exists "Multi-device menu_items access" on menu_items;
drop policy if exists "Multi-device customers access" on customers;
drop policy if exists "Multi-device orders access" on orders;
drop policy if exists "Multi-device stamps access" on stamps;
drop policy if exists "Multi-device rewards access" on rewards;
drop policy if exists "Multi-device reviews access" on reviews;
drop policy if exists "Multi-device offers access" on offers;
drop policy if exists "Multi-device whatsapp_logs access" on whatsapp_logs;

create policy "Multi-device cafes access" on cafes for all using (true) with check (true);
create policy "Multi-device menu_items access" on menu_items for all using (true) with check (true);
create policy "Multi-device customers access" on customers for all using (true) with check (true);
create policy "Multi-device orders access" on orders for all using (true) with check (true);
create policy "Multi-device stamps access" on stamps for all using (true) with check (true);
create policy "Multi-device rewards access" on rewards for all using (true) with check (true);
create policy "Multi-device reviews access" on reviews for all using (true) with check (true);
create policy "Multi-device offers access" on offers for all using (true) with check (true);
create policy "Multi-device whatsapp_logs access" on whatsapp_logs for all using (true) with check (true);

do $$
begin
  alter publication supabase_realtime add table cafes, menu_items, customers, orders, stamps, rewards, offers, whatsapp_logs;
exception
  when others then null;
end $$;

create or replace function complete_order(p_order_id uuid)
returns jsonb
language plpgsql
security definer
as $$
declare
  v_order record;
  v_cafe record;
  v_has_stamp_item boolean := false;
  v_stamps_count integer;
  v_stamp_target integer;
  v_new_reward_code text := null;
  v_favourite_item text;
begin
  select * into v_order from orders where id = p_order_id for update;
  if not found then
    return jsonb_build_object('success', false, 'error', 'Order not found');
  end if;

  if v_order.status = 'completed' then
    return jsonb_build_object('success', true, 'message', 'Order already completed');
  end if;

  update orders set status = 'completed' where id = p_order_id;

  select * into v_cafe from cafes where id = v_order.cafe_id;
  v_stamp_target := coalesce(v_cafe.stamp_target, 5);

  if jsonb_array_length(coalesce(v_order.items, '[]'::jsonb)) > 0 then
    v_has_stamp_item := true;
  end if;

  if v_order.customer_id is not null then
    update customers
    set visit_count = visit_count + 1,
        last_visit_at = now()
    where id = v_order.customer_id;

    with item_counts as (
      select item->>'name' as item_name, sum((item->>'quantity')::integer) as total_qty
      from orders o,
      jsonb_array_elements(o.items) as item
      where o.customer_id = v_order.customer_id
        and o.status = 'completed'
      group by item_name
      order by total_qty desc
      limit 1
    )
    select item_name into v_favourite_item from item_counts;

    if v_favourite_item is not null then
      update customers set favourite_item = v_favourite_item where id = v_order.customer_id;
    end if;

    if v_has_stamp_item then
      if not exists (select 1 from stamps where order_id = p_order_id) then
        insert into stamps (cafe_id, customer_id, order_id)
        values (v_order.cafe_id, v_order.customer_id, p_order_id);
      end if;

      select count(*) into v_stamps_count
      from stamps s
      where s.customer_id = v_order.customer_id
        and s.cafe_id = v_order.cafe_id
        and s.created_at > coalesce(
          (select max(r.created_at) from rewards r where r.customer_id = v_order.customer_id and r.cafe_id = v_order.cafe_id),
          '1970-01-01'::timestamptz
        );

      if v_stamps_count >= v_stamp_target then
        v_new_reward_code := 'FREE-' || upper(substring(md5(random()::text || clock_timestamp()::text) from 1 for 4));
        insert into rewards (cafe_id, customer_id, code, type, status, expires_at)
        values (
          v_order.cafe_id,
          v_order.customer_id,
          v_new_reward_code,
          'free_tea',
          'active',
          now() + interval '30 days'
        );
      end if;
    end if;
  end if;

  return jsonb_build_object(
    'success', true,
    'order_id', p_order_id,
    'stamp_awarded', v_has_stamp_item,
    'reward_created', v_new_reward_code
  );
end;
$$;

notify pgrst, 'reload schema';
`;

export default async function handler(_req: any, res: any) {
  res.setHeader('Cache-Control', 'no-store');
  const connectionUrls = pickPostgresUrls();

  if (connectionUrls.length === 0) {
    res.status(200).json({
      ok: false,
      autoSetupAvailable: false,
      error: 'POSTGRES_URL environment variable is not set on this deployment.',
    });
    return;
  }

  let lastError: any = null;
  for (const connStr of connectionUrls) {
    const client = new Client(buildPgClientConfig(connStr));
    try {
      await client.connect();
      await client.query(SCHEMA_SQL);
      await new Promise(resolve => setTimeout(resolve, 600));
      res.status(200).json({ ok: true, autoSetupAvailable: true, initialized: true });
      return;
    } catch (err: any) {
      lastError = err;
      console.error('Auto init-db attempt failed:', err?.message || err);
    } finally {
      try {
        await client.end();
      } catch {
        // ignore close errors
      }
    }
  }

  res.status(200).json({
    ok: false,
    autoSetupAvailable: true,
    error: lastError?.message || 'Database initialization query failed',
  });
}
