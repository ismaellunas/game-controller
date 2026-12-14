'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { parseCsvRows, parseItems } = require('../csv');

test('parseCsvRows splits plain rows', () => {
  const rows = parseCsvRows('a,b,c\n1,2,3\n');
  assert.deepEqual(rows, [
    ['a', 'b', 'c'],
    ['1', '2', '3'],
  ]);
});

test('parseCsvRows handles quoted fields with embedded commas and escaped quotes', () => {
  const rows = parseCsvRows('question,note\n"Which, if any, is true?","she said ""hi"""\n');
  assert.deepEqual(rows, [
    ['question', 'note'],
    ['Which, if any, is true?', 'she said "hi"'],
  ]);
});

test('parseCsvRows strips a UTF-8 BOM and ignores blank lines', () => {
  const rows = parseCsvRows('﻿a,b\n\n1,2\n');
  assert.deepEqual(rows, [
    ['a', 'b'],
    ['1', '2'],
  ]);
});

test('parseItems parses a well-formed file', () => {
  const text = 'question,answer\nWhat is 2+2?,4\nCapital of France?,Paris\n';
  const { items, errors } = parseItems(text);
  assert.equal(errors.length, 0);
  assert.equal(items.length, 2);
  assert.deepEqual(items[0], { question: 'What is 2+2?', answer: '4' });
});

test('parseItems reports a missing header without crashing', () => {
  const { items, errors } = parseItems('question\nfoo\n');
  assert.equal(items.length, 0);
  assert.equal(errors.length, 1);
  assert.match(errors[0], /Missing required column/);
});

test('parseItems flags a row missing the question or answer but keeps other good rows', () => {
  const text = 'question,answer\nGood row?,yes\n,missing question\nAlso bad?,\n';
  const { items, errors } = parseItems(text);
  assert.equal(items.length, 1);
  assert.equal(errors.length, 2);
  assert.match(errors[0], /Row 3/);
  assert.match(errors[1], /Row 4/);
});
