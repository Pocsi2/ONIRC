type PendingOperation = Promise<unknown>;

export type DreamOperationQueue = {
  run<T>(key: string, operation: () => Promise<T>): Promise<T>;
};

export type DreamOperationCoordinator = DreamOperationQueue & {
  rememberVisibility(key: string, visibility: "private" | "public"): void;
  isPublic(key: string): boolean;
};

export function createDreamOperationQueue(): DreamOperationQueue {
  const pending = new Map<string, PendingOperation>();

  return {
    run<T>(key: string, operation: () => Promise<T>): Promise<T> {
      const previous = pending.get(key) ?? Promise.resolve();
      const next = previous.catch(() => undefined).then(operation);
      pending.set(key, next);
      return next.finally(() => {
        if (pending.get(key) === next) pending.delete(key);
      });
    },
  };
}

export function createDreamOperationCoordinator(): DreamOperationCoordinator {
  const queue = createDreamOperationQueue();
  const publicDreams = new Set<string>();

  return {
    run: queue.run,
    rememberVisibility(key, visibility) {
      if (visibility === "public") publicDreams.add(key);
      else publicDreams.delete(key);
    },
    isPublic(key) {
      return publicDreams.has(key);
    },
  };
}
