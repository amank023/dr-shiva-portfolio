const COUNTRY_PHONE_RULES = [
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

// Match longest dial codes first (e.g. +971 before +9)
const SORTED_RULES = [...COUNTRY_PHONE_RULES].sort((a, b) => b.code.length - a.code.length);

function validatePhoneWithCountryCode(rawPhone) {
  const trimmed = String(rawPhone || '').trim();
  if (!trimmed) {
    return { valid: false, error: 'Phone number with country code is required (e.g. +91 9889527343)' };
  }
  if (!trimmed.startsWith('+')) {
    return { valid: false, error: 'Phone number must start with a country code (e.g. +91, +1, +44)' };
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
      const lenMsg = matched.min === matched.max ? `${matched.min}` : `${matched.min}-${matched.max}`;
      return {
        valid: false,
        error: `${matched.country} (${matched.code}) phone number must be ${lenMsg} digits`
      };
    }
    return {
      valid: true,
      formatted: `${matched.code} ${localDigits}`,
      countryCode: matched.code,
      localDigits
    };
  }

  // Fallback E.164 check for unlisted country calling codes
  const totalDigits = normalized.slice(1);
  if (!/^[1-9]\d{7,14}$/.test(totalDigits)) {
    return { valid: false, error: 'Enter a valid international phone number with country code (+...)' };
  }
  return { valid: true, formatted: normalized };
}

function validateBookingPayload(body = {}) {
  const name = String(body.name || body.patientName || '').trim();
  const reason = String(body.reason || '').trim();
  const date = String(body.date || '').trim();
  const timeSlot = String(body.time_slot || body.time || '').trim();
  const ageStr = body.age !== undefined && body.age !== null ? String(body.age).trim() : '';

  if (name.length < 2 || !/[a-zA-Z]/.test(name)) {
    return { valid: false, error: 'Please enter a valid patient full name' };
  }

  const phoneCheck = validatePhoneWithCountryCode(body.phone);
  if (!phoneCheck.valid) {
    return { valid: false, error: phoneCheck.error };
  }

  if (ageStr === '') {
    return { valid: false, error: 'Patient age is required' };
  }
  const ageNum = Number(ageStr);
  if (!Number.isInteger(ageNum) || ageNum < 0 || ageNum > 120) {
    return { valid: false, error: 'Please enter a valid age between 0 and 120' };
  }

  if (reason.length < 3) {
    return { valid: false, error: 'Reason for visit is required (at least 3 characters)' };
  }

  if (!date || !timeSlot) {
    return { valid: false, error: 'Appointment date and time slot are required' };
  }

  return {
    valid: true,
    normalized: {
      name,
      phone: phoneCheck.formatted,
      age: String(ageNum),
      reason,
      date,
      time_slot: timeSlot
    }
  };
}

module.exports = {
  COUNTRY_PHONE_RULES,
  validatePhoneWithCountryCode,
  validateBookingPayload
};
