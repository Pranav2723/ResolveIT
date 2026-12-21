export async function runWithSubmissionLock(lock, operation) {
  if (lock.current) return false;

  lock.current = true;
  try {
    await operation();
    return true;
  } finally {
    lock.current = false;
  }
}
