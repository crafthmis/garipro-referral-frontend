import { test } from 'node:test';
import assert from 'node:assert/strict';
import { holdsAnyPermission, holdsPermission } from '../../utils/permissions.ts';

test('holdsPermission matches the exact word only', () => {
  const list = ['applications.read', 'schools.verify'];
  assert.equal(holdsPermission(list, 'applications.read'), true);
  assert.equal(holdsPermission(list, 'applications'), false);
  assert.equal(holdsPermission(list, 'schools.merge'), false);
  assert.equal(holdsPermission([], 'applications.read'), false);
});

test('holdsAnyPermission needs one of the words, and an empty request is never met', () => {
  const list = ['schools.edit'];
  assert.equal(holdsAnyPermission(list, ['schools.verify', 'schools.edit']), true);
  assert.equal(holdsAnyPermission(list, ['schools.verify']), false);
  assert.equal(holdsAnyPermission(list, []), false);
});
