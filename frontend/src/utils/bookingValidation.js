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

const SORTED_RULES = [...COUNTRY_PHONE_RULES].sort((a, b) => b.code.length - a.code.length);

export function getCountryRule(code = '+91') {
  return COUNTRY_PHONE_RULES.find((r) => r.code === code) || COUNTRY_PHONE_RULES[0];
}

export function sanitizeLocalDigits(value = '', maxLen = 15) {
  return String(value).replace(/\D/g, '').slice(0, maxLen);
}

/**
 * Validates either (countryCode + localNumber) or a full international string (+91...).
 */
export function validateCountryPhone(input, countryCode = null) {
  if (countryCode) {
    const rule = getCountryRule(countryCode);
    const raw = String(input || '').trim();
    if (!raw) {
      return { valid: false, error: `Please enter a ${rule.min}-digit mobile number for ${rule.country} (${rule.code})` };
    }
    if (/[a-zA-Z]/.test(raw)) {
      return { valid: false, error: 'Phone number must contain digits only' };
    }
    let digits = raw.replace(/\D/g, '');
    // If someone pasted with country code already prefixed cleanly, strip once when length matches
    const codeDigits = rule.code.slice(1);
    if (digits.startsWith(codeDigits) && digits.length >= rule.min + codeDigits.length) {
      digits = digits.slice(codeDigits.length);
    }
    if (!digits || /^0+$/.test(digits)) {
      return { valid: false, error: `Enter a valid phone number for ${rule.country}` };
    }
    if (digits.length < rule.min || digits.length > rule.max) {
      const lenStr = rule.min === rule.max ? `${rule.min}` : `${rule.min}-${rule.max}`;
      return {
        valid: false,
        error: `${rule.country} (${rule.code}) requires ${lenStr} digits (entered ${digits.length})`
      };
    }
    return { valid: true, formatted: `${rule.code} ${digits}`, localDigits: digits, rule };
  }

  const trimmed = String(input || '').trim();
  if (!trimmed.startsWith('+')) {
    return { valid: false, error: 'Please include a country code (e.g. +91 9889527343)' };
  }
  if (/[a-zA-Z]/.test(trimmed)) {
    return { valid: false, error: 'Phone number must contain digits only' };
  }
  const normalized = '+' + trimmed.slice(1).replace(/\D/g, '');
  const matched = SORTED_RULES.find((r) => normalized.startsWith(r.code));
  if (matched) {
    const localDigits = normalized.slice(matched.code.length);
    if (!localDigits || /^0+$/.test(localDigits)) {
      return { valid: false, error: `Enter a valid phone number for ${matched.country} (${matched.code})` };
    }
    if (localDigits.length < matched.min || localDigits.length > matched.max) {
      const lenStr = matched.min === matched.max ? `${matched.min}` : `${matched.min}-${matched.max}`;
      return { valid: false, error: `${matched.country} (${matched.code}) requires ${lenStr} digits` };
    }
    return { valid: true, formatted: `${matched.code} ${localDigits}`, localDigits, rule: matched };
  }

  if (!/^[1-9]\d{7,14}$/.test(normalized.slice(1))) {
    return { valid: false, error: 'Enter a valid international number with country code (e.g. +91 9889527343)' };
  }
  return { valid: true, formatted: normalized };
}

export function validateName(name) {
  const trimmed = String(name || '').trim();
  if (trimmed.length < 2 || !/[a-zA-Z]/.test(trimmed)) {
    return 'Please enter a valid patient full name';
  }
  return '';
}

export function validateReason(reason) {
  const trimmed = String(reason || '').trim();
  if (!trimmed) return 'Reason for visit is required';
  if (trimmed.length < 3) return 'Please describe your reason for visit (at least 3 characters)';
  return '';
}

export function validateAge(age) {
  const s = String(age ?? '').trim();
  if (!s) return 'Patient age is required';
  const n = Number(s);
  if (!Number.isInteger(n) || n < 0 || n > 120) {
    return 'Age must be between 0 and 120';
  }
  return '';
}
