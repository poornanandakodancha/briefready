import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import {
  STATUS,
  analyzeRequest,
  calculateReadiness,
  nextStatus,
  splitSentences,
  trimValue,
} from '../src/analyzer.js';
import { EXAMPLE_REQUEST } from '../src/fields.js';
import { formatClientEmail, formatMarkdownBrief } from '../src/export.js';
import { AI_ENABLED, isAiAvailable, refineBriefWithAI } from '../src/ai.js';

describe('BriefReady analyzer engine', () => {
  it('1. empty input produces all Missing fields and 0% readiness', () => {
    const result = analyzeRequest('');
    assert.equal(result.fields.length, 9);
    assert.equal(result.counts.confirmed, 0);
    assert.equal(result.counts.unclear, 0);
    assert.equal(result.counts.missing, 9);
    assert.equal(result.score, 0);
    assert.equal(result.readinessLabel, 'Not ready, send questions first');
    assert.equal(result.questions.length, 9);
  });

  it('2. unrelated text produces all Missing fields', () => {
    const result = analyzeRequest('Hello there! Hope your week is going well. Thanks!');
    assert.equal(result.counts.missing, 9);
    assert.equal(result.counts.confirmed, 0);
    assert.equal(result.counts.unclear, 0);
    for (const field of result.fields) {
      assert.equal(field.status, STATUS.MISSING);
      assert.equal(field.value, '');
      assert.ok(field.question.length > 0);
    }
  });

  it('3. all confirmed input produces 100% readiness and zero questions', () => {
    const confirmedRequest = [
      'We are building an online cake ordering portal to grow direct bakery sales.',
      'Our target customers are busy parents and corporate event planners in Bengaluru.',
      'Must-have features include a custom cake catalog, Razorpay checkout, and order tracking.',
      'Deliver as a responsive web app built with React and Node.js.',
      'Follow our attached brand guidelines with warm terracotta colors and our existing logo.',
      'Target launch date is August 15, 2026, with user testing on August 1, 2026.',
      'Approved budget is $4,500 USD.',
      'Success metric is 200 monthly online orders and a 3.5% conversion rate within 90 days.',
      'Priya Nair, Founder (priya@sweetcrumb.in), is the sole decision-maker for approvals.',
    ].join('\n');

    const result = analyzeRequest(confirmedRequest);
    assert.equal(result.counts.confirmed, 9, JSON.stringify(result.fields, null, 2));
    assert.equal(result.counts.unclear, 0);
    assert.equal(result.counts.missing, 0);
    assert.equal(result.score, 100);
    assert.equal(result.readinessLabel, 'Ready to hand over');
    assert.equal(result.questions.length, 0);
  });

  it('4. vague timeline ("soon") is marked Unclear and quotes "soon"', () => {
    const result = analyzeRequest('We need the project ready soon before the festival season.');
    const timeline = result.fields.find((f) => f.id === 'timeline');
    assert.equal(timeline.status, STATUS.UNCLEAR);
    assert.equal(timeline.vagueWord, 'soon');
    assert.ok(timeline.question.includes("'soon'"));
  });

  it('5. timeline without vague words but without concrete date/number is marked Unclear', () => {
    const result = analyzeRequest('We hope to launch before the festival season.');
    const timeline = result.fields.find((f) => f.id === 'timeline');
    assert.equal(timeline.status, STATUS.UNCLEAR);
    assert.equal(timeline.vagueWord, null);
    assert.ok(timeline.question.length > 0);
  });

  it('6. budget with a concrete number is marked Confirmed', () => {
    const result = analyzeRequest('Our approved budget is $5,000 for phase one.');
    const budget = result.fields.find((f) => f.id === 'budget');
    assert.equal(budget.status, STATUS.CONFIRMED);
    assert.equal(budget.question, '');
  });

  it('7. budget word without a concrete number is marked Unclear', () => {
    const result = analyzeRequest('We have a budget allocated, and pricing matters to us.');
    const budget = result.fields.find((f) => f.id === 'budget');
    assert.equal(budget.status, STATUS.UNCLEAR);
    assert.ok(budget.question.length > 0);
  });

  it('8. multi-sentence input captures up to 2 matching sentences per field', () => {
    const input = [
      'Must-have features include a product catalog.',
      'Another key feature is Razorpay checkout.',
      'A third feature is live order tracking.',
    ].join(' ');
    const result = analyzeRequest(input);
    const scope = result.fields.find((f) => f.id === 'scope');
    assert.equal(scope.matchedSentences.length, 2);
    assert.equal(scope.status, STATUS.CONFIRMED);
    assert.ok(scope.value.includes('product catalog'));
    assert.ok(scope.value.includes('Razorpay checkout'));
    assert.ok(!scope.value.includes('live order tracking'));
  });

  it('9. question text quotes multi-word and single-word vague phrases accurately', () => {
    const result = analyzeRequest(
      'We want a website like the big ones. Please include daily offers etc.'
    );
    const goal = result.fields.find((f) => f.id === 'goal');
    const scope = result.fields.find((f) => f.id === 'scope');
    assert.equal(goal.status, STATUS.UNCLEAR);
    assert.ok(goal.question.includes("'like the big ones'"));
    assert.equal(scope.status, STATUS.UNCLEAR);
    assert.ok(scope.question.includes("'etc'"));
  });

  it('10. readiness thresholds map correctly (<40, 40-74, >=75)', () => {
    const makeFields = (confirmed, unclear, missing) => [
      ...Array.from({ length: confirmed }, () => ({ status: STATUS.CONFIRMED })),
      ...Array.from({ length: unclear }, () => ({ status: STATUS.UNCLEAR })),
      ...Array.from({ length: missing }, () => ({ status: STATUS.MISSING })),
    ];

    const low = calculateReadiness(makeFields(2, 2, 5)); // (2+1)/9 = 33%
    assert.equal(low.score, 33);
    assert.equal(low.readinessLabel, 'Not ready, send questions first');

    const mid = calculateReadiness(makeFields(4, 2, 3)); // (4+1)/9 = 56%
    assert.equal(mid.score, 56);
    assert.equal(mid.readinessLabel, 'Almost there');

    const high = calculateReadiness(makeFields(6, 2, 1)); // (6+1)/9 = 78%
    assert.equal(high.score, 78);
    assert.equal(high.readinessLabel, 'Ready to hand over');
  });

  it('11. splits sentences cleanly without breaking decimals or domains, and trims values to <=240 chars', () => {
    const sentences = splitSentences('Use Node.js with 3.5% target. Email priya@bakery.in!\nThanks?');
    assert.deepEqual(sentences, [
      'Use Node.js with 3.5% target.',
      'Email priya@bakery.in!',
      'Thanks?',
    ]);

    const longText = 'word '.repeat(70).trim();
    const trimmed = trimValue(longText, 240);
    assert.ok(trimmed.length <= 240);
    assert.ok(trimmed.endsWith('...'));
  });

  it('12. bakery example triggers Unclear and Missing fields ready for review', () => {
    const result = analyzeRequest(EXAMPLE_REQUEST);
    assert.ok(result.counts.unclear >= 4);
    assert.ok(result.counts.missing >= 3);
    assert.equal(result.readinessLabel, 'Not ready, send questions first');
  });

  it('13. status cycling and export formatters behave consistently', () => {
    assert.equal(nextStatus(STATUS.CONFIRMED), STATUS.UNCLEAR);
    assert.equal(nextStatus(STATUS.UNCLEAR), STATUS.MISSING);
    assert.equal(nextStatus(STATUS.MISSING), STATUS.CONFIRMED);

    const analysis = analyzeRequest(EXAMPLE_REQUEST);
    const md = formatMarkdownBrief({
      projectName: 'Bakery Site',
      fields: analysis.fields,
      questions: analysis.questions,
    });
    const email = formatClientEmail({
      projectName: 'Bakery Site',
      fields: analysis.fields,
      questions: analysis.questions,
    });

    assert.ok(md.includes('# Project Brief: Bakery Site'));
    assert.ok(md.includes('## Open Questions for Client'));
    assert.ok(email.includes('Subject: Quick follow-up questions for Bakery Site'));
    assert.ok(email.includes('1. '));
  });

  it('14. optional AI module is disabled by default and passes through untouched brief', async () => {
    assert.equal(AI_ENABLED, false);
    assert.equal(isAiAvailable(), false);
    const analysis = analyzeRequest(EXAMPLE_REQUEST);
    const res = await refineBriefWithAI(analysis);
    assert.equal(res.ok, false);
    assert.equal(res.refined, false);
    assert.equal(res.brief, analysis);
  });
});
