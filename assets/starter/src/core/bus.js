const on = new Map();
export const bus = {
  on(k, f) {
    (on.get(k) ?? on.set(k, []).get(k)).push(f);
  },
  emit(k, v) {
    for (const f of on.get(k) ?? []) f(v ?? {});
  },
};
