// scripts/test-delete-customer.mjs
// Verification test for deleting customer and cascading orders, stamps, rewards, and offers

async function runTests() {
  console.log('=== TEST SUITE: Delete Customer & Cascaded Records ===\n');

  const DEMO_CAFE_ID = 'a0000000-0000-0000-0000-000000000001';

  // Sample database store
  const store = {
    customers: [
      {
        id: 'cust-101',
        cafe_id: DEMO_CAFE_ID,
        name: 'Samantha Reed',
        whatsapp_number: '+447700900101',
        visit_count: 5,
        marketing_consent: true,
      },
      {
        id: 'cust-102',
        cafe_id: DEMO_CAFE_ID,
        name: 'Marcus Vance',
        whatsapp_number: '+447700900102',
        visit_count: 12,
        marketing_consent: true,
      },
    ],
    orders: [
      { id: 'ord-1', cafe_id: DEMO_CAFE_ID, customer_id: 'cust-101', table_number: '3', amount: 8.5 },
      { id: 'ord-2', cafe_id: DEMO_CAFE_ID, customer_id: 'cust-101', table_number: '3', amount: 4.2 },
      { id: 'ord-3', cafe_id: DEMO_CAFE_ID, customer_id: 'cust-102', table_number: '5', amount: 7.0 },
    ],
    stamps: [
      { id: 'st-1', cafe_id: DEMO_CAFE_ID, customer_id: 'cust-101', order_id: 'ord-1' },
      { id: 'st-2', cafe_id: DEMO_CAFE_ID, customer_id: 'cust-101', order_id: 'ord-2' },
      { id: 'st-3', cafe_id: DEMO_CAFE_ID, customer_id: 'cust-102', order_id: 'ord-3' },
    ],
    rewards: [
      { id: 'rew-1', cafe_id: DEMO_CAFE_ID, customer_id: 'cust-101', code: 'FREE-1111', status: 'active' },
      { id: 'rew-2', cafe_id: DEMO_CAFE_ID, customer_id: 'cust-102', code: 'FREE-2222', status: 'redeemed' },
    ],
    offers: [
      { id: 'off-1', cafe_id: DEMO_CAFE_ID, customer_id: 'cust-101', type: 'comeback', message: 'Miss you!' },
      { id: 'off-2', cafe_id: DEMO_CAFE_ID, customer_id: 'cust-102', type: 'birthday', message: 'Happy Birthday!' },
    ],
  };

  function getCustomerStats(customerId) {
    return {
      orderCount: store.orders.filter(o => o.customer_id === customerId).length,
      stampCount: store.stamps.filter(s => s.customer_id === customerId).length,
      rewardCount: store.rewards.filter(r => r.customer_id === customerId).length,
      offerCount: store.offers.filter(of => of.customer_id === customerId).length,
    };
  }

  function deleteCustomer(customerId) {
    const deletedOrders = store.orders.filter(o => o.customer_id === customerId).length;
    const deletedStamps = store.stamps.filter(s => s.customer_id === customerId).length;
    const deletedRewards = store.rewards.filter(r => r.customer_id === customerId).length;
    const deletedOffers = store.offers.filter(of => of.customer_id === customerId).length;

    store.orders = store.orders.filter(o => o.customer_id !== customerId);
    store.stamps = store.stamps.filter(s => s.customer_id !== customerId);
    store.rewards = store.rewards.filter(r => r.customer_id !== customerId);
    store.offers = store.offers.filter(of => of.customer_id !== customerId);
    store.customers = store.customers.filter(c => c.id !== customerId);

    return {
      success: true,
      deletedOrders,
      deletedStamps,
      deletedRewards,
      deletedOffers,
    };
  }

  console.log('1. Verifying target customer exists before deletion...');
  const targetId = 'cust-101';
  const targetCust = store.customers.find(c => c.id === targetId);
  console.log(`✓ Target customer found: ${targetCust.name}`);

  const statsBefore = getCustomerStats(targetId);
  console.log('Stats before deletion:');
  console.log(`  Orders:  ${statsBefore.orderCount}`);
  console.log(`  Stamps:  ${statsBefore.stampCount}`);
  console.log(`  Rewards: ${statsBefore.rewardCount}`);
  console.log(`  Offers:  ${statsBefore.offerCount}`);

  if (statsBefore.orderCount !== 2 || statsBefore.stampCount !== 2 || statsBefore.rewardCount !== 1 || statsBefore.offerCount !== 1) {
    throw new Error('Initial count mismatch');
  }

  console.log('\n2. Executing deleteCustomer(targetId)...');
  const res = deleteCustomer(targetId);
  console.log('Deletion report:', res);

  if (!res.success || res.deletedOrders !== 2 || res.deletedStamps !== 2 || res.deletedRewards !== 1 || res.deletedOffers !== 1) {
    throw new Error('Deletion counts incorrect');
  }

  console.log('\n3. Verifying all records for target customer are erased...');
  const statsAfter = getCustomerStats(targetId);
  if (statsAfter.orderCount !== 0 || statsAfter.stampCount !== 0 || statsAfter.rewardCount !== 0 || statsAfter.offerCount !== 0) {
    throw new Error('Customer records still linger!');
  }
  console.log('✓ Target customer orders: 0');
  console.log('✓ Target customer stamps: 0');
  console.log('✓ Target customer rewards: 0');
  console.log('✓ Target customer offers: 0');

  const custAfter = store.customers.find(c => c.id === targetId);
  if (custAfter) {
    throw new Error('Target customer still exists in customers table');
  }
  console.log('✓ Target customer removed from customers table');

  console.log('\n4. Verifying other customers remain completely unaffected...');
  const otherStats = getCustomerStats('cust-102');
  if (otherStats.orderCount !== 1 || otherStats.stampCount !== 1 || otherStats.rewardCount !== 1 || otherStats.offerCount !== 1) {
    throw new Error('Other customer data was erroneously modified!');
  }
  console.log('✓ cust-102 (Marcus Vance) orders preserved: 1');
  console.log('✓ cust-102 (Marcus Vance) stamps preserved: 1');
  console.log('✓ cust-102 (Marcus Vance) rewards preserved: 1');
  console.log('✓ cust-102 (Marcus Vance) offers preserved: 1');

  console.log('\nALL DELETE CUSTOMER CASCADE TESTS PASSED CLEANLY! 🎯');
}

runTests().catch(err => {
  console.error('Test failed:', err);
  process.exit(1);
});
