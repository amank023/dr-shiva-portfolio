export const COUNTRY_PHONE_RULES = [
  { code: '+91',  country: 'India',          iso: 'IN', min: 10, max: 10, example: '9889527343' },
  { code: '+1',   country: 'USA / Canada',   iso: 'US', min: 10, max: 10, example: '2025550123' },
  { code: '+44',  country: 'United Kingdom', iso: 'UK', min: 10, max: 10, example: '7911123456' },
  { code: '+971', country: 'UAE',            iso: 'AE', min: 9,  max: 9,  example: '501234567' },
  { code: '+966', country: 'Saudi Arabia',   iso: 'SA', min: 9,  max: 9,  example: '501234567' },
  { code: '+974', country: 'Qatar',          iso: 'QA', min: 8,  max: 8,  example: '33123456' },
  { code: '+965', country: 'Kuwait',         iso: 'KW', min: 8,  max: 8,  example: '50012345' },
  { code: '+968', country: 'Oman',           iso: 'OM', min: 8,  max: 8,  example: '91234567' },
  { code: '+973', country: 'Bahrain',        iso: 'BH', min: 8,  max: 8,  example: '36001234' },
  { code: '+977', country: 'Nepal',          iso: 'NP', min: 10, max: 10, example: '9801234567' },
  { code: '+880', country: 'Bangladesh',     iso: 'BD', min: 10, max: 10, example: '1712345678' },
  { code: '+92',  country: 'Pakistan',       iso: 'PK', min: 10, max: 10, example: '3001234567' },
  { code: '+94',  country: 'Sri Lanka',      iso: 'LK', min: 9,  max: 9,  example: '712345678' },
  { code: '+65',  country: 'Singapore',      iso: 'SG', min: 8,  max: 8,  example: '81234567' },
  { code: '+60',  country: 'Malaysia',       iso: 'MY', min: 9,  max: 10, example: '123456789' },
  { code: '+61',  country: 'Australia',      iso: 'AU', min: 9,  max: 9,  example: '412345678' },
  { code: '+49',  country: 'Germany',        iso: 'DE', min: 10, max: 11, example: '15123456789' },
  { code: '+33',  country: 'France',         iso: 'FR', min: 9,  max: 9,  example: '612345678' },
  { code: '+81',  country: 'Japan',          iso: 'JP', min: 10, max: 10, example: '9012345678' },
  { code: '+86',  country: 'China',          iso: 'CN', min: 11, max: 11, example: '13800138000' }
];

export function getCountryRule(code = '+91') {
  return COUNTRY_PHONE_RULES.find((r) => r.code === code) || COUNTRY_PHONE_RULES[0];
}

export function sanitizeLocalDigits(value = '', maxLen = 15) {
  return String(value).replace(/\D/g, '').slice(0, maxLen);
}

export function validateCountryPhone(input, countryCode = '+91') {
  const rule = getCountryRule(countryCode);
  const raw = String(input || '').trim();
  if (!raw) {
    return { valid: false, error: `Please enter a ${rule.min}-digit mobile number for ${rule.country} (${rule.code}).` };
  }
  if (/[a-zA-Z]/.test(raw)) {
    return { valid: false, error: 'Phone number must contain digits only.' };
  }
  let digits = raw.replace(/\D/g, '');
  const codeDigits = rule.code.slice(1);
  if (digits.startsWith(codeDigits) && digits.length >= rule.min + codeDigits.length) {
    digits = digits.slice(codeDigits.length);
  }
  if (!digits || /^0+$/.test(digits)) {
    return { valid: false, error: `Enter a valid phone number for ${rule.country}.` };
  }
  if (digits.length < rule.min || digits.length > rule.max) {
    const lenStr = rule.min === rule.max ? `${rule.min}` : `${rule.min}-${rule.max}`;
    return {
      valid: false,
      error: `${rule.country} (${rule.code}) phone number must be ${lenStr} digits (entered ${digits.length}).`
    };
  }
  return { valid: true, formatted: `${rule.code} ${digits}`, localDigits: digits, rule };
}

export function validateBookingForm({ name, countryCode, phone, age, reason, email, date, time }) {
  const cleanName = String(name || '').trim();
  if (cleanName.length < 2 || !/[a-zA-Z]/.test(cleanName)) {
    return { valid: false, error: 'Please enter a valid patient full name.' };
  }
  const phoneCheck = validateCountryPhone(phone, countryCode);
  if (!phoneCheck.valid) {
    return { valid: false, error: phoneCheck.error };
  }
  const ageStr = String(age ?? '').trim();
  if (!ageStr) {
    return { valid: false, error: 'Patient age is required.' };
  }
  const ageNum = Number(ageStr);
  if (!Number.isInteger(ageNum) || ageNum < 0 || ageNum > 120) {
    return { valid: false, error: 'Please enter a valid age between 0 and 120.' };
  }
  const cleanReason = String(reason || '').trim();
  if (cleanReason.length < 3) {
    return { valid: false, error: 'Visit reason is mandatory (at least 3 characters).' };
  }
  if (email && String(email).trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email).trim())) {
    return { valid: false, error: 'Please enter a valid email address.' };
  }
  if (!String(date || '').trim() || !/^\d{4}-\d{2}-\d{2}$/.test(String(date).trim())) {
    return { valid: false, error: 'Please enter a valid appointment date (YYYY-MM-DD).' };
  }
  if (!String(time || '').trim()) {
    return { valid: false, error: 'Please enter a time slot.' };
  }
  return {
    valid: true,
    formattedPhone: phoneCheck.formatted,
    cleanName,
    cleanAge: String(ageNum),
    cleanReason
  };
}
