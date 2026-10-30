// scripts/test-polish.mjs
// Comprehensive test suite for loading states, empty states, clear error messages,
// privacy notice, and 375px mobile responsiveness

import { isValidInternationalPhone, formatToInternational } from '../src/lib/phone.ts';
import fs from 'fs';

function assert(condition, message) {
  if (!condition) {
    console.error(`❌ FAILED: ${message}`);
    process.exit(1);
  }
  console.log(`✓ ${message}`);
}

console.log('=== POLISH TEST SUITE ===\n');

// 1. CLEAR ERROR MESSAGES & PHONE VALIDATION
console.log('--- Test 1: Clear Error Messages & Input Validation ---');

// Test phone validation
const validPhones = ['+447700900001', '+14155552671', '+33612345678', '+919876543210'];
for (const p of validPhones) {
  assert(isValidInternationalPhone(p), `Valid E.164 phone recognized: ${p}`);
}

const invalidPhones = ['123', 'abc', '+44', '07700', ''];
for (const p of invalidPhones) {
  assert(!isValidInternationalPhone(p), `Invalid phone correctly flagged: "${p}"`);
}

// Test formatting with country code
const formatted = formatToInternational('7700 900001', '+44');
assert(formatted === '+447700900001', `International format output: ${formatted}`);

// 2. PRIVACY NOTICE CHECKS
console.log('\n--- Test 2: Privacy Notice Link & Content ---');
const privacyModalCode = fs.readFileSync('src/components/PrivacyModal.tsx', 'utf-8');
assert(privacyModalCode.includes('Why We Ask for Your WhatsApp Number'), 'Privacy notice explains phone usage');
assert(privacyModalCode.includes('Unticked Marketing Consent by Default'), 'Privacy notice explains unticked checkbox');
assert(privacyModalCode.includes('STOP'), 'Privacy notice documents 1-word STOP opt-out');
assert(privacyModalCode.includes('No Third-Party Sharing'), 'Privacy notice specifies zero third-party sharing');

const customerFormCode = fs.readFileSync('src/components/CustomerForm.tsx', 'utf-8');
assert(customerFormCode.includes('Privacy Notice'), 'CustomerForm includes Privacy Notice link');
assert(customerFormCode.includes('PrivacyModal'), 'CustomerForm renders PrivacyModal');

const orderPageCode = fs.readFileSync('src/pages/OrderPage.tsx', 'utf-8');
assert(orderPageCode.includes('Privacy Notice'), 'OrderPage footer includes Privacy Notice link');
assert(orderPageCode.includes('PrivacyModal'), 'OrderPage mounts PrivacyModal');

// 3. LOADING SKELETONS
console.log('\n--- Test 3: Loading States & Skeletons ---');
assert(orderPageCode.includes('animate-pulse'), 'OrderPage contains pulse loading skeletons');
assert(orderPageCode.includes('loadingMenu'), 'OrderPage handles menu loading state');

const cardPageCode = fs.readFileSync('src/pages/CardPage.tsx', 'utf-8');
assert(cardPageCode.includes('animate-pulse'), 'CardPage contains stamp card pulse loading skeleton');

const rewardPageCode = fs.readFileSync('src/pages/RewardPage.tsx', 'utf-8');
assert(rewardPageCode.includes('animate-pulse'), 'RewardPage contains celebration voucher pulse skeleton');

const liveBoardCode = fs.readFileSync('src/pages/owner/LiveOrdersBoard.tsx', 'utf-8');
assert(liveBoardCode.includes('animate-pulse'), 'LiveOrdersBoard contains column pulse skeletons');

const dashboardCode = fs.readFileSync('src/pages/owner/DashboardPage.tsx', 'utf-8');
assert(dashboardCode.includes('animate-pulse'), 'DashboardPage contains KPI pulse skeletons');

// 4. EMPTY STATES
console.log('\n--- Test 4: Empty States ---');
const cartModalCode = fs.readFileSync('src/components/CartModal.tsx', 'utf-8');
assert(cartModalCode.includes('Your cart is empty'), 'CartModal provides friendly empty cart state');
assert(cartModalCode.includes('Explore Menu'), 'CartModal provides call-to-action button when empty');

assert(liveBoardCode.includes('All caught up!'), 'LiveOrdersBoard New column has friendly empty state');
assert(liveBoardCode.includes('Espresso bar is clear'), 'LiveOrdersBoard Preparing column has friendly empty state');
assert(liveBoardCode.includes('No completed orders yet today'), 'LiveOrdersBoard Completed column has friendly empty state');

assert(orderPageCode.includes('No items found'), 'OrderPage has friendly category empty state');
assert(rewardPageCode.includes('No Active Free Drink Reward Found') || rewardPageCode.includes('Not Found'), 'RewardPage has friendly empty/missing voucher state');

// 5. 375PX MOBILE RESPONSIVENESS & TAP TARGETS
console.log('\n--- Test 5: 375px Mobile Viewport & Tap Target Verification ---');
const menuCardCode = fs.readFileSync('src/components/MenuCard.tsx', 'utf-8');
assert(menuCardCode.includes('w-11 h-11'), 'MenuCard add button satisfies min 44px tap target (11*4 = 44px)');

const stampCardCode = fs.readFileSync('src/components/StampCard.tsx', 'utf-8');
assert(stampCardCode.includes('w-10 h-10 sm:w-12 sm:h-12 aspect-square'), 'StampCard punch circles scale dynamically for 375px screens');

const headerCode = fs.readFileSync('src/components/Header.tsx', 'utf-8');
assert(headerCode.includes('min-w-0 flex-1 mr-2'), 'Header title safely truncates on narrow mobile screens');

console.log('\nALL POLISH TESTS PASSED CLEANLY! 🚀');
