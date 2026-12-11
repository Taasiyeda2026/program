import test from 'node:test';
import assert from 'node:assert/strict';
import { completeResearch } from '../js/components/research-questions.js';

const base = {
  organism: { id: 'shark' }, system: 'movement', selectedIdea: 'a',
  reason: 'test', challenge: 'test', helps: 'test', mechanism: 'test',
  advantage: 'test', principle: 'test', decisionReason: 'test', summary: 'test',
  parts: [{ name: 'test', role: 'test' }],
  ideas: [
    { id: 'a', area: 'transportation', problem: 'test', idea: 'test' },
    { id: 'b', area: 'school', problem: 'test', idea: 'test' },
  ],
};
test('saved research remains complete independently of invention answers', () => {
  assert.equal(completeResearch(base), true);
  assert.equal(completeResearch({...base, selectedIdea: '', ideas: []}), true);
});

test('new research requires an organism, a mechanism and scientific choices', () => {
  const current = {...base, challenges: ['food'], abilities: ['movement'], principles: ['flow']};
  assert.equal(completeResearch(current), true);
  assert.equal(completeResearch({...current, challenges: []}), false);
  assert.equal(completeResearch({...current, abilities: []}), false);
  assert.equal(completeResearch({...current, principles: []}), false);
  assert.equal(completeResearch({...current, mechanism: ''}), false);
  assert.equal(completeResearch({...current, needsReview: true}), false);
});
