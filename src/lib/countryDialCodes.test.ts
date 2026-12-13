import test from 'node:test';
import assert from 'node:assert/strict';
import {
  COUNTRY_DIAL_CODE_OPTIONS,
  combinePhoneWithCountryCode,
  getDialCodeOptionByIso,
  resolveDialCodeByCountryName,
} from '../data/countryDialCodes';

test('Global country dial code selector covers Oman, Middle East, Asia, Africa, and worldwide countries with unique ISOs', () => {
  assert.ok(COUNTRY_DIAL_CODE_OPTIONS.length >= 190, 'Expected full global country list');
  const isoSet = new Set(COUNTRY_DIAL_CODE_OPTIONS.map((c) => c.iso));
  assert.equal(isoSet.size, COUNTRY_DIAL_CODE_OPTIONS.length, 'Every country must have a unique ISO code');

  assert.equal(getDialCodeOptionByIso('OM').dialCode, '+968');
  assert.equal(getDialCodeOptionByIso('AE').dialCode, '+971');
  assert.equal(getDialCodeOptionByIso('SA').dialCode, '+966');
  assert.equal(getDialCodeOptionByIso('SG').dialCode, '+65');
  assert.equal(getDialCodeOptionByIso('KE').dialCode, '+254');
  assert.equal(getDialCodeOptionByIso('US').dialCode, '+1');
  assert.equal(getDialCodeOptionByIso('CA').dialCode, '+1');
  assert.equal(getDialCodeOptionByIso('GB').dialCode, '+44');
});

test('resolveDialCodeByCountryName resolves country selections and city/country strings accurately', () => {
  assert.equal(resolveDialCodeByCountryName('Oman')?.iso, 'OM');
  assert.equal(resolveDialCodeByCountryName('UAE')?.dialCode, '+971');
  assert.equal(resolveDialCodeByCountryName('Saudi Arabia')?.dialCode, '+966');
  assert.equal(resolveDialCodeByCountryName('Singapore')?.dialCode, '+65');
  assert.equal(resolveDialCodeByCountryName('Kenya')?.dialCode, '+254');
  assert.equal(resolveDialCodeByCountryName('South Africa')?.dialCode, '+27');
  assert.equal(resolveDialCodeByCountryName('Lahore, Pakistan')?.dialCode, '+92');
  assert.equal(resolveDialCodeByCountryName('Mumbai, India')?.dialCode, '+91');
  assert.equal(resolveDialCodeByCountryName('Thailand')?.dialCode, '+66');
  assert.equal(resolveDialCodeByCountryName('UnknownLand'), null);
});

test('combinePhoneWithCountryCode formats subscriber numbers cleanly without double prefixes', () => {
  assert.equal(combinePhoneWithCountryCode('+968', '98707130'), '+968 98707130');
  assert.equal(combinePhoneWithCountryCode('+971', '50 123 4567'), '+971 50 123 4567');
  assert.equal(combinePhoneWithCountryCode('+254', '+254712345678'), '+254712345678');
  assert.equal(combinePhoneWithCountryCode('+91', '00919876543210'), '+919876543210');
  assert.equal(combinePhoneWithCountryCode('+968', ''), '');
});
