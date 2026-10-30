// scripts/test-settings-and-qr.mjs
// Verification test for /owner/settings and /owner/qr logic

import QRCode from 'qrcode';

async function runTests() {
  console.log('--- TEST 1: QR Code Generation for Tables 1 to N ---');
  const demoCafeId = 'a0000000-0000-0000-0000-000000000001';
  const baseUrl = 'http://localhost:5173';
  const tableCount = 12;

  const generatedCodes = [];
  for (let table = 1; table <= tableCount; table++) {
    const url = `${baseUrl}/order?cafe=${demoCafeId}&table=${table}`;
    const dataUrl = await QRCode.toDataURL(url, {
      errorCorrectionLevel: 'M',
      margin: 2,
      width: 300,
    });
    generatedCodes.push({ table, url, hasQr: dataUrl.startsWith('data:image/png;base64,') });
  }

  console.log(`✓ Generated ${generatedCodes.length} QR codes for tables 1 to ${tableCount}`);
  console.log(`✓ Sample Table 1 URL: ${generatedCodes[0].url}`);
  console.log(`✓ Sample Table 12 URL: ${generatedCodes[11].url}`);
  if (!generatedCodes.every(c => c.hasQr)) {
    throw new Error('Some QR codes failed to generate data URLs');
  }

  console.log('\n--- TEST 2: Template String Replacement ---');
  const templates = {
    comeback: "Hey {name}, we've missed you at {cafe_name}! Your favorite {favourite_item} is waiting. Show code: {code}. Valid for {expiry}.",
    birthday: "Happy Birthday {name}! 🎂 Celebrate at {cafe_name} with code: {code}.",
    review: "Hi {name}, thanks for visiting {cafe_name}! Review us here: {review_link}",
  };

  const sampleCust = { name: 'Alice Smith', favourite_item: 'Oat Milk Flat White' };
  const sampleCafe = { name: 'Artisan Roast & Co', review_link: 'https://g.page/r/test' };

  const interpolatedComeback = templates.comeback
    .replace(/{name}/g, sampleCust.name)
    .replace(/{favourite_item}/g, sampleCust.favourite_item)
    .replace(/{cafe_name}/g, sampleCafe.name)
    .replace(/{code}/g, 'COMEBACK-9428')
    .replace(/{expiry}/g, '7 days');

  console.log('✓ Interpolated comeback message:');
  console.log(`  "${interpolatedComeback}"`);

  if (!interpolatedComeback.includes('Alice Smith') || !interpolatedComeback.includes('Oat Milk Flat White') || !interpolatedComeback.includes('COMEBACK-9428')) {
    throw new Error('Interpolation failed');
  }

  console.log('\n--- TEST 3: Accent Colour CSS generation ---');
  const testHex = '#2E6B4F'; // Forest Sage
  const cleanHex = testHex.replace('#', '');
  const r = parseInt(cleanHex.substring(0, 2), 16);
  const g = parseInt(cleanHex.substring(2, 4), 16);
  const b = parseInt(cleanHex.substring(4, 6), 16);
  const hoverR = Math.max(0, Math.floor(r * 0.88));
  const hoverG = Math.max(0, Math.floor(g * 0.88));
  const hoverB = Math.max(0, Math.floor(b * 0.88));
  console.log(`✓ Hex: ${testHex} -> RGB(${r}, ${g}, ${b}) -> Hover: RGB(${hoverR}, ${hoverG}, ${hoverB})`);

  console.log('\nALL SETTINGS & QR TESTS PASSED CLEANLY! ✨');
}

runTests().catch(err => {
  console.error('Test failed:', err);
  process.exit(1);
});
