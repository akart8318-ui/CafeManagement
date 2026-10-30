-- ==============================================================================
-- CafeLoop Demo Seed Data (Indian Edition)
-- 1 Cafe, 74 Menu Items, 40 Customers (varied last visits), 200 Orders
-- ==============================================================================

-- 1. Insert Demo Cafe
insert into cafes (
  id,
  name,
  logo_url,
  accent_colour,
  currency,
  timezone,
  google_review_link,
  stamp_target,
  comeback_days
) values (
  'a0000000-0000-0000-0000-000000000001',
  'CafeLoop • Artisan Coffee & Bites',
  'https://images.unsplash.com/photo-1554118811-1e0d58224f24?w=200&auto=format&fit=crop&q=80',
  '#E06D53',
  '₹',
  'Asia/Kolkata',
  'https://search.google.com/local/writereview?placeid=ChIJN1t_tDeuEmsRUsoyG83frY4',
  5,
  21
) on conflict (id) do update set
  name = excluded.name,
  accent_colour = excluded.accent_colour,
  currency = excluded.currency,
  timezone = excluded.timezone,
  stamp_target = excluded.stamp_target,
  comeback_days = excluded.comeback_days;

-- 2. Insert 74 Menu Items across 14 Categories
insert into menu_items (id, cafe_id, name, category, price, earns_stamp, is_available) values
  -- Being Hot With Coffee (Hot Coffees & Hot Chocolate)
  ('m0000000-0000-0000-0000-000000000001', 'a0000000-0000-0000-0000-000000000001', 'Piccolo', 'Being Hot With Coffee (Hot Coffees & Hot Chocolate)', 50.00, true, true),
  ('m0000000-0000-0000-0000-000000000002', 'a0000000-0000-0000-0000-000000000001', 'Espresso', 'Being Hot With Coffee (Hot Coffees & Hot Chocolate)', 75.00, true, true),
  ('m0000000-0000-0000-0000-000000000003', 'a0000000-0000-0000-0000-000000000001', 'Americano', 'Being Hot With Coffee (Hot Coffees & Hot Chocolate)', 75.00, true, true),
  ('m0000000-0000-0000-0000-000000000004', 'a0000000-0000-0000-0000-000000000001', 'Long Black', 'Being Hot With Coffee (Hot Coffees & Hot Chocolate)', 75.00, true, true),
  ('m0000000-0000-0000-0000-000000000005', 'a0000000-0000-0000-0000-000000000001', 'Cappuccino', 'Being Hot With Coffee (Hot Coffees & Hot Chocolate)', 75.00, true, true),
  ('m0000000-0000-0000-0000-000000000006', 'a0000000-0000-0000-0000-000000000001', 'Latte', 'Being Hot With Coffee (Hot Coffees & Hot Chocolate)', 86.00, true, true),
  ('m0000000-0000-0000-0000-000000000007', 'a0000000-0000-0000-0000-000000000001', 'Hot Chocolate', 'Being Hot With Coffee (Hot Coffees & Hot Chocolate)', 89.00, true, true),
  ('m0000000-0000-0000-0000-000000000008', 'a0000000-0000-0000-0000-000000000001', 'Cortado', 'Being Hot With Coffee (Hot Coffees & Hot Chocolate)', 96.00, true, true),
  ('m0000000-0000-0000-0000-000000000009', 'a0000000-0000-0000-0000-000000000001', 'Hazelnut Cappuccino', 'Being Hot With Coffee (Hot Coffees & Hot Chocolate)', 96.00, true, true),
  ('m0000000-0000-0000-0000-000000000010', 'a0000000-0000-0000-0000-000000000001', 'Irish Cappuccino', 'Being Hot With Coffee (Hot Coffees & Hot Chocolate)', 96.00, true, true),
  ('m0000000-0000-0000-0000-000000000011', 'a0000000-0000-0000-0000-000000000001', 'Caramel Latte', 'Being Hot With Coffee (Hot Coffees & Hot Chocolate)', 100.00, true, true),
  ('m0000000-0000-0000-0000-000000000012', 'a0000000-0000-0000-0000-000000000001', 'Vanilla Latte', 'Being Hot With Coffee (Hot Coffees & Hot Chocolate)', 100.00, true, true),
  ('m0000000-0000-0000-0000-000000000013', 'a0000000-0000-0000-0000-000000000001', 'Irish Latte', 'Being Hot With Coffee (Hot Coffees & Hot Chocolate)', 100.00, true, true),
  ('m0000000-0000-0000-0000-000000000014', 'a0000000-0000-0000-0000-000000000001', 'Mocha', 'Being Hot With Coffee (Hot Coffees & Hot Chocolate)', 100.00, true, true),
  ('m0000000-0000-0000-0000-000000000015', 'a0000000-0000-0000-0000-000000000001', 'Hazelnut Mocha', 'Being Hot With Coffee (Hot Coffees & Hot Chocolate)', 100.00, true, true),
  ('m0000000-0000-0000-0000-000000000016', 'a0000000-0000-0000-0000-000000000001', 'Cookie Crumble Mocha', 'Being Hot With Coffee (Hot Coffees & Hot Chocolate)', 125.00, true, true),

  -- Blend Cold Coffee, Frappes & Cold Rocks
  ('m0000000-0000-0000-0000-000000000017', 'a0000000-0000-0000-0000-000000000001', 'Cold Coffee', 'Blend Cold Coffee, Frappes & Cold Rocks', 110.00, true, true),
  ('m0000000-0000-0000-0000-000000000018', 'a0000000-0000-0000-0000-000000000001', 'Hazelnut Chocochips', 'Blend Cold Coffee, Frappes & Cold Rocks', 120.00, true, true),
  ('m0000000-0000-0000-0000-000000000019', 'a0000000-0000-0000-0000-000000000001', 'Caramel Butterscotch', 'Blend Cold Coffee, Frappes & Cold Rocks', 120.00, true, true),
  ('m0000000-0000-0000-0000-000000000020', 'a0000000-0000-0000-0000-000000000001', 'Hazelnut Mocha On Cold Rocks', 'Blend Cold Coffee, Frappes & Cold Rocks', 145.00, true, true),
  ('m0000000-0000-0000-0000-000000000021', 'a0000000-0000-0000-0000-000000000001', 'Frappe', 'Blend Cold Coffee, Frappes & Cold Rocks', 159.00, true, true),
  ('m0000000-0000-0000-0000-000000000022', 'a0000000-0000-0000-0000-000000000001', 'Chocolate Frappe', 'Blend Cold Coffee, Frappes & Cold Rocks', 189.00, true, true),
  ('m0000000-0000-0000-0000-000000000023', 'a0000000-0000-0000-0000-000000000001', 'Irish Frappe', 'Blend Cold Coffee, Frappes & Cold Rocks', 189.00, true, true),
  ('m0000000-0000-0000-0000-000000000024', 'a0000000-0000-0000-0000-000000000001', 'Caramel Hazelnut Frappe', 'Blend Cold Coffee, Frappes & Cold Rocks', 189.00, true, true),
  ('m0000000-0000-0000-0000-000000000025', 'a0000000-0000-0000-0000-000000000001', 'Mocha Dessert', 'Blend Cold Coffee, Frappes & Cold Rocks', 220.00, true, true),

  -- Exotic Juice Blend Coffee
  ('m0000000-0000-0000-0000-000000000026', 'a0000000-0000-0000-0000-000000000001', 'Cranberry', 'Exotic Juice Blend Coffee', 130.00, true, true),
  ('m0000000-0000-0000-0000-000000000027', 'a0000000-0000-0000-0000-000000000001', 'Blueberry', 'Exotic Juice Blend Coffee', 130.00, true, true),
  ('m0000000-0000-0000-0000-000000000028', 'a0000000-0000-0000-0000-000000000001', 'Guava', 'Exotic Juice Blend Coffee', 140.00, true, true),
  ('m0000000-0000-0000-0000-000000000029', 'a0000000-0000-0000-0000-000000000001', 'Kiwi', 'Exotic Juice Blend Coffee', 140.00, true, true),
  ('m0000000-0000-0000-0000-000000000030', 'a0000000-0000-0000-0000-000000000001', 'Mango', 'Exotic Juice Blend Coffee', 140.00, true, true),
  ('m0000000-0000-0000-0000-000000000031', 'a0000000-0000-0000-0000-000000000001', 'Pineapple', 'Exotic Juice Blend Coffee', 140.00, true, true),
  ('m0000000-0000-0000-0000-000000000032', 'a0000000-0000-0000-0000-000000000001', 'Litchi', 'Exotic Juice Blend Coffee', 140.00, true, true),

  -- Espresso Martinis (Non-Alcoholic)
  ('m0000000-0000-0000-0000-000000000033', 'a0000000-0000-0000-0000-000000000001', 'Cinnamon Espresso Martini', 'Espresso Martinis (Non-Alcoholic)', 129.00, true, true),
  ('m0000000-0000-0000-0000-000000000034', 'a0000000-0000-0000-0000-000000000001', 'Gingerbread Espresso Martini', 'Espresso Martinis (Non-Alcoholic)', 129.00, true, true),

  -- Shakes
  ('m0000000-0000-0000-0000-000000000035', 'a0000000-0000-0000-0000-000000000001', 'Cold Chocolate', 'Shakes', 125.00, false, true),
  ('m0000000-0000-0000-0000-000000000036', 'a0000000-0000-0000-0000-000000000001', 'Sinful Strawberry', 'Shakes', 125.00, false, true),
  ('m0000000-0000-0000-0000-000000000037', 'a0000000-0000-0000-0000-000000000001', 'Cookies And Crumble', 'Shakes', 145.00, false, true),
  ('m0000000-0000-0000-0000-000000000038', 'a0000000-0000-0000-0000-000000000001', 'Blueberry Shake', 'Shakes', 145.00, false, true),
  ('m0000000-0000-0000-0000-000000000039', 'a0000000-0000-0000-0000-000000000001', 'Kit-Kat Chocolate', 'Shakes', 145.00, false, true),
  ('m0000000-0000-0000-0000-000000000040', 'a0000000-0000-0000-0000-000000000001', 'Brownie Shake', 'Shakes', 155.00, false, true),
  ('m0000000-0000-0000-0000-000000000041', 'a0000000-0000-0000-0000-000000000001', 'Exotic Mango', 'Shakes', 149.00, false, true),
  ('m0000000-0000-0000-0000-000000000042', 'a0000000-0000-0000-0000-000000000001', 'Red Velvet Chocolate', 'Shakes', 159.00, false, true),

  -- Mocktails
  ('m0000000-0000-0000-0000-000000000043', 'a0000000-0000-0000-0000-000000000001', 'Mint Mojito', 'Mocktails', 99.00, false, true),
  ('m0000000-0000-0000-0000-000000000044', 'a0000000-0000-0000-0000-000000000001', 'Virgin Mojito', 'Mocktails', 109.00, false, true),
  ('m0000000-0000-0000-0000-000000000045', 'a0000000-0000-0000-0000-000000000001', 'Watermelon Mojito', 'Mocktails', 109.00, false, true),
  ('m0000000-0000-0000-0000-000000000046', 'a0000000-0000-0000-0000-000000000001', 'Mango Mojito', 'Mocktails', 109.00, false, true),
  ('m0000000-0000-0000-0000-000000000047', 'a0000000-0000-0000-0000-000000000001', 'Blueberry Mojito', 'Mocktails', 119.00, false, true),
  ('m0000000-0000-0000-0000-000000000048', 'a0000000-0000-0000-0000-000000000001', 'Strawberry Mojito', 'Mocktails', 119.00, false, true),

  -- Quick Bites
  ('m0000000-0000-0000-0000-000000000049', 'a0000000-0000-0000-0000-000000000001', 'Peri Peri Fries', 'Quick Bites', 109.00, false, true),
  ('m0000000-0000-0000-0000-000000000050', 'a0000000-0000-0000-0000-000000000001', 'Cheesy Garlic Bread', 'Quick Bites', 125.00, false, true),
  ('m0000000-0000-0000-0000-000000000051', 'a0000000-0000-0000-0000-000000000001', 'Exotic Veg Nuggets', 'Quick Bites', 125.00, false, true),

  -- Maggi
  ('m0000000-0000-0000-0000-000000000052', 'a0000000-0000-0000-0000-000000000001', 'Vegetable Maggi', 'Maggi', 75.00, false, true),
  ('m0000000-0000-0000-0000-000000000053', 'a0000000-0000-0000-0000-000000000001', 'Butter Masala Maggi', 'Maggi', 109.00, false, true),
  ('m0000000-0000-0000-0000-000000000054', 'a0000000-0000-0000-0000-000000000001', 'Peri-Peri Maggi', 'Maggi', 109.00, false, true),

  -- Sandwiches
  ('m0000000-0000-0000-0000-000000000055', 'a0000000-0000-0000-0000-000000000001', 'Cheese Salad', 'Sandwiches', 99.00, false, true),
  ('m0000000-0000-0000-0000-000000000056', 'a0000000-0000-0000-0000-000000000001', 'Veg Coleslaw', 'Sandwiches', 99.00, false, true),
  ('m0000000-0000-0000-0000-000000000057', 'a0000000-0000-0000-0000-000000000001', 'Mushroom Corn', 'Sandwiches', 125.00, false, true),
  ('m0000000-0000-0000-0000-000000000058', 'a0000000-0000-0000-0000-000000000001', 'Spinach Cheese And Corn', 'Sandwiches', 125.00, false, true),
  ('m0000000-0000-0000-0000-000000000059', 'a0000000-0000-0000-0000-000000000001', 'Onion Herbs', 'Sandwiches', 125.00, false, true),

  -- Burgers
  ('m0000000-0000-0000-0000-000000000060', 'a0000000-0000-0000-0000-000000000001', 'Aloo Tikki Burger', 'Burgers', 85.00, false, true),
  ('m0000000-0000-0000-0000-000000000061', 'a0000000-0000-0000-0000-000000000001', 'Cheese Veg Burger', 'Burgers', 99.00, false, true),
  ('m0000000-0000-0000-0000-000000000062', 'a0000000-0000-0000-0000-000000000001', 'Paneer Burger', 'Burgers', 125.00, false, true),
  ('m0000000-0000-0000-0000-000000000063', 'a0000000-0000-0000-0000-000000000001', 'Loaded Burger', 'Burgers', 160.00, false, true),

  -- Wraps, Subs & Hot Dogs
  ('m0000000-0000-0000-0000-000000000064', 'a0000000-0000-0000-0000-000000000001', 'Exotic Veg Wrap', 'Wraps, Subs & Hot Dogs', 125.00, false, true),
  ('m0000000-0000-0000-0000-000000000065', 'a0000000-0000-0000-0000-000000000001', 'Mushroom Wrap', 'Wraps, Subs & Hot Dogs', 139.00, false, true),
  ('m0000000-0000-0000-0000-000000000066', 'a0000000-0000-0000-0000-000000000001', 'Classic Paneer Wrap', 'Wraps, Subs & Hot Dogs', 149.00, false, true),
  ('m0000000-0000-0000-0000-000000000067', 'a0000000-0000-0000-0000-000000000001', 'Falafel Wrap', 'Wraps, Subs & Hot Dogs', 149.00, false, true),
  ('m0000000-0000-0000-0000-000000000068', 'a0000000-0000-0000-0000-000000000001', 'Paneer Tikka Sub', 'Wraps, Subs & Hot Dogs', 159.00, false, true),
  ('m0000000-0000-0000-0000-000000000069', 'a0000000-0000-0000-0000-000000000001', 'Mushroom Sub', 'Wraps, Subs & Hot Dogs', 159.00, false, true),
  ('m0000000-0000-0000-0000-000000000070', 'a0000000-0000-0000-0000-000000000001', 'Hot Dog', 'Wraps, Subs & Hot Dogs', 159.00, false, true),

  -- Pastries
  ('m0000000-0000-0000-0000-000000000071', 'a0000000-0000-0000-0000-000000000001', 'Pineapple Pastry', 'Pastries', 79.00, false, true),
  ('m0000000-0000-0000-0000-000000000072', 'a0000000-0000-0000-0000-000000000001', 'Black Forest Pastry', 'Pastries', 89.00, false, true),
  ('m0000000-0000-0000-0000-000000000073', 'a0000000-0000-0000-0000-000000000001', 'Mixed Fruit Pastry', 'Pastries', 89.00, false, true),
  ('m0000000-0000-0000-0000-000000000074', 'a0000000-0000-0000-0000-000000000001', 'Rasmalai Pastry', 'Pastries', 90.00, false, true),
  ('m0000000-0000-0000-0000-000000000075', 'a0000000-0000-0000-0000-000000000001', 'Choco Chip Pastry', 'Pastries', 90.00, false, true),
  ('m0000000-0000-0000-0000-000000000076', 'a0000000-0000-0000-0000-000000000001', 'Dark Truffle Pastry', 'Pastries', 90.00, false, true),
  ('m0000000-0000-0000-0000-000000000077', 'a0000000-0000-0000-0000-000000000001', 'White Forest Pastry', 'Pastries', 90.00, false, true),
  ('m0000000-0000-0000-0000-000000000078', 'a0000000-0000-0000-0000-000000000001', 'Butterscotch Pastry', 'Pastries', 90.00, false, true),
  ('m0000000-0000-0000-0000-000000000079', 'a0000000-0000-0000-0000-000000000001', 'Red Velvet Pastry', 'Pastries', 90.00, false, true),
  ('m0000000-0000-0000-0000-000000000080', 'a0000000-0000-0000-0000-000000000001', 'Nutella Pastry', 'Pastries', 90.00, false, true),

  -- Doughnuts
  ('m0000000-0000-0000-0000-000000000081', 'a0000000-0000-0000-0000-000000000001', 'Chocolate Doughnut', 'Doughnuts', 120.00, false, true),
  ('m0000000-0000-0000-0000-000000000082', 'a0000000-0000-0000-0000-000000000001', 'Milk Doughnut', 'Doughnuts', 120.00, false, true),

  -- Combos
  ('m0000000-0000-0000-0000-000000000083', 'a0000000-0000-0000-0000-000000000001', 'Hot Coffee With Aloo Tikki Burger', 'Combos', 130.00, true, true)
on conflict (id) do nothing;

-- 3. Insert 40 Indian Customers with varied last visits
insert into customers (id, cafe_id, name, whatsapp_number, birthday_day, birthday_month, visit_count, last_visit_at, favourite_item, marketing_consent, consent_at, created_at) values
  ('c0000000-0000-0000-0000-000000000001', 'a0000000-0000-0000-0000-000000000001', 'Aarav Sharma', '+919876500001', 15, 4, 18, now() - interval '2 hours', 'Cappuccino', true, now() - interval '50 days', now() - interval '55 days'),
  ('c0000000-0000-0000-0000-000000000002', 'a0000000-0000-0000-0000-000000000001', 'Ananya Patel', '+919876500002', 22, 9, 12, now() - interval '1 day', 'Hazelnut Cappuccino', true, now() - interval '40 days', now() - interval '45 days'),
  ('c0000000-0000-0000-0000-000000000003', 'a0000000-0000-0000-0000-000000000001', 'Rohan Verma', '+919876500003', 5, 11, 15, now() - interval '2 days', 'Cold Coffee', true, now() - interval '55 days', now() - interval '58 days'),
  ('c0000000-0000-0000-0000-000000000004', 'a0000000-0000-0000-0000-000000000001', 'Priya Nair', '+919876500004', 30, 1, 9, now() - interval '3 days', 'Caramel Latte', true, now() - interval '30 days', now() - interval '35 days'),
  ('c0000000-0000-0000-0000-000000000005', 'a0000000-0000-0000-0000-000000000001', 'Vikram Singh', '+919876500005', 12, 8, 22, now() - interval '4 days', 'Irish Latte', true, now() - interval '75 days', now() - interval '80 days'),
  ('c0000000-0000-0000-0000-000000000006', 'a0000000-0000-0000-0000-000000000001', 'Sneha Reddy', '+919876500006', 19, 3, 8, now() - interval '5 days', 'Frappe', false, null, now() - interval '25 days'),
  ('c0000000-0000-0000-0000-000000000007', 'a0000000-0000-0000-0000-000000000001', 'Aditya Joshi', '+919876500007', 8, 6, 5, now() - interval '7 days', 'Peri Peri Fries', true, now() - interval '28 days', now() - interval '30 days'),
  ('c0000000-0000-0000-0000-000000000008', 'a0000000-0000-0000-0000-000000000001', 'Diya Mehta', '+919876500008', 14, 10, 11, now() - interval '9 days', 'Hot Chocolate', true, now() - interval '45 days', now() - interval '50 days'),
  ('c0000000-0000-0000-0000-000000000009', 'a0000000-0000-0000-0000-000000000001', 'Arjun Gupta', '+919876500009', 27, 12, 14, now() - interval '12 days', 'Mocha', true, now() - interval '60 days', now() - interval '62 days'),
  ('c0000000-0000-0000-0000-000000000010', 'a0000000-0000-0000-0000-000000000010', 'Ishita Iyer', '+919876500010', 3, 5, 7, now() - interval '15 days', 'Chocolate Frappe', true, now() - interval '35 days', now() - interval '40 days'),
  ('c0000000-0000-0000-0000-000000000011', 'a0000000-0000-0000-0000-000000000001', 'Kabir Malhotra', '+919876500011', 11, 2, 6, now() - interval '18 days', 'Americano', false, null, now() - interval '30 days'),
  ('c0000000-0000-0000-0000-000000000012', 'a0000000-0000-0000-0000-000000000001', 'Pooja Rao', '+919876500012', 17, 7, 13, now() - interval '20 days', 'Latte', true, now() - interval '55 days', now() - interval '60 days'),
  ('c0000000-0000-0000-0000-000000000013', 'a0000000-0000-0000-0000-000000000001', 'Siddharth Roy', '+919876500013', 24, 9, 4, now() - interval '22 days', 'Cold Coffee', true, now() - interval '45 days', now() - interval '50 days'),
  ('c0000000-0000-0000-0000-000000000014', 'a0000000-0000-0000-0000-000000000001', 'Riya Kapoor', '+919876500014', 4, 8, 9, now() - interval '25 days', 'Mint Mojito', true, now() - interval '60 days', now() - interval '65 days'),
  ('c0000000-0000-0000-0000-000000000015', 'a0000000-0000-0000-0000-000000000001', 'Karan Bhatia', '+919876500015', 29, 3, 6, now() - interval '28 days', 'Cheesy Garlic Bread', true, now() - interval '50 days', now() - interval '55 days'),
  ('c0000000-0000-0000-0000-000000000016', 'a0000000-0000-0000-0000-000000000001', 'Tanvi Saxena', '+919876500016', 10, 1, 8, now() - interval '30 days', 'Aloo Tikki Burger', true, now() - interval '55 days', now() - interval '60 days'),
  ('c0000000-0000-0000-0000-000000000017', 'a0000000-0000-0000-0000-000000000001', 'Varun Chopra', '+919876500017', 25, 6, 5, now() - interval '33 days', 'Hazelnut Mocha', true, now() - interval '42 days', now() - interval '46 days'),
  ('c0000000-0000-0000-0000-000000000018', 'a0000000-0000-0000-0000-000000000001', 'Neha Deshmukh', '+919876500018', 16, 2, 7, now() - interval '35 days', 'Brownie Shake', true, now() - interval '65 days', now() - interval '70 days'),
  ('c0000000-0000-0000-0000-000000000019', 'a0000000-0000-0000-0000-000000000001', 'Rahul Menon', '+919876500019', 21, 7, 4, now() - interval '38 days', 'Espresso', false, null, now() - interval '45 days'),
  ('c0000000-0000-0000-0000-000000000020', 'a0000000-0000-0000-0000-000000000001', 'Meera Kulkarni', '+919876500020', 2, 11, 10, now() - interval '41 days', 'Cappuccino', true, now() - interval '70 days', now() - interval '75 days'),
  ('c0000000-0000-0000-0000-000000000021', 'a0000000-0000-0000-0000-000000000001', 'Devansh Agarwal', '+919876500021', 13, 9, 3, now() - interval '43 days', 'Peri-Peri Maggi', true, now() - interval '50 days', now() - interval '52 days'),
  ('c0000000-0000-0000-0000-000000000022', 'a0000000-0000-0000-0000-000000000001', 'Shreya Das', '+919876500022', 7, 3, 6, now() - interval '45 days', 'Dark Truffle Pastry', true, now() - interval '62 days', now() - interval '68 days'),
  ('c0000000-0000-0000-0000-000000000023', 'a0000000-0000-0000-0000-000000000001', 'Yash Singhania', '+919876500023', 29, 10, 4, now() - interval '48 days', 'Classic Paneer Wrap', true, now() - interval '70 days', now() - interval '74 days'),
  ('c0000000-0000-0000-0000-000000000024', 'a0000000-0000-0000-0000-000000000001', 'Natasha Pillai', '+919876500024', 6, 12, 8, now() - interval '52 days', 'Frappe', true, now() - interval '75 days', now() - interval '80 days'),
  ('c0000000-0000-0000-0000-000000000025', 'a0000000-0000-0000-0000-000000000001', 'Harshvardhan Jain', '+919876500025', 18, 5, 5, now() - interval '55 days', 'Long Black', true, now() - interval '68 days', now() - interval '72 days'),
  ('c0000000-0000-0000-0000-000000000026', 'a0000000-0000-0000-0000-000000000001', 'Kriti Sen', '+919876500026', 31, 8, 2, now() - interval '58 days', 'Blueberry Shake', false, null, now() - interval '60 days'),
  ('c0000000-0000-0000-0000-000000000027', 'a0000000-0000-0000-0000-000000000001', 'Manav Khurana', '+919876500027', 15, 11, 6, now() - interval '61 days', 'Caramel Hazelnut Frappe', true, now() - interval '80 days', now() - interval '85 days'),
  ('c0000000-0000-0000-0000-000000000028', 'a0000000-0000-0000-0000-000000000001', 'Alisha Fernandes', '+919876500028', 1, 4, 3, now() - interval '63 days', 'Rasmalai Pastry', true, now() - interval '70 days', now() - interval '73 days'),
  ('c0000000-0000-0000-0000-000000000029', 'a0000000-0000-0000-0000-000000000001', 'Ayush Trivedi', '+919876500029', 11, 9, 7, now() - interval '68 days', 'Hot Coffee With Aloo Tikki Burger', true, now() - interval '85 days', now() - interval '88 days'),
  ('c0000000-0000-0000-0000-000000000030', 'a0000000-0000-0000-0000-000000000001', 'Simran Kaur', '+919876500030', 20, 1, 5, now() - interval '72 days', 'Cortado', true, now() - interval '80 days', now() - interval '85 days'),
  ('c0000000-0000-0000-0000-000000000031', 'a0000000-0000-0000-0000-000000000001', 'Kunal Bansal', '+919876500031', 5, 10, 5, now() - interval '1 day', 'Cinnamon Espresso Martini', true, now() - interval '20 days', now() - interval '25 days'),
  ('c0000000-0000-0000-0000-000000000032', 'a0000000-0000-0000-0000-000000000001', 'Rashi Bhatt', '+919876500032', 28, 2, 1, now() - interval '3 hours', 'Virgin Mojito', true, now() - interval '3 hours', now() - interval '3 hours'),
  ('c0000000-0000-0000-0000-000000000033', 'a0000000-0000-0000-0000-000000000001', 'Nikhil Nambiar', '+919876500033', 14, 7, 2, now() - interval '2 hours', 'Paneer Tikka Sub', true, now() - interval '5 days', now() - interval '5 days'),
  ('c0000000-0000-0000-0000-000000000034', 'a0000000-0000-0000-0000-000000000001', 'Avani Hegde', '+919876500034', 19, 5, 14, now() - interval '2 days', 'Irish Frappe', true, now() - interval '50 days', now() - interval '55 days'),
  ('c0000000-0000-0000-0000-000000000035', 'a0000000-0000-0000-0000-000000000001', 'Dhruv Sethi', '+919876500035', 3, 3, 8, now() - interval '4 days', 'Vegetable Maggi', false, null, now() - interval '30 days'),
  ('c0000000-0000-0000-0000-000000000036', 'a0000000-0000-0000-0000-000000000001', 'Sanjana Goel', '+919876500036', 27, 11, 11, now() - interval '5 days', 'Cookie Crumble Mocha', true, now() - interval '40 days', now() - interval '45 days'),
  ('c0000000-0000-0000-0000-000000000037', 'a0000000-0000-0000-0000-000000000001', 'Pranav Mittal', '+919876500037', 12, 8, 5, now() - interval '6 days', 'Loaded Burger', true, now() - interval '35 days', now() - interval '38 days'),
  ('c0000000-0000-0000-0000-000000000038', 'a0000000-0000-0000-0000-000000000001', 'Tara Mukherjee', '+919876500038', 9, 12, 16, now() - interval '7 days', 'Hazelnut Chocochips', true, now() - interval '65 days', now() - interval '70 days'),
  ('c0000000-0000-0000-0000-000000000039', 'a0000000-0000-0000-0000-000000000001', 'Gaurav Pandey', '+919876500039', 18, 4, 3, now() - interval '9 days', 'Chocolate Doughnut', false, null, now() - interval '15 days'),
  ('c0000000-0000-0000-0000-000000000040', 'a0000000-0000-0000-0000-000000000001', 'Anika Bose', '+919876500040', 23, 7, 10, now() - interval '10 days', 'Cranberry', true, now() - interval '48 days', now() - interval '52 days')
on conflict (cafe_id, whatsapp_number) do nothing;

-- 4. Insert Stamps for active regulars
insert into stamps (id, cafe_id, customer_id, created_at) values
  -- Aarav Sharma has 3 stamps toward 5
  (gen_random_uuid(), 'a0000000-0000-0000-0000-000000000001', 'c0000000-0000-0000-0000-000000000001', now() - interval '8 days'),
  (gen_random_uuid(), 'a0000000-0000-0000-0000-000000000001', 'c0000000-0000-0000-0000-000000000001', now() - interval '4 days'),
  (gen_random_uuid(), 'a0000000-0000-0000-0000-000000000001', 'c0000000-0000-0000-0000-000000000001', now() - interval '2 hours'),
  -- Ananya Patel has 2 stamps
  (gen_random_uuid(), 'a0000000-0000-0000-0000-000000000001', 'c0000000-0000-0000-0000-000000000002', now() - interval '12 days'),
  (gen_random_uuid(), 'a0000000-0000-0000-0000-000000000001', 'c0000000-0000-0000-0000-000000000002', now() - interval '1 day'),
  -- Kunal Bansal stamps
  (gen_random_uuid(), 'a0000000-0000-0000-0000-000000000001', 'c0000000-0000-0000-0000-000000000031', now() - interval '15 days'),
  (gen_random_uuid(), 'a0000000-0000-0000-0000-000000000001', 'c0000000-0000-0000-0000-000000000031', now() - interval '10 days'),
  (gen_random_uuid(), 'a0000000-0000-0000-0000-000000000001', 'c0000000-0000-0000-0000-000000000031', now() - interval '6 days'),
  (gen_random_uuid(), 'a0000000-0000-0000-0000-000000000001', 'c0000000-0000-0000-0000-000000000031', now() - interval '3 days'),
  (gen_random_uuid(), 'a0000000-0000-0000-0000-000000000001', 'c0000000-0000-0000-0000-000000000031', now() - interval '1 day');

-- 5. Insert active reward for Kunal Bansal (reached 5 stamps previously)
insert into rewards (id, cafe_id, customer_id, code, type, status, expires_at, created_at) values
  ('r0000000-0000-0000-0000-000000000001', 'a0000000-0000-0000-0000-000000000001', 'c0000000-0000-0000-0000-000000000031', 'FREE-8492', 'free_coffee', 'active', now() + interval '25 days', now() - interval '1 day')
on conflict (id) do nothing;

-- 6. Insert 200 Orders across the past 60 days
do $$
declare
  i integer;
  v_cafe_id uuid := 'a0000000-0000-0000-0000-000000000001';
  v_cust_id uuid;
  v_days_ago numeric;
  v_status text;
  v_table text;
  v_amount numeric(10,2);
  v_items jsonb;
begin
  for i in 1..200 loop
    -- Customer selection
    select id into v_cust_id from customers where cafe_id = v_cafe_id offset (floor(random() * 40)) limit 1;

    -- Time distribution: 12 orders today, rest spread over 60 days
    if i <= 12 then
      v_days_ago := random() * 0.4; -- within today
      if i <= 3 then
        v_status := 'new';
      elsif i <= 6 then
        v_status := 'preparing';
      else
        v_status := 'completed';
      end if;
    else
      v_days_ago := 1 + random() * 59;
      v_status := 'completed';
    end if;

    v_table := (1 + floor(random() * 12))::text;

    -- Generate realistic items in Rupees
    if (i % 3) = 0 then
      v_items := jsonb_build_array(
        jsonb_build_object('id', 'm0000000-0000-0000-0000-000000000005', 'name', 'Cappuccino', 'price', 75.00, 'quantity', 2, 'earns_stamp', true),
        jsonb_build_object('id', 'm0000000-0000-0000-0000-000000000049', 'name', 'Peri Peri Fries', 'price', 109.00, 'quantity', 1, 'earns_stamp', false)
      );
      v_amount := 259.00;
    elsif (i % 3) = 1 then
      v_items := jsonb_build_array(
        jsonb_build_object('id', 'm0000000-0000-0000-0000-000000000017', 'name', 'Cold Coffee', 'price', 110.00, 'quantity', 1, 'earns_stamp', true),
        jsonb_build_object('id', 'm0000000-0000-0000-0000-000000000060', 'name', 'Aloo Tikki Burger', 'price', 85.00, 'quantity', 1, 'earns_stamp', false)
      );
      v_amount := 195.00;
    else
      v_items := jsonb_build_array(
        jsonb_build_object('id', 'm0000000-0000-0000-0000-000000000083', 'name', 'Hot Coffee With Aloo Tikki Burger', 'price', 130.00, 'quantity', 1, 'earns_stamp', true),
        jsonb_build_object('id', 'm0000000-0000-0000-0000-000000000076', 'name', 'Dark Truffle Pastry', 'price', 90.00, 'quantity', 1, 'earns_stamp', false)
      );
      v_amount := 220.00;
    end if;

    insert into orders (
      cafe_id,
      customer_id,
      table_number,
      items,
      amount,
      status,
      notes,
      created_at
    ) values (
      v_cafe_id,
      v_cust_id,
      v_table,
      v_items,
      v_amount,
      v_status,
      case when random() > 0.8 then 'Extra hot please' when random() > 0.6 then 'Less sugar' else null end,
      now() - (v_days_ago || ' days')::interval
    );
  end loop;
end;
$$;
