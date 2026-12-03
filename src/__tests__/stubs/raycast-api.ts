const store = new Map<string, string>();

export const environment = {
  supportPath: "/tmp/raycast-ai-translator-tests",
};

export const LocalStorage = {
  getItem: async (key: string) => store.get(key) ?? null,
  setItem: async (key: string, value: string) => {
    store.set(key, value);
  },
};

export function resetRaycastStub() {
  store.clear();
  environment.supportPath = "/tmp/raycast-ai-translator-tests";
}
