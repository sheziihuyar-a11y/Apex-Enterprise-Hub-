export interface CountryDialCodeOption {
  iso: string;
  name: string;
  dialCode: string;
  placeholder?: string;
}

/**
 * Comprehensive global list of countries and territories with ITU-T E.164 dialing codes.
 * Sorted alphabetically by country name so every global country is selectable in one clean control.
 */
export const COUNTRY_DIAL_CODE_OPTIONS: readonly CountryDialCodeOption[] = [
  { iso: 'AF', name: 'Afghanistan', dialCode: '+93' },
  { iso: 'AL', name: 'Albania', dialCode: '+355' },
  { iso: 'DZ', name: 'Algeria', dialCode: '+213' },
  { iso: 'AD', name: 'Andorra', dialCode: '+376' },
  { iso: 'AO', name: 'Angola', dialCode: '+244' },
  { iso: 'AG', name: 'Antigua and Barbuda', dialCode: '+1-268' },
  { iso: 'AR', name: 'Argentina', dialCode: '+54' },
  { iso: 'AM', name: 'Armenia', dialCode: '+374' },
  { iso: 'AU', name: 'Australia', dialCode: '+61' },
  { iso: 'AT', name: 'Austria', dialCode: '+43' },
  { iso: 'AZ', name: 'Azerbaijan', dialCode: '+994' },
  { iso: 'BS', name: 'Bahamas', dialCode: '+1-242' },
  { iso: 'BH', name: 'Bahrain', dialCode: '+973', placeholder: '3XXX XXXX' },
  { iso: 'BD', name: 'Bangladesh', dialCode: '+880', placeholder: '1XXX XXXXXX' },
  { iso: 'BB', name: 'Barbados', dialCode: '+1-246' },
  { iso: 'BY', name: 'Belarus', dialCode: '+375' },
  { iso: 'BE', name: 'Belgium', dialCode: '+32' },
  { iso: 'BZ', name: 'Belize', dialCode: '+501' },
  { iso: 'BJ', name: 'Benin', dialCode: '+229' },
  { iso: 'BT', name: 'Bhutan', dialCode: '+975' },
  { iso: 'BO', name: 'Bolivia', dialCode: '+591' },
  { iso: 'BA', name: 'Bosnia and Herzegovina', dialCode: '+387' },
  { iso: 'BW', name: 'Botswana', dialCode: '+267' },
  { iso: 'BR', name: 'Brazil', dialCode: '+55' },
  { iso: 'BN', name: 'Brunei', dialCode: '+673' },
  { iso: 'BG', name: 'Bulgaria', dialCode: '+359' },
  { iso: 'BF', name: 'Burkina Faso', dialCode: '+226' },
  { iso: 'BI', name: 'Burundi', dialCode: '+257' },
  { iso: 'CV', name: 'Cabo Verde', dialCode: '+238' },
  { iso: 'KH', name: 'Cambodia', dialCode: '+855' },
  { iso: 'CM', name: 'Cameroon', dialCode: '+237' },
  { iso: 'CA', name: 'Canada', dialCode: '+1' },
  { iso: 'CF', name: 'Central African Republic', dialCode: '+236' },
  { iso: 'TD', name: 'Chad', dialCode: '+235' },
  { iso: 'CL', name: 'Chile', dialCode: '+56' },
  { iso: 'CN', name: 'China', dialCode: '+86' },
  { iso: 'CO', name: 'Colombia', dialCode: '+57' },
  { iso: 'KM', name: 'Comoros', dialCode: '+269' },
  { iso: 'CG', name: 'Congo', dialCode: '+242' },
  { iso: 'CD', name: 'Congo (DRC)', dialCode: '+243' },
  { iso: 'CR', name: 'Costa Rica', dialCode: '+506' },
  { iso: 'CI', name: "Cote d'Ivoire", dialCode: '+225' },
  { iso: 'HR', name: 'Croatia', dialCode: '+385' },
  { iso: 'CU', name: 'Cuba', dialCode: '+53' },
  { iso: 'CY', name: 'Cyprus', dialCode: '+357' },
  { iso: 'CZ', name: 'Czech Republic', dialCode: '+420' },
  { iso: 'DK', name: 'Denmark', dialCode: '+45' },
  { iso: 'DJ', name: 'Djibouti', dialCode: '+253' },
  { iso: 'DM', name: 'Dominica', dialCode: '+1-767' },
  { iso: 'DO', name: 'Dominican Republic', dialCode: '+1-809' },
  { iso: 'EC', name: 'Ecuador', dialCode: '+593' },
  { iso: 'EG', name: 'Egypt', dialCode: '+20', placeholder: '10 XXXX XXXX' },
  { iso: 'SV', name: 'El Salvador', dialCode: '+503' },
  { iso: 'GQ', name: 'Equatorial Guinea', dialCode: '+240' },
  { iso: 'ER', name: 'Eritrea', dialCode: '+291' },
  { iso: 'EE', name: 'Estonia', dialCode: '+372' },
  { iso: 'SZ', name: 'Eswatini', dialCode: '+268' },
  { iso: 'ET', name: 'Ethiopia', dialCode: '+251' },
  { iso: 'FJ', name: 'Fiji', dialCode: '+679' },
  { iso: 'FI', name: 'Finland', dialCode: '+358' },
  { iso: 'FR', name: 'France', dialCode: '+33' },
  { iso: 'GA', name: 'Gabon', dialCode: '+241' },
  { iso: 'GM', name: 'Gambia', dialCode: '+220' },
  { iso: 'GE', name: 'Georgia', dialCode: '+995' },
  { iso: 'DE', name: 'Germany', dialCode: '+49' },
  { iso: 'GH', name: 'Ghana', dialCode: '+233', placeholder: '24 XXX XXXX' },
  { iso: 'GR', name: 'Greece', dialCode: '+30' },
  { iso: 'GD', name: 'Grenada', dialCode: '+1-473' },
  { iso: 'GT', name: 'Guatemala', dialCode: '+502' },
  { iso: 'GN', name: 'Guinea', dialCode: '+224' },
  { iso: 'GW', name: 'Guinea-Bissau', dialCode: '+245' },
  { iso: 'GY', name: 'Guyana', dialCode: '+592' },
  { iso: 'HT', name: 'Haiti', dialCode: '+509' },
  { iso: 'HN', name: 'Honduras', dialCode: '+504' },
  { iso: 'HK', name: 'Hong Kong', dialCode: '+852' },
  { iso: 'HU', name: 'Hungary', dialCode: '+36' },
  { iso: 'IS', name: 'Iceland', dialCode: '+354' },
  { iso: 'IN', name: 'India', dialCode: '+91', placeholder: '98XXX XXXXX' },
  { iso: 'ID', name: 'Indonesia', dialCode: '+62' },
  { iso: 'IR', name: 'Iran', dialCode: '+98' },
  { iso: 'IQ', name: 'Iraq', dialCode: '+964' },
  { iso: 'IE', name: 'Ireland', dialCode: '+353' },
  { iso: 'IL', name: 'Israel', dialCode: '+972' },
  { iso: 'IT', name: 'Italy', dialCode: '+39' },
  { iso: 'JM', name: 'Jamaica', dialCode: '+1-876' },
  { iso: 'JP', name: 'Japan', dialCode: '+81' },
  { iso: 'JO', name: 'Jordan', dialCode: '+962', placeholder: '79 XXX XXXX' },
  { iso: 'KZ', name: 'Kazakhstan', dialCode: '+7' },
  { iso: 'KE', name: 'Kenya', dialCode: '+254', placeholder: '712 XXX XXX' },
  { iso: 'KI', name: 'Kiribati', dialCode: '+686' },
  { iso: 'KW', name: 'Kuwait', dialCode: '+965', placeholder: '5XXX XXXX' },
  { iso: 'KG', name: 'Kyrgyzstan', dialCode: '+996' },
  { iso: 'LA', name: 'Laos', dialCode: '+856' },
  { iso: 'LV', name: 'Latvia', dialCode: '+371' },
  { iso: 'LB', name: 'Lebanon', dialCode: '+961', placeholder: '70 XXX XXX' },
  { iso: 'LS', name: 'Lesotho', dialCode: '+266' },
  { iso: 'LR', name: 'Liberia', dialCode: '+231' },
  { iso: 'LY', name: 'Libya', dialCode: '+218' },
  { iso: 'LI', name: 'Liechtenstein', dialCode: '+423' },
  { iso: 'LT', name: 'Lithuania', dialCode: '+370' },
  { iso: 'LU', name: 'Luxembourg', dialCode: '+352' },
  { iso: 'MO', name: 'Macau', dialCode: '+853' },
  { iso: 'MG', name: 'Madagascar', dialCode: '+261' },
  { iso: 'MW', name: 'Malawi', dialCode: '+265' },
  { iso: 'MY', name: 'Malaysia', dialCode: '+60', placeholder: '12 345 6789' },
  { iso: 'MV', name: 'Maldives', dialCode: '+960' },
  { iso: 'ML', name: 'Mali', dialCode: '+223' },
  { iso: 'MT', name: 'Malta', dialCode: '+356' },
  { iso: 'MH', name: 'Marshall Islands', dialCode: '+692' },
  { iso: 'MR', name: 'Mauritania', dialCode: '+222' },
  { iso: 'MU', name: 'Mauritius', dialCode: '+230' },
  { iso: 'MX', name: 'Mexico', dialCode: '+52' },
  { iso: 'FM', name: 'Micronesia', dialCode: '+691' },
  { iso: 'MD', name: 'Moldova', dialCode: '+373' },
  { iso: 'MC', name: 'Monaco', dialCode: '+377' },
  { iso: 'MN', name: 'Mongolia', dialCode: '+976' },
  { iso: 'ME', name: 'Montenegro', dialCode: '+382' },
  { iso: 'MA', name: 'Morocco', dialCode: '+212', placeholder: '6XX XXX XXX' },
  { iso: 'MZ', name: 'Mozambique', dialCode: '+258' },
  { iso: 'MM', name: 'Myanmar', dialCode: '+95' },
  { iso: 'NA', name: 'Namibia', dialCode: '+264' },
  { iso: 'NR', name: 'Nauru', dialCode: '+674' },
  { iso: 'NP', name: 'Nepal', dialCode: '+977', placeholder: '98X XXX XXXX' },
  { iso: 'NL', name: 'Netherlands', dialCode: '+31' },
  { iso: 'NZ', name: 'New Zealand', dialCode: '+64' },
  { iso: 'NI', name: 'Nicaragua', dialCode: '+505' },
  { iso: 'NE', name: 'Niger', dialCode: '+227' },
  { iso: 'NG', name: 'Nigeria', dialCode: '+234', placeholder: '803 XXX XXXX' },
  { iso: 'KP', name: 'North Korea', dialCode: '+850' },
  { iso: 'MK', name: 'North Macedonia', dialCode: '+389' },
  { iso: 'NO', name: 'Norway', dialCode: '+47' },
  { iso: 'OM', name: 'Oman', dialCode: '+968', placeholder: '9XXX XXXX' },
  { iso: 'PK', name: 'Pakistan', dialCode: '+92', placeholder: '300 XXX XXXX' },
  { iso: 'PW', name: 'Palau', dialCode: '+680' },
  { iso: 'PS', name: 'Palestine', dialCode: '+970' },
  { iso: 'PA', name: 'Panama', dialCode: '+507' },
  { iso: 'PG', name: 'Papua New Guinea', dialCode: '+675' },
  { iso: 'PY', name: 'Paraguay', dialCode: '+595' },
  { iso: 'PE', name: 'Peru', dialCode: '+51' },
  { iso: 'PH', name: 'Philippines', dialCode: '+63', placeholder: '917 XXX XXXX' },
  { iso: 'PL', name: 'Poland', dialCode: '+48' },
  { iso: 'PT', name: 'Portugal', dialCode: '+351' },
  { iso: 'QA', name: 'Qatar', dialCode: '+974', placeholder: '5XXX XXXX' },
  { iso: 'RO', name: 'Romania', dialCode: '+40' },
  { iso: 'RU', name: 'Russia', dialCode: '+7' },
  { iso: 'RW', name: 'Rwanda', dialCode: '+250' },
  { iso: 'KN', name: 'Saint Kitts and Nevis', dialCode: '+1-869' },
  { iso: 'LC', name: 'Saint Lucia', dialCode: '+1-758' },
  { iso: 'VC', name: 'Saint Vincent and the Grenadines', dialCode: '+1-784' },
  { iso: 'WS', name: 'Samoa', dialCode: '+685' },
  { iso: 'SM', name: 'San Marino', dialCode: '+378' },
  { iso: 'ST', name: 'Sao Tome and Principe', dialCode: '+239' },
  { iso: 'SA', name: 'Saudi Arabia', dialCode: '+966', placeholder: '5X XXX XXXX' },
  { iso: 'SN', name: 'Senegal', dialCode: '+221' },
  { iso: 'RS', name: 'Serbia', dialCode: '+381' },
  { iso: 'SC', name: 'Seychelles', dialCode: '+248' },
  { iso: 'SL', name: 'Sierra Leone', dialCode: '+232' },
  { iso: 'SG', name: 'Singapore', dialCode: '+65', placeholder: '8XXX XXXX' },
  { iso: 'SK', name: 'Slovakia', dialCode: '+421' },
  { iso: 'SI', name: 'Slovenia', dialCode: '+386' },
  { iso: 'SB', name: 'Solomon Islands', dialCode: '+677' },
  { iso: 'SO', name: 'Somalia', dialCode: '+252' },
  { iso: 'ZA', name: 'South Africa', dialCode: '+27', placeholder: '82 XXX XXXX' },
  { iso: 'KR', name: 'South Korea', dialCode: '+82' },
  { iso: 'SS', name: 'South Sudan', dialCode: '+211' },
  { iso: 'ES', name: 'Spain', dialCode: '+34' },
  { iso: 'LK', name: 'Sri Lanka', dialCode: '+94' },
  { iso: 'SD', name: 'Sudan', dialCode: '+249' },
  { iso: 'SR', name: 'Suriname', dialCode: '+597' },
  { iso: 'SE', name: 'Sweden', dialCode: '+46' },
  { iso: 'CH', name: 'Switzerland', dialCode: '+41' },
  { iso: 'SY', name: 'Syria', dialCode: '+963' },
  { iso: 'TW', name: 'Taiwan', dialCode: '+886' },
  { iso: 'TJ', name: 'Tajikistan', dialCode: '+992' },
  { iso: 'TZ', name: 'Tanzania', dialCode: '+255' },
  { iso: 'TH', name: 'Thailand', dialCode: '+66' },
  { iso: 'TL', name: 'Timor-Leste', dialCode: '+670' },
  { iso: 'TG', name: 'Togo', dialCode: '+228' },
  { iso: 'TO', name: 'Tonga', dialCode: '+676' },
  { iso: 'TT', name: 'Trinidad and Tobago', dialCode: '+1-868' },
  { iso: 'TN', name: 'Tunisia', dialCode: '+216' },
  { iso: 'TR', name: 'Turkey', dialCode: '+90' },
  { iso: 'TM', name: 'Turkmenistan', dialCode: '+993' },
  { iso: 'TV', name: 'Tuvalu', dialCode: '+688' },
  { iso: 'UG', name: 'Uganda', dialCode: '+256' },
  { iso: 'UA', name: 'Ukraine', dialCode: '+380' },
  { iso: 'AE', name: 'United Arab Emirates', dialCode: '+971', placeholder: '50 XXX XXXX' },
  { iso: 'GB', name: 'United Kingdom', dialCode: '+44' },
  { iso: 'US', name: 'United States', dialCode: '+1' },
  { iso: 'UY', name: 'Uruguay', dialCode: '+598' },
  { iso: 'UZ', name: 'Uzbekistan', dialCode: '+998' },
  { iso: 'VU', name: 'Vanuatu', dialCode: '+678' },
  { iso: 'VA', name: 'Vatican City', dialCode: '+379' },
  { iso: 'VE', name: 'Venezuela', dialCode: '+58' },
  { iso: 'VN', name: 'Vietnam', dialCode: '+84' },
  { iso: 'YE', name: 'Yemen', dialCode: '+967' },
  { iso: 'ZM', name: 'Zambia', dialCode: '+260' },
  { iso: 'ZW', name: 'Zimbabwe', dialCode: '+263' },
] as const;

const COUNTRY_NAME_ALIASES: Record<string, string> = {
  uae: 'AE',
  'u.a.e': 'AE',
  'united arab emirates': 'AE',
  dubai: 'AE',
  'abu dhabi': 'AE',
  sharjah: 'AE',
  ksa: 'SA',
  saudi: 'SA',
  'saudi arabia': 'SA',
  riyadh: 'SA',
  jeddah: 'SA',
  dammam: 'SA',
  oman: 'OM',
  muscat: 'OM',
  sohar: 'OM',
  salalah: 'OM',
  barka: 'OM',
  qatar: 'QA',
  doha: 'QA',
  kuwait: 'KW',
  bahrain: 'BH',
  manama: 'BH',
  jordan: 'JO',
  amman: 'JO',
  lebanon: 'LB',
  beirut: 'LB',
  egypt: 'EG',
  cairo: 'EG',
  alexandria: 'EG',
  india: 'IN',
  mumbai: 'IN',
  delhi: 'IN',
  bengaluru: 'IN',
  bangalore: 'IN',
  hyderabad: 'IN',
  chennai: 'IN',
  pakistan: 'PK',
  lahore: 'PK',
  karachi: 'PK',
  islamabad: 'PK',
  bangladesh: 'BD',
  dhaka: 'BD',
  nepal: 'NP',
  kathmandu: 'NP',
  philippines: 'PH',
  manila: 'PH',
  singapore: 'SG',
  malaysia: 'MY',
  'kuala lumpur': 'MY',
  indonesia: 'ID',
  jakarta: 'ID',
  'sri lanka': 'LK',
  colombo: 'LK',
  thailand: 'TH',
  bangkok: 'TH',
  vietnam: 'VN',
  kenya: 'KE',
  nairobi: 'KE',
  nigeria: 'NG',
  lagos: 'NG',
  abuja: 'NG',
  'south africa': 'ZA',
  johannesburg: 'ZA',
  'cape town': 'ZA',
  morocco: 'MA',
  casablanca: 'MA',
  ghana: 'GH',
  accra: 'GH',
  tanzania: 'TZ',
  ethiopia: 'ET',
  uganda: 'UG',
  tunisia: 'TN',
  algeria: 'DZ',
  uk: 'GB',
  'u.k': 'GB',
  'united kingdom': 'GB',
  england: 'GB',
  london: 'GB',
  usa: 'US',
  'u.s.a': 'US',
  'united states': 'US',
  america: 'US',
  canada: 'CA',
  australia: 'AU',
  turkey: 'TR',
  turkiye: 'TR',
  korea: 'KR',
  'south korea': 'KR',
};

const BY_ISO = new Map<string, CountryDialCodeOption>(
  COUNTRY_DIAL_CODE_OPTIONS.map((opt) => [opt.iso, opt]),
);

const BY_NAME_LOWER = new Map<string, CountryDialCodeOption>(
  COUNTRY_DIAL_CODE_OPTIONS.map((opt) => [opt.name.toLowerCase(), opt]),
);

export function getDialCodeOptionByIso(iso: string): CountryDialCodeOption {
  return BY_ISO.get((iso || '').toUpperCase()) || BY_ISO.get('OM')!;
}

/**
 * Resolves a CountryDialCodeOption from a country dropdown value or freeform location text
 * (e.g. "UAE", "Singapore", "Nairobi, Kenya", "Lahore, Pakistan").
 */
export function resolveDialCodeByCountryName(
  countryOrLocation: string,
): CountryDialCodeOption | null {
  const raw = (countryOrLocation || '').trim().toLowerCase();
  if (!raw) return null;

  // 1. Direct alias or exact country match
  const directAliasIso = COUNTRY_NAME_ALIASES[raw];
  if (directAliasIso && BY_ISO.has(directAliasIso)) {
    return BY_ISO.get(directAliasIso)!;
  }
  const directNameMatch = BY_NAME_LOWER.get(raw);
  if (directNameMatch) {
    return directNameMatch;
  }

  // 2. Check comma/slash separated segments (e.g. "Nairobi, Kenya" -> check "Kenya" first from right)
  const segments = raw
    .split(/[,/|-]+/)
    .map((s) => s.trim())
    .filter(Boolean)
    .reverse();

  for (const seg of segments) {
    const segAliasIso = COUNTRY_NAME_ALIASES[seg];
    if (segAliasIso && BY_ISO.has(segAliasIso)) {
      return BY_ISO.get(segAliasIso)!;
    }
    const segNameMatch = BY_NAME_LOWER.get(seg);
    if (segNameMatch) {
      return segNameMatch;
    }
  }

  // 3. Whole-word regex match inside longer string
  for (const [alias, iso] of Object.entries(COUNTRY_NAME_ALIASES)) {
    const escaped = alias.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    if (new RegExp(`\\b${escaped}\\b`, 'i').test(raw) && BY_ISO.has(iso)) {
      return BY_ISO.get(iso)!;
    }
  }

  for (const opt of COUNTRY_DIAL_CODE_OPTIONS) {
    const escaped = opt.name.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    if (new RegExp(`\\b${escaped}\\b`, 'i').test(raw)) {
      return opt;
    }
  }

  return null;
}

/**
 * Combines the selected country dialing code with the user's entered phone number cleanly,
 * avoiding duplicate prefixes if the user already entered a `+...` international prefix.
 */
export function combinePhoneWithCountryCode(dialCode: string, rawPhone: string): string {
  const local = (rawPhone || '').trim();
  if (!local) return '';
  if (local.startsWith('+')) {
    return local;
  }
  const cleanDial = (dialCode || '+968').trim();
  const normalizedDialDigits = cleanDial.replace(/[^\d]/g, '');
  if (local.startsWith('00') && local.length > 4) {
    return `+${local.slice(2)}`;
  }
  const localDigits = local.replace(/[^\d]/g, '');
  if (
    normalizedDialDigits.length > 0 &&
    localDigits.startsWith(normalizedDialDigits) &&
    localDigits.length >= normalizedDialDigits.length + 6
  ) {
    return `+${localDigits}`;
  }
  return `${cleanDial} ${local}`;
}
