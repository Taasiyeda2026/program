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
test('two different completed ideas and one part suffice without the curiosity question', () => {
  assert.equal(completeResearch(base), true);
  assert.equal(completeResearch({...base, ideas: [...base.ideas, {id: 'c', area: '', problem: '', idea: ''}]}), true);
});
test('unfinished selected idea, duplicate areas and missing science remain incomplete', () => {
  assert.equal(completeResearch({...base, selectedIdea:'c'}), false);
  assert.equal(completeResearch({...base, ideas: [base.ideas[0], {...base.ideas[1], area:'transportation'}]}), false);
  assert.equal(completeResearch({...base, mechanism:''}), false);
});
