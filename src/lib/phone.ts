export interface CountryCode {
  code: string;
  name: string;
  flag: string;
}

export const POPULAR_COUNTRIES: CountryCode[] = [
  { code: '+91', name: 'India', flag: '🇮🇳' },
  { code: '+1', name: 'United States & Canada', flag: '🇺🇸' },
  { code: '+44', name: 'United Kingdom', flag: '🇬🇧' },
  { code: '+971', name: 'United Arab Emirates', flag: '🇦🇪' },
  { code: '+65', name: 'Singapore', flag: '🇸🇬' },
  { code: '+61', name: 'Australia', flag: '🇦🇺' },
  { code: '+353', name: 'Ireland', flag: '🇮🇪' },
  { code: '+49', name: 'Germany', flag: '🇩🇪' },
];

/**
 * Normalizes phone numbers to standard international format (+91...)
 */
export function formatToInternational(phone: string, defaultCountryCode = '+91'): string {
  if (!phone) return '';
  
  // Clean all whitespace, dashes, parens
  let cleaned = phone.replace(/[\s\-\(\)]/g, '').trim();

  // If already starts with '+', return with '+'
  if (cleaned.startsWith('+')) {
    return cleaned;
  }

  // If starts with '00', replace with '+'
  if (cleaned.startsWith('00')) {
    return '+' + cleaned.substring(2);
  }

  // If starts with single '0', strip it and prefix country code
  if (cleaned.startsWith('0')) {
    return defaultCountryCode + cleaned.substring(1);
  }

  // If no prefix, add default country code
  return defaultCountryCode + cleaned;
}

/**
 * Friendly display format for phone numbers
 */
export function formatPhoneDisplay(phone: string): string {
  if (!phone) return '';
  if (phone.startsWith('+91') && phone.length === 13) {
    // Indian format: +91 98765 43210
    return `${phone.slice(0, 3)} ${phone.slice(3, 8)} ${phone.slice(8)}`;
  }
  if (phone.startsWith('+44') && phone.length === 13) {
    // UK format: +44 7700 900001
    return `${phone.slice(0, 3)} ${phone.slice(3, 7)} ${phone.slice(7)}`;
  }
  if (phone.startsWith('+1') && phone.length === 12) {
    // US format: +1 (555) 123-4567
    return `${phone.slice(0, 2)} (${phone.slice(2, 5)}) ${phone.slice(5, 8)}-${phone.slice(8)}`;
  }
  return phone;
}

/**
 * Validates whether string is a plausible international phone number
 */
export function isValidInternationalPhone(phone: string): boolean {
  if (!phone) return false;
  const cleaned = phone.replace(/[\s\-\(\)]/g, '');
  return /^\+[1-9]\d{7,14}$/.test(cleaned);
}
