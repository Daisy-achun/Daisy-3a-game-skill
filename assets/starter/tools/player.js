// The scripted player that lives inside the page. It sees what a person sees and uses the same stick and button (a button held down does not jump twice: let go first). Give it the new game's goals.
export function player(seed) {
  const c = __ctx;
  let s = seed * 9973 + 7;
  const rnd = () => (s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
  let look = 0,
    wait = 1;
  window.__script = () => {
    const h = c.hero,
      l = c.play.round?.lights[0];
    if (!l) return {};
    const e = Math.atan2(-(l.x - h.pos.x), -(l.z - h.pos.z)) - c.cam.yaw,
      a = Math.atan2(Math.sin(e), Math.cos(e)),
      d = Math.hypot(l.x - h.pos.x, l.z - h.pos.z);
    wait -= 1 / 60;
    if (wait < 0) {
      look = Math.abs(a) > 0.5 ? a * 1.6 : (rnd() - 0.5) * 0.8;
      wait = 0.5 + rnd();
    }
    return {
      x: -Math.sin(a),
      y: Math.cos(a),
      look: wait > 0.35 ? look : 0,
      jump: (l.up && d < 3.4 && (h.grounded ? c.frame % 12 < 6 : h.vel.y > 0)) || (h.mode !== 'ground' && d > 4 && h.since < 1.1),
    };
  };
}
