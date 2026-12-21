import assert from 'node:assert/strict';
import test from 'node:test';
import { runWithSubmissionLock } from '../utils/submissionLock.js';

test('submission lock ignores a second request while the first request is pending', async () => {
  const lock = { current: false };
  let releaseFirst;
  let operationCount = 0;
  const heldRequest = new Promise((resolve) => { releaseFirst = resolve; });

  const first = runWithSubmissionLock(lock, async () => {
    operationCount += 1;
    await heldRequest;
  });
  const second = await runWithSubmissionLock(lock, async () => { operationCount += 1; });

  assert.equal(second, false);
  assert.equal(operationCount, 1);
  assert.equal(lock.current, true);
  releaseFirst();
  assert.equal(await first, true);
  assert.equal(lock.current, false);
});

test('submission lock releases after a failed request', async () => {
  const lock = { current: false };
  await assert.rejects(
    runWithSubmissionLock(lock, async () => { throw new Error('request failed'); }),
    /request failed/,
  );

  assert.equal(lock.current, false);
  assert.equal(await runWithSubmissionLock(lock, async () => {}), true);
});
