// GEOs and the exact partner-program URL supplied by the site owner.
// This selects an approved referral destination; it does not claim that
// the URL is a router or guarantees local availability/affiliate credit.
export const ONEWIN_PARTNER_URL = 'https://1win.com/?open=register&p=g39d';
export const ONEWIN_PARTNER_COUNTRIES = Object.freeze([
  'IN', 'UZ', 'UA', 'KG', 'TJ', 'AZ', 'AM', 'MD', 'BY', 'TR',
  'MX', 'CL', 'AR', 'VE', 'CO', 'EC', 'CR', 'BR', 'PE',
  'ID', 'BD', 'TH', 'KH', 'LK', 'PK', 'MY', 'PH', 'KR', 'JP',
  'CA', 'VN', 'QA', 'AE', 'BO', 'GT', 'MO',
  'NE', 'CI', 'CM', 'BF', 'KE', 'SN', 'UG', 'GH', 'BJ', 'TG',
  'EG', 'TZ', 'RW', 'CD', 'ZM', 'MA', 'DZ', 'NG',
  'HU', 'GR', 'IE', 'IT', 'SK', 'SI', 'PL', 'RO', 'BG', 'EE',
  'FI', 'HR', 'CZ', 'LV', 'LU',
]);
const countries = new Set(ONEWIN_PARTNER_COUNTRIES);

export function oneWinPartnerUrl(country) {
  const code = typeof country === 'string' ? country.trim().toUpperCase() : '';
  // RU is deliberately absent; the existing PARI policy remains authoritative.
  return countries.has(code) ? ONEWIN_PARTNER_URL : null;
}
