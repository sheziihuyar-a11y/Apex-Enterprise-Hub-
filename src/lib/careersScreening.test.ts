import test from 'node:test';
import assert from 'node:assert/strict';
import {
  APEX_CAREERS_EMAIL,
  APEX_CAREERS_WHATSAPP_NUMBER,
  INTERNATIONAL_COUNTRY_OPTIONS,
  OTHER_DESTINATION_VALUE,
  PASSPORT_STATUS_OPTIONS,
  TARGET_COUNTRY_OPTIONS,
  formatCareerApplicationLinks,
  isInternationalDestination,
  resolveEffectiveDestinationCountry,
  validateInternationalScreeningFields,
} from './careersScreening';

test('Target country options default to Oman and include Middle East, Asia, and Africa destinations without Europe', () => {
  assert.equal(TARGET_COUNTRY_OPTIONS[0].value, 'Oman');
  const values = TARGET_COUNTRY_OPTIONS.map((o) => o.value);
  for (const required of [
    'Oman',
    'UAE',
    'Saudi Arabia',
    'Qatar',
    'Kuwait',
    'Bahrain',
    'Singapore',
    'Malaysia',
    'India',
    'Egypt',
    'South Africa',
    'Kenya',
    OTHER_DESTINATION_VALUE,
  ]) {
    assert.ok(values.includes(required), `Missing country option: ${required}`);
  }
  const intlValues = INTERNATIONAL_COUNTRY_OPTIONS.map((o) => o.value);
  assert.equal(intlValues.includes('Oman'), false);
  for (const removedEuro of ['Romania', 'Poland', 'Croatia']) {
    assert.equal(intlValues.includes(removedEuro), false, `Unexpected European country: ${removedEuro}`);
  }
  assert.deepEqual(
    PASSPORT_STATUS_OPTIONS.map((o) => o.value),
    ['Valid 1.5+ Years', 'Valid < 1.5 Years', 'Applied'],
  );
  assert.equal(isInternationalDestination('Oman'), false);
  assert.equal(isInternationalDestination('UAE'), true);
  assert.equal(isInternationalDestination('Kenya'), true);
  assert.equal(resolveEffectiveDestinationCountry('Other International', 'Thailand'), 'Thailand');
});

test('validateInternationalScreeningFields skips Oman and enforces all screening fields for international countries', () => {
  const omanErrors = validateInternationalScreeningFields({
    targetCountry: 'Oman',
    currentCountryCity: '',
    passportStatus: '',
    tradeRole: '',
    verifiedExperienceYears: '',
    previousGulfExp: 'No',
    previousGulfDetails: '',
    hasIntroVideoReady: false,
    understandsVerification: false,
  });
  assert.deepEqual(omanErrors, {});

  const missingIntlErrors = validateInternationalScreeningFields({
    targetCountry: 'UAE',
    currentCountryCity: '',
    passportStatus: '',
    tradeRole: '',
    verifiedExperienceYears: '',
    previousGulfExp: 'Yes',
    previousGulfDetails: '',
    hasIntroVideoReady: false,
    understandsVerification: false,
  });
  assert.ok(missingIntlErrors.currentCountryCity);
  assert.ok(missingIntlErrors.passportStatus);
  assert.ok(missingIntlErrors.tradeRole);
  assert.ok(missingIntlErrors.verifiedExperienceYears);
  assert.ok(missingIntlErrors.previousGulfDetails);
  assert.ok(missingIntlErrors.hasIntroVideoReady);
  assert.ok(missingIntlErrors.understandsVerification);

  const validIntlErrors = validateInternationalScreeningFields({
    targetCountry: 'Singapore',
    currentCountryCity: 'Mumbai, India',
    passportStatus: 'Valid 1.5+ Years',
    tradeRole: 'Welder / Pipe Fitter',
    verifiedExperienceYears: '5–8 Years (Senior)',
    previousGulfExp: 'Yes',
    previousGulfDetails: '3 years in Abu Dhabi ADNOC maintenance project',
    hasIntroVideoReady: true,
    understandsVerification: true,
  });
  assert.deepEqual(validIntlErrors, {});
});

test('formatCareerApplicationLinks builds standard Oman draft vs [INTERNATIONAL SCREENING LEAD] draft with exact contacts', () => {
  const omanLinks = formatCareerApplicationLinks({
    targetCountry: 'Oman',
    fullName: 'Salim Al Harthy',
    phone: '+96898707130',
    email: 'salim@example.om',
    position: 'HVAC & AC Maintenance Technician',
    experienceYears: '2–4 Years (Mid-Level)',
    currentLocation: 'Muscat',
    coverNote: 'Experienced split and central AC technician across Muscat.',
    cvFileName: 'salim_cv.pdf',
  });
  assert.equal(omanLinks.isInternational, false);
  assert.doesNotMatch(omanLinks.message, /\[INTERNATIONAL SCREENING LEAD\]/);
  assert.ok(omanLinks.whatsappHref.startsWith(`https://wa.me/${APEX_CAREERS_WHATSAPP_NUMBER}?text=`));
  assert.ok(omanLinks.emailHref.startsWith(`mailto:${APEX_CAREERS_EMAIL}?subject=`));

  const intlLinks = formatCareerApplicationLinks({
    targetCountry: 'Saudi Arabia',
    fullName: 'Rahul Sharma',
    phone: '+919876543210',
    email: 'rahul@example.com',
    position: 'Warehouse & Manpower Coordinator',
    experienceYears: '5–8 Years (Senior)',
    currentLocation: 'Delhi, India',
    coverNote: 'Warehouse operations supervisor with GCC logistics background.',
    cvFileName: 'rahul_cv.pdf',
    internationalScreening: {
      targetCountry: 'Saudi Arabia',
      currentCountryCity: 'Delhi, India',
      passportStatus: 'Valid 1.5+ Years',
      tradeRole: 'Warehouse Supervisor & Forklift Operator',
      verifiedExperienceYears: '5–8 Years (Senior)',
      previousGulfExp: 'Yes',
      previousGulfDetails: '2 years in Dubai JAFZA warehouse',
      hasIntroVideoReady: true,
      understandsVerification: true,
    },
  });
  assert.equal(intlLinks.isInternational, true);
  assert.match(intlLinks.subject, /^\[INTERNATIONAL SCREENING LEAD\]/);
  assert.match(intlLinks.message, /\[INTERNATIONAL SCREENING LEAD\]/);
  assert.match(intlLinks.message, /Destination Country: Saudi Arabia/);
  assert.match(intlLinks.message, /Current Country: Delhi, India/);
  assert.match(intlLinks.message, /Passport Status: Valid 1\.5\+ Years/);
  assert.match(intlLinks.message, /Trade: Warehouse Supervisor & Forklift Operator/);
  assert.match(intlLinks.message, /Experience: 5–8 Years \(Senior\)/);
  assert.match(intlLinks.message, /Verification Readiness: 30s Self-Intro & Trade Video Ready \| Document, Background\/PCC & Live Video Call Verification Acknowledged/);
  assert.ok(intlLinks.whatsappHref.startsWith('https://wa.me/96898707130?text='));
  assert.ok(intlLinks.emailHref.startsWith('mailto:info@apexenterprisehub.com?subject='));
});
