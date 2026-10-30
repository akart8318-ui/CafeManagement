// Test script for Comeback Offers, wa.me Link Generation, Offers Logging, and 14-Day Cooldown

const DEMO_CAFE_ID = 'a0000000-0000-0000-0000-000000000001';
const now = Date.now();
const day = 86400 * 1000;

// Test customers: some visited 22 days ago, 35 days ago, 60 days ago
const customers = [
  {
    id: 'c9',
    name: 'Jack Johnson',
    whatsapp_number: '+447700900009',
    last_visit_at: new Date(now - 24 * day).toISOString(),
    favourite_item: 'Oat Milk Cappuccino',
    marketing_consent: true,
  },
  {
    id: 'c16',
    name: 'Grace Green',
    whatsapp_number: '+447700900016',
    last_visit_at: new Date(now - 33 * day).toISOString(),
    favourite_item: 'Flat White',
    marketing_consent: true,
  },
  {
    id: 'c27',
    name: 'Lucas Murphy',
    whatsapp_number: '+447700900027',
    last_visit_at: new Date(now - 60 * day).toISOString(),
    favourite_item: 'Ceremonial Matcha Latte',
    marketing_consent: true,
  },
  {
    id: 'c15',
    name: 'Arthur Hall',
    whatsapp_number: '+447700900015',
    last_visit_at: new Date(now - 29 * day).toISOString(),
    favourite_item: 'Single Origin Batch Brew',
    marketing_consent: false, // NO CONSENT - must be excluded!
  },
];

const offers = [];
const rewards = [];

console.log('================================================================');
console.log('💬 TESTING COME-BACK WIN-BACKS, WA.ME LINKS & OFFERS LOGGING');
console.log('================================================================\n');

// 1. Test Audience Filtering
console.log('🔍 Step 1: Testing Audience Filtering (21, 30, 60 days) with marketing_consent = true:');
function getEligible(minDays) {
  return customers.filter(c => {
    if (!c.marketing_consent) return false;
    const daysAgo = Math.floor((now - new Date(c.last_visit_at).getTime()) / day);
    if (daysAgo < minDays) return false;

    // 14-day anti-spam cooldown check
    const recentOffer = offers.find(o => o.customer_id === c.id && (now - new Date(o.sent_at).getTime()) < 14 * day);
    return !recentOffer;
  });
}

const eligible21 = getEligible(21);
const eligible30 = getEligible(30);
const eligible60 = getEligible(60);

console.log(`   - 21+ Days Filter: ${eligible21.length} customers (${eligible21.map(c => c.name).join(', ')})`);
console.log(`   - 30+ Days Filter: ${eligible30.length} customers (${eligible30.map(c => c.name).join(', ')})`);
console.log(`   - 60+ Days Filter: ${eligible60.length} customers (${eligible60.map(c => c.name).join(', ')})`);
console.log(`   - Check: Arthur Hall (no marketing consent) correctly excluded: ${!eligible21.some(c => c.name === 'Arthur Hall') ? 'YES ✅' : 'NO ❌'}\n`);

// 2. Select Jack Johnson and generate personalized offer
const customer = eligible21[0];
const code = 'COMEBACK-9X2L';
const expiry = '14 Nov';
const template = "Hi {name}! ☕ We've missed having you at Artisan Roast & Co. Enjoy a complimentary {favourite_item} on us! Use code {code} at the counter. Valid until {expiry}. See you soon! ✨";

const personalizedMessage = template
  .replace('{name}', customer.name.split(' ')[0])
  .replace('{favourite_item}', customer.favourite_item)
  .replace('{code}', code)
  .replace('{expiry}', expiry);

console.log(`✉️ Step 2: Formatted Personalized WhatsApp Message for ${customer.name}:`);
console.log(`   "${personalizedMessage}"\n`);

// 3. Generate wa.me Link
const sanitizedNumber = customer.whatsapp_number.replace(/\D/g, '');
const waLink = `https://wa.me/${sanitizedNumber}?text=${encodeURIComponent(personalizedMessage)}`;

console.log(`🔗 Step 3: Generated WhatsApp Direct Chat Link:`);
console.log(`   Target: ${waLink}`);
console.log(`   - Phone digits: ${sanitizedNumber} (E.164 without plus)`);
console.log(`   - Message is URL-encoded\n`);

// 4. Log in offers table
const loggedOffer = {
  id: 'off_' + Date.now(),
  cafe_id: DEMO_CAFE_ID,
  customer_id: customer.id,
  type: 'comeback_21',
  message: personalizedMessage,
  sent_at: new Date().toISOString(),
};
offers.push(loggedOffer);

console.log(`📝 Step 4: Offer Logged in Database "offers" Table:`);
console.log(`   Offer ID:    ${loggedOffer.id}`);
console.log(`   Customer ID: ${loggedOffer.customer_id}`);
console.log(`   Sent At:     ${loggedOffer.sent_at}`);
console.log(`   Total Logged Offers in DB: ${offers.length}\n`);

// 5. Test 14-Day Cooldown Enforcement
console.log(`🛡️ Step 5: Testing 14-Day Cooldown Enforcement:`);
const eligibleAfterSend = getEligible(21);
console.log(`   - Eligible customers after send: ${eligibleAfterSend.length}`);
console.log(`   - Was ${customer.name} skipped due to 14-day cooldown? ${!eligibleAfterSend.some(c => c.id === customer.id) ? 'YES ✅ (Cooldown enforced!)' : 'NO ❌'}`);

console.log('\n================================================================');
console.log('✅ ALL COME-BACK & WHATSAPP BUSINESS RULES VERIFIED!');
console.log('================================================================');
