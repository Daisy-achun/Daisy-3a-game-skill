// The scripted player that lives inside the page. It sees what a person sees and uses the same stick and button: walk to the nearest dark lamp, hold, let go when the filament is white, now and then too early or too late.
export function player(seed) {
  const c = __ctx;
  let s = seed * 9973 + 7,
    look = 0,
    wait = 1,
    aim = 0.9,
    id = -1,
    rest = 0;
  const rnd = () => (s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
  window.__script = () => {
    const h = c.hero,
      R = c.play.round;
    if (!R || c.phase !== 'play') return {};
    wait -= 1 / 60;
    if (wait < 0) {
      look = (rnd() - 0.5) * 1.4;
      wait = 1.2 + rnd() * 2;
    }
    const g = wait > 0.9 && wait < 1.5 ? look : 0;
    if (R.cur) {
      if (R.cur.id !== id) {
        id = R.cur.id;
        aim = rnd() < 0.06 ? 0.6 : rnd() < 0.05 ? 2 : 0.8 + rnd() * 0.17;
      }
      rest = 0.25;
      return { act: R.c < aim };
    }
    id = -1;
    rest -= 1 / 60;
    const l = R.next(h.pos);
    if (!l) return {};
    const w = c.world.way(h.pos, l),
      d = Math.hypot(l.x - h.pos.x, l.z - h.pos.z);
    if (d < 1.55) return { act: rest < 0 && !R.stun, look: g };
    const a = Math.atan2(-(w.x - h.pos.x), -(w.z - h.pos.z)) - c.cam.yaw;
    return { x: -Math.sin(a), y: Math.cos(a), look: g };
  };
}
