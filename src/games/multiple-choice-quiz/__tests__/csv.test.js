'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { parseCsvRows, parseQuestions } = require('../csv');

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

test('parseQuestions parses a well-formed file', () => {
  const text =
    'question,option_a,option_b,option_c,correct_answer\n' +
    'What is 2+2?,3,4,5,B\n' +
    'Capital of France?,Paris,Rome,Berlin,A\n';
  const { questions, errors } = parseQuestions(text);
  assert.equal(errors.length, 0);
  assert.equal(questions.length, 2);
  assert.deepEqual(questions[0], {
    question: 'What is 2+2?',
    optionA: '3',
    optionB: '4',
    optionC: '5',
    correctAnswer: 'B',
  });
});

test('parseQuestions reports a missing header without crashing', () => {
  const { questions, errors } = parseQuestions('question,option_a,option_b\nfoo,bar,baz\n');
  assert.equal(questions.length, 0);
  assert.equal(errors.length, 1);
  assert.match(errors[0], /Missing required column/);
});

test('parseQuestions flags an invalid correct_answer but keeps other good rows', () => {
  const text =
    'question,option_a,option_b,option_c,correct_answer\n' +
    'Good row?,1,2,3,A\n' +
    'Bad row?,1,2,3,D\n' +
    'Also good?,1,2,3,c\n';
  const { questions, errors } = parseQuestions(text);
  assert.equal(questions.length, 2);
  assert.equal(questions[1].correctAnswer, 'C');
  assert.equal(errors.length, 1);
  assert.match(errors[0], /Row 3.*correct_answer/);
});

test('parseQuestions flags a row missing an option', () => {
  const text = 'question,option_a,option_b,option_c,correct_answer\nQ?,1,,3,A\n';
  const { questions, errors } = parseQuestions(text);
  assert.equal(questions.length, 0);
  assert.equal(errors.length, 1);
  assert.match(errors[0], /Row 2/);
});
