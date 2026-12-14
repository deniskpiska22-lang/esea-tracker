// Allow only owner-supplied destinations for this product that are not listed
// in the operator's public restricted-market rules (https://1win.com/rules/996).
// Crypto-only markets are omitted until a separate destination is confirmed.
// This list does not certify local approval, availability, or affiliate credit.
export const ONEWIN_PARTNER_URL = 'https://1win.com/?open=register&p=g39d';
export const ONEWIN_PARTNER_COUNTRIES = Object.freeze([
  'IN', 'UZ', 'KG', 'TJ', 'AZ', 'AM', 'MD', 'BY',
  'CL', 'AR', 'VE', 'CO', 'EC', 'CR', 'BR', 'PE',
  'BD', 'LK', 'PK', 'CA', 'VN', 'BO', 'GT',
  'NE', 'CI', 'CM', 'BF', 'KE', 'SN', 'UG', 'GH', 'BJ', 'TG',
  'EG', 'TZ', 'RW', 'CD', 'ZM', 'MA', 'DZ', 'NG',
]);
const countries = new Set(ONEWIN_PARTNER_COUNTRIES);

export function oneWinPartnerUrl(country) {
  const code = typeof country === 'string' ? country.trim().toUpperCase() : '';
  return countries.has(code) ? ONEWIN_PARTNER_URL : null;
}
