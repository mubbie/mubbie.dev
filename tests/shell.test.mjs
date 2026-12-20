// The terminal's line parser: ; && || and pipes, with quotes respected.
// Run: npm test

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseLine, syntaxError } from '../public/js/terminal/shell.js';

test('shell: || is one operator, not two pipes', () => {
  assert.equal(syntaxError('false || echo recovered'), null);
  assert.equal(syntaxError('true || echo no'), null);
  assert.deepEqual(parseLine('false || echo recovered'), [
    { op: null, stages: ['false'] },
    { op: '||', stages: ['echo recovered'] },
  ]);
  assert.deepEqual(parseLine('ls | grep a || echo none && pwd'), [
    { op: null, stages: ['ls', 'grep a'] },
    { op: '||', stages: ['echo none'] },
    { op: '&&', stages: ['pwd'] },
  ]);
});

test('shell: pipes and operators inside quotes are text', () => {
  assert.equal(syntaxError('echo "a || b" | wc -c'), null);
  assert.deepEqual(parseLine('echo "a || b" | wc -c'), [{ op: null, stages: ['echo "a || b"', 'wc -c'] }]);
  assert.deepEqual(parseLine("echo 'x|y; z && w'"), [{ op: null, stages: ["echo 'x|y; z && w'"] }]);
  assert.deepEqual(parseLine('ls | wc -l'), [{ op: null, stages: ['ls', 'wc -l'] }]);
});

test('shell: empty commands next to an operator are syntax errors', () => {
  const cases = {
    'ls |': '|', '| wc': '|', 'ls ||': '||', '|| ls': '||', 'a || || b': '||', 'a ||| b': '|',
    '&& ls': '&&', 'ls &&': '&&', 'a && && b': '&&', ';': ';', '|': '|', 'ls ;; pwd': ';',
  };
  for (const [line, token] of Object.entries(cases)) {
    assert.equal(syntaxError(line), `syntax error near unexpected token \`${token}'`, line);
  }
  // a trailing ; is fine, like bash
  assert.equal(syntaxError('ls;'), null);
  assert.deepEqual(parseLine('ls;'), [{ op: null, stages: ['ls'] }]);
});
