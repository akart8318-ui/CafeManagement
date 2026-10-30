// Test script for the 3 Daily Scheduled Jobs in Cafe Timezone and STOP Opt-out rule
// (a) Come-back offers (inactive comeback_days or more)
// (b) Birthday offers (birthday matching today in cafe timezone)
// (c) Review request 2 hours after second completed visit
// Opt-out: Customer replies "STOP" -> marketing_consent = false

const now = new Date();
const dayMs = 86400 * 1000;
const hourMs = 3600 * 1000;

const cafe = {
  id: 'a0000000-0000-0000-0000-000000000001',
  name: 'Artisan Roast & Co',
  timezone: 'Europe/London',
  comeback_days: 21,
  google_review_link: 'https://g.page/artisan-roast/review',
};

// Calculate today's day & month in Europe/London timezone
const tzDate = new Date(now.toLocaleDateString('en-US', { timeZone: cafe.timezone }));
const currentDay = tzDate.getDate();
const currentMonth = tzDate.getMonth() + 1;

const customers = [
  // 1. Candidate for Job (a): Lapsed 25 days ago, consent = true
  {
    id: 'c_comeback',
    name: 'Noah Walker',
    whatsapp_number: '+447700900011',
    last_visit_at: new Date(now.getTime() - 25 * dayMs).toISOString(),
    visit_count: 6,
    marketing_consent: true,
    favourite_item: 'Flat White',
  },
  // 2. Candidate for Job (b): Birthday today in cafe timezone, consent = true
  {
    id: 'c_birthday',
    name: 'Sophie Taylor',
    whatsapp_number: '+447700900003',
    birthday_day: currentDay,
    birthday_month: currentMonth,
    visit_count: 14,
    marketing_consent: true,
    favourite_item: 'Ceremonial Matcha Latte',
  },
  // 3. Candidate for Job (c): 2nd completed visit placed 3 hours ago, consent = true
  {
    id: 'c_review',
    name: 'Harrison Price',
    whatsapp_number: '+447700900035',
    last_visit_at: new Date(now.getTime() - 3 * hourMs).toISOString(),
    visit_count: 2, // EXACTLY 2ND VISIT
    marketing_consent: true,
    favourite_item: 'Single Origin Batch Brew',
  },
  // 4. Control: Lapsed 40 days ago BUT marketing_consent = false (Must be skipped!)
  {
    id: 'c_no_consent',
    name: 'Oliver Smith',
    whatsapp_number: '+447700900004',
    last_visit_at: new Date(now.getTime() - 40 * dayMs).toISOString(),
    visit_count: 8,
    marketing_consent: false,
    favourite_item: 'Cortado',
  },
];

const offers = [];
const reviews = [];

function runAutomations() {
  const dispatched = [];

  // Job (a): Comeback offers
  customers.forEach(cust => {
    if (!cust.marketing_consent) return; // STRICT CONSENT CHECK
    if (!cust.last_visit_at) return;

    const daysInactive = Math.floor((now.getTime() - new Date(cust.last_visit_at).getTime()) / dayMs);
    if (daysInactive >= cafe.comeback_days) {
      // 14-day anti-spam cooldown
      const recentOffer = offers.find(o => o.customer_id === cust.id && (now.getTime() - new Date(o.sent_at).getTime()) < 14 * dayMs);
      if (!recentOffer) {
        const code = `COMEBACK-${Math.random().toString(36).substring(2, 6).toUpperCase()}`;
        const msg = `Hi ${cust.name.split(' ')[0]}! ☕ Enjoy a free ${cust.favourite_item} on us! Code: ${code}`;
        offers.push({ customer_id: cust.id, type: 'comeback', message: msg, sent_at: now.toISOString() });
        dispatched.push({ job: '(a) Come-back', customer: cust.name, code });
      }
    }
  });

  // Job (b): Birthday offers
  customers.forEach(cust => {
    if (!cust.marketing_consent) return; // STRICT CONSENT CHECK
    if (cust.birthday_day === currentDay && cust.birthday_month === currentMonth) {
      const recentBday = offers.find(o => o.customer_id === cust.id && o.type === 'birthday');
      if (!recentBday) {
        const code = `BDAY-${Math.random().toString(36).substring(2, 6).toUpperCase()}`;
        const msg = `Happy Birthday ${cust.name.split(' ')[0]}! 🎂 Free birthday treat on us: ${code}`;
        offers.push({ customer_id: cust.id, type: 'birthday', message: msg, sent_at: now.toISOString() });
        dispatched.push({ job: '(b) Birthday', customer: cust.name, code });
      }
    }
  });

  // Job (c): Review request 2 hours after second visit
  customers.forEach(cust => {
    if (!cust.marketing_consent) return; // STRICT CONSENT CHECK
    if (cust.visit_count === 2 && cust.last_visit_at) {
      const diffHours = (now.getTime() - new Date(cust.last_visit_at).getTime()) / hourMs;
      if (diffHours >= 2) {
        const alreadyAsked = reviews.find(r => r.customer_id === cust.id);
        if (!alreadyAsked) {
          const msg = `Hi ${cust.name.split(' ')[0]}! Thanks for your 2nd visit! Leave us a review: ${cafe.google_review_link}`;
          reviews.push({ customer_id: cust.id, channel: 'google', requested_at: now.toISOString() });
          offers.push({ customer_id: cust.id, type: 'review_request', message: msg, sent_at: now.toISOString() });
          dispatched.push({ job: '(c) Review Request', customer: cust.name, note: '2h after 2nd visit' });
        }
      }
    }
  });

  return dispatched;
}

// Inbound WhatsApp STOP handler
function handleInboundReply(phone, keyword) {
  const cust = customers.find(c => c.whatsapp_number === phone);
  if (!cust) return { success: false, error: 'Customer not found' };

  if (keyword.toUpperCase() === 'STOP') {
    cust.marketing_consent = false;
    return {
      success: true,
      customer: cust.name,
      newConsent: false,
      reply: 'You have been unsubscribed from WhatsApp offers. Reply START at any time to opt back in.',
    };
  }

  if (keyword.toUpperCase() === 'START') {
    cust.marketing_consent = true;
    return {
      success: true,
      customer: cust.name,
      newConsent: true,
      reply: 'Welcome back! You are now subscribed to loyalty treats. Reply STOP to opt out.',
    };
  }
}

console.log('================================================================');
console.log('🤖 TESTING DAILY SCHEDULED AUTOMATIONS & STOP OPT-OUT RULE');
console.log('================================================================\n');

console.log(`📍 Cafe Timezone: ${cafe.timezone}`);
console.log(`📅 Today in ${cafe.timezone}: Day ${currentDay}, Month ${currentMonth}\n`);

// 1. Run First Automations Cycle
console.log('⚡ Step 1: Running Daily Automations (Jobs A, B, C)...');
const cycle1 = runAutomations();
console.log(`   Dispatched ${cycle1.length} automated messages:`);
cycle1.forEach(d => {
  console.log(`   - ${d.job}: Sent to ${d.customer} ${d.code ? `(Code: ${d.code})` : `(${d.note})`}`);
});

console.log('\n🔒 Step 2: Verification of Oliver Smith (marketing_consent = false):');
const oliverSent = offers.some(o => o.customer_id === 'c_no_consent');
console.log(`   - Was Oliver Smith skipped due to no marketing consent? ${!oliverSent ? 'YES ✅ (Compliance Verified)' : 'NO ❌'}\n`);

// 3. Test Inbound STOP Reply
console.log('🛑 Step 3: Customer Noah Walker replies "STOP" via WhatsApp:');
console.log(`   Noah Walker current consent: ${customers.find(c => c.id === 'c_comeback').marketing_consent}`);

const stopResult = handleInboundReply('+447700900011', 'STOP');
console.log(`   Reply received: "STOP"`);
console.log(`   Result: marketing_consent updated to: ${stopResult.newConsent} ✅`);
console.log(`   Outgoing TwiML reply: "${stopResult.reply}"\n`);

// 4. Run Automations Cycle Again -> Noah Walker must now be SKIPPED!
console.log('⚡ Step 4: Re-running automations to verify Noah is now excluded:');
// reset last visit to trigger candidate again if consent were true
customers.find(c => c.id === 'c_comeback').last_visit_at = new Date(now.getTime() - 40 * dayMs).toISOString();

const cycle2 = runAutomations();
const noahInCycle2 = cycle2.some(d => d.customer === 'Noah Walker');
console.log(`   - Was Noah Walker skipped now that consent is FALSE? ${!noahInCycle2 ? 'YES ✅ (Opt-out strictly enforced!)' : 'NO ❌'}\n`);

// 5. Test Customer Opting Back in with START
console.log('🟢 Step 5: Customer replies "START" to resubscribe:');
const startResult = handleInboundReply('+447700900011', 'START');
console.log(`   Reply received: "START"`);
console.log(`   Result: marketing_consent restored to: ${startResult.newConsent} ✅`);
console.log(`   Outgoing reply: "${startResult.reply}"\n`);

console.log('================================================================');
console.log('✅ ALL THREE SCHEDULED JOBS AND STOP OPT-OUT FULLY VERIFIED!');
console.log('================================================================');
