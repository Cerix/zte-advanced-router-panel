export const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/** Runs fn forever, waiting for each run to finish, and slows down in background tabs. */
export async function poll(fn, interval) {
  for (;;) {
    try {
      await fn();
    } catch (err) {
      console.warn("[ZTE] poll:", err.message);
    }
    await sleep(document.hidden ? Math.max(interval, 5000) : interval);
  }
}
