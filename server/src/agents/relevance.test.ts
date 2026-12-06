import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ideaKeywords, onTopic } from './agents.js';

const tiffin = { idea: 'A tiffin service that delivers home-cooked lunch to university students in Faisalabad', customers: 'Hostel residents near campus', city: 'Faisalabad' };
const salon = { idea: 'A mobile beauty salon that visits brides at home for wedding makeup', customers: 'Brides and their families', city: 'Lahore' };

test('keywords come from the idea, without filler words', () => {
  const k = ideaKeywords(tiffin);
  assert.ok(k.includes('tiffin') && k.includes('lunch') && k.includes('hostel'));
  assert.ok(!k.includes('that') && !k.includes('service') && !k.includes('students'));
});

test('an answer about the idea is on topic', () => {
  assert.ok(onTopic(tiffin, 'Home-cooked lunch boxes compete with hostel messes; tiffin delivery is common near GCUF.'));
  assert.ok(onTopic(salon, 'Bridal makeup artists in Lahore charge PKR 25,000–60,000 for a wedding look.'));
});

test('an answer about a different business is caught', () => {
  assert.ok(!onTopic(tiffin, 'Your clothing boutique should sell lawn suits on Instagram.'));
  assert.ok(!onTopic(salon, 'A tiffin service delivering lunch to students.'));
});
