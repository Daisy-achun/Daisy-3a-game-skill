// Work that may wait until the title stands. add(name, run, prio): run() does at most ~12 ms, or returns a generator that yields between slices.
// prio 1 = needed for the first step the player takes, 5 = far away or indoors. In tests everything is finished before __ready, so no picture shows half a world.
export const jobs = {
  list: [],
  times: {},
  add(name, run, prio = 5) {
    this.list.push({ name, run, prio });
    this.list.sort((a, b) => a.prio - b.prio);
  },
  left(max = 9) {
    return this.list.filter(j => j.prio <= max).length;
  },
  step() {
    const j = this.list[0],
      t = performance.now();
    let done = true;
    try {
      if (!j.it) {
        const r = j.run();
        if (r?.next) {
          j.it = r;
          done = false;
        }
      } else done = !!j.it.next().done;
    } catch (e) {
      console.error('job ' + j.name, e);
      window.__err ??= `job ${j.name}: ${e.stack}`;
    }
    if (done) this.list.splice(this.list.indexOf(j), 1);
    this.times[j.name] = (this.times[j.name] ?? 0) + performance.now() - t;
  },
  tick(ms) {
    const t = performance.now();
    while (this.list.length && performance.now() - t < ms) this.step();
  },
  flush() {
    while (this.list.length) this.step();
  },
};
