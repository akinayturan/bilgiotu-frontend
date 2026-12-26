import { cache } from 'react';

// Share in-flight reads across visitors and keep one consistent value per render.
// A failed request must never poison subsequent renders.
export function runtimeCache<T>(load: () => Promise<T>, ttl = 10_000) {
  let pending: Promise<T> | undefined;
  let expires = 0;
  return cache(() => {
    if (!pending || Date.now() >= expires) {
      expires = Infinity;
      pending = load().then(
        (value) => {
          expires = Date.now() + ttl;
          return value;
        },
        (error) => {
          pending = undefined;
          throw error;
        },
      );
    }
    return pending;
  });
}
