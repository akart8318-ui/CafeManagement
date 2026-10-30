# CafeLoop • Indian Cafe QR Table Ordering & Loyalty Platform

> Modern QR table ordering, digital coffee stamp cards, and automated WhatsApp win-backs tailored for Indian cafes and restaurants.

![Tech Stack](https://img.shields.io/badge/Stack-React%20%7C%20TypeScript%20%7C%20Vite%20%7C%20TailwindCSS-emerald)
![Currency](https://img.shields.io/badge/Currency-₹%20INR-blue)
![Database](https://img.shields.io/badge/Backend-Supabase%20%2B%20Offline%20Mock%20DB-orange)

---

## ✨ Features

### ☕ Customer Mobile Experience (Scan & Go)
- **Table QR Ordering (`/order?table=N`)**: Instant visual menu with 83 authentic Indian cafe items across 14 categories.
- **Cart & Table Delivery**: Add items, notes (*"Less sugar please"*), review total in ₹, and place order directly to the barista.
- **Zero App Install**: Operates completely in mobile web browsers at optimal 375px responsive mobile width.
- **Digital Stamp Card (`/card`)**: Digital loyalty card tracking visits and coffee stamps. Every coffee-eligible order awards 1 stamp toward the 5-stamp target.
- **Reward Voucher (`/reward?code=FREE-XXXX`)**: Animated confetti celebration upon completing 5 stamps, displaying a unique redeemable voucher code and a direct *"Leave a Google Review"* button.

### 👨‍🍳 Barista & Owner Operations
- **Live Kitchen & Barista Board (`/owner/orders`)**: 3-column kanban board (`New`, `Preparing`, `Completed`) with real-time updates and audio chimes.
- **Automated Business Rules**:
  - Automatically awards stamps when an order with coffee is marked completed.
  - Automatically increments customer `visit_count` and updates `last_visit_at`.
  - Automatically generates `FREE-XXXX` reward vouchers when customer hits stamp target.
- **Owner Dashboard (`/owner/dashboard`)**: Today's revenue in ₹, 7-day sales bar chart, top 5 bestsellers, repeat customer retention rate.
- **Comeback Win-Backs (`/owner/comeback`)**: Filter customers inactive for 21, 30, or 60 days and send personalized WhatsApp win-back offers with 1-click `wa.me` links or Twilio Edge Function integration.
- **Printable QR Code Generator (`/owner/qr`)**: Instant high-resolution printable table QR codes for tables 1 to 12.
- **Customer Management & Privacy**: Full GDPR/India PDP-compliant delete customer button that purges customer records, orders, stamps, and rewards.

---

## 🍽️ Indian Menu Catalogue (83 Items Across 14 Categories)

1. **Being Hot With Coffee (Hot Coffees & Hot Chocolate)** (16 items, ₹50 – ₹125) *(earns stamp)*
2. **Blend Cold Coffee, Frappes & Cold Rocks** (9 items, ₹110 – ₹220) *(earns stamp)*
3. **Exotic Juice Blend Coffee** (7 items, ₹130 – ₹140) *(earns stamp)*
4. **Espresso Martinis (Non-Alcoholic)** (2 items, ₹129) *(earns stamp)*
5. **Combos** (Hot Coffee With Aloo Tikki Burger at ₹130) *(earns stamp)*
6. **Shakes** (8 items, ₹125 – ₹159)
7. **Mocktails** (6 items, ₹99 – ₹119)
8. **Quick Bites** (Peri Peri Fries ₹109, Cheesy Garlic Bread ₹125, Veg Nuggets ₹125)
9. **Maggi** (Vegetable ₹75, Butter Masala ₹109, Peri-Peri ₹109)
10. **Sandwiches** (5 items, ₹99 – ₹125)
11. **Burgers** (Aloo Tikki ₹85, Cheese Veg ₹99, Paneer ₹125, Loaded ₹160)
12. **Wraps, Subs & Hot Dogs** (7 items, ₹125 – ₹159)
13. **Pastries** (10 items, ₹79 – ₹90)
14. **Doughnuts** (Chocolate ₹120, Milk ₹120)

---

## 🚀 Quick Start (Local Development)

```bash
# 1. Clone repository
git clone https://github.com/akart8318-ui/CafeManagement.git
cd CafeManagement

# 2. Install dependencies
npm install

# 3. Start development server
npm run dev
```

Visit `http://localhost:5173/` in your browser.

> **Note**: CafeLoop runs immediately in **Local Demo Mode** using its built-in offline database (`cafeloop_mock_db_v2`), pre-loaded with 40 Indian customer profiles and 200 realistic orders in ₹. No external database setup is required to run and test!

---

## 🌐 Connecting to Supabase (Optional for Production)

If you wish to use a live PostgreSQL backend:

1. Create a project at [supabase.com](https://supabase.com).
2. Go to the **SQL Editor** in your Supabase dashboard and run:
   - `supabase/schema.sql` (Tables, RLS policies, trigger functions).
   - `supabase/seed.sql` (Demo data with Indian cafe menu & customers).
3. Copy `.env.example` to `.env`:
   ```bash
   cp .env.example .env
   ```
4. Enter your Supabase credentials:
   ```env
   VITE_SUPABASE_URL=https://your-project.supabase.co
   VITE_SUPABASE_ANON_KEY=your-anon-key
   ```
5. Deploy Edge Functions (optional):
   ```bash
   supabase functions deploy send_whatsapp
   ```

---

## 📦 Deployment (Vercel / Netlify / Cloudflare Pages)

The repository includes pre-configured SPA routing configs ([vercel.json](vercel.json) and [public/_redirects](public/_redirects)).

### Deploying to Vercel
1. Import this repository into [Vercel](https://vercel.com).
2. Framework Preset: **Vite**.
3. Build Command: `npm run build`.
4. Output Directory: `dist`.
5. Add environment variables if using Supabase (`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`).
6. Click **Deploy**.

---

## 🛠️ Tech Stack
- **Frontend**: React 18, TypeScript, Vite
- **Styling**: TailwindCSS, Lucide Icons, Canvas Confetti
- **State & Data**: Offline-first reactive mock store with automatic localStorage versioning + Supabase PostgreSQL client
- **Phone & Formatting**: E.164 international phone formatting with India default (`+91`)
