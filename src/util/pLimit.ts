export type LimitedTask<T> = () => Promise<T>;

export function createLimit(concurrency: number): <T>(task: LimitedTask<T>) => Promise<T> {
  if (concurrency < 1 || !Number.isInteger(concurrency)) {
    throw new Error('Concurrency must be a positive integer.');
  }

  let active = 0;
  const queue: Array<() => void> = [];

  const next = (): void => {
    if (active >= concurrency) {
      return;
    }
    const job = queue.shift();
    if (!job) {
      return;
    }
    active += 1;
    job();
  };

  return <T>(task: LimitedTask<T>): Promise<T> =>
    new Promise<T>((resolve, reject) => {
      const run = (): void => {
        task()
          .then(resolve, reject)
          .finally(() => {
            active -= 1;
            next();
          });
      };
      queue.push(run);
      next();
    });
}
