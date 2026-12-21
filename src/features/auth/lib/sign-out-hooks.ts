type SignOutHook = () => Promise<void> | void;

const hooks = new Set<SignOutHook>();

export function registerSignOutHook(hook: SignOutHook): () => void {
  hooks.add(hook);
  return () => {
    hooks.delete(hook);
  };
}

export async function runSignOutHooks(): Promise<void> {
  for (const hook of Array.from(hooks)) {
    try {
      await hook();
    } catch {
      // Sign-out must still complete locally even if a cleanup hook fails.
    }
  }
}
