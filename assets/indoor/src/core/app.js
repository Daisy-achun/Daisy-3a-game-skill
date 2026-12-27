// Boot, frame order, and window.__g: the handle by which tests, screenshots, bots and the trailer drive the game. Keep that handle working from the first day.
import * as THREE from 'three';
import { U, env } from './env.js';
import { quality, LEVELS } from './quality.js';
import { input } from './input.js';
import { jobs } from './jobs.js';
import { bus } from './bus.js';
import { Post } from './post.js';
const qs = new URLSearchParams(location.search),
  DBG = qs.has('dbg');
export async function boot(mods) {
  const canvas = document.getElementById('view'),
    el = document.getElementById('boot'),
    bar = el.querySelector('i'),
    msg = document.getElementById('bootmsg'),
    fail = e => {
      console.error(e);
      window.__err ??= String(e?.stack ?? e);
      msg.textContent = '没能启动：' + (e?.message ?? e);
    },
    step = async (k, t) => {
      bar.style.transform = `scaleX(${k})`;
      if (t) msg.textContent = t;
      await new Promise(r => setTimeout(r));
    };
  try {
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.NoToneMapping;
    renderer.setPixelRatio(1);
    const scene = new THREE.Scene(),
      camera = new THREE.PerspectiveCamera(50, 2, 0.1, 2400),
      post = new Post(renderer),
      sun = new THREE.DirectionalLight(0xffffff, 1),
      hemi = new THREE.HemisphereLight(0xffffff, 0xffffff, 1);
    sun.castShadow = true;
    Object.assign(sun.shadow.camera, { near: 1, far: 220 });
    sun.shadow.normalBias = 0.07;
    sun.shadow.bias = -0.0004;
    scene.add(sun, sun.target, hemi);
    const ctx = (window.__ctx = {
      THREE,
      scene,
      camera,
      renderer,
      post,
      U,
      env,
      quality,
      input,
      jobs,
      bus,
      mods: {},
      time: 0,
      frame: 0,
      phase: 'title',
      flags: {},
      dbg: DBG,
      hero: { pos: new THREE.Vector3(), vel: new THREE.Vector3(), yaw: 0, speed: 0, grounded: true, mode: 'ground', impact: 0 },
      cam: { yaw: 0, pitch: -0.16, free: null },
      shadow: {
        half: 44,
        focus: v => {
          camera.getWorldDirection(v).multiplyScalar(6).add(camera.position);
          v.y = 0;
          v.clampLength(0, 8);
        },
      },
    }); // half: metres covered around the focus, everything outside counts as lit. focus(v): where, default the hero. A closed building must fit inside it
    const resize = () => {
      const w = innerWidth,
        h = innerHeight,
        L = quality.L;
      let d = Math.min(devicePixelRatio || 1, L.dpr);
      d *= Math.min(1, Math.sqrt(L.maxPx / (w * h * d * d))) * quality.scale;
      renderer.setSize(Math.round(w * d), Math.round(h * d), false);
      post.resize(Math.round(w * d), Math.round(h * d), L);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      if (sun.shadow.mapSize.x !== L.shadow) {
        sun.shadow.mapSize.set(L.shadow, L.shadow);
        sun.shadow.map?.dispose();
        sun.shadow.map = null;
      }
      for (const m of mods) m.quality?.(ctx, L);
    };
    for (let i = 0; i < mods.length; i++) {
      const m = mods[i],
        t = performance.now();
      ctx.mods[m.name] = m;
      await step(0.1 + (0.6 * i) / mods.length, m.say);
      await m.init?.(ctx);
      jobs.times['init ' + m.name] = performance.now() - t;
    }
    resize();
    addEventListener('resize', resize);
    input.init(canvas);
    const f = new THREE.Vector3(),
      update = dt => {
        ctx.time += dt;
        ctx.frame++;
        U.time.value = ctx.time;
        input.begin(dt, ctx.time);
        env.update(dt);
        for (const m of mods) m.update?.(ctx, dt);
        U.heroPos.value.copy(ctx.hero.pos);
        const c = ctx.cam.free;
        if (c) {
          camera.position.set(...c.pos);
          camera.lookAt(...c.at);
          camera.fov = c.fov ?? 50;
          camera.updateProjectionMatrix();
        }
        camera.updateMatrixWorld();
        for (const m of mods) m.late?.(ctx, dt);
        const Q = ctx.shadow,
          sc = sun.shadow.camera;
        if (Q.focus) Q.focus(f);
        else if (c) camera.getWorldDirection(f).multiplyScalar(18).add(camera.position);
        else f.copy(ctx.hero.pos);
        if (sc.right !== Q.half) {
          sc.left = sc.bottom = -Q.half;
          sc.right = sc.top = Q.half;
          sc.updateProjectionMatrix();
        }
        const g = (Q.half * 2) / sun.shadow.mapSize.x;
        f.set(Math.round(f.x / g) * g, Math.round(f.y / g) * g, Math.round(f.z / g) * g);
        sun.target.position.copy(f);
        sun.position.copy(U.sunDir.value).multiplyScalar(110).add(f);
        sun.color.copy(U.sunCol.value); // the shadow map moves in whole texels, or edges crawl
        hemi.color.copy(U.zen.value).lerp(U.hor.value, 0.45);
        hemi.groundColor.copy(U.hor.value).multiplyScalar(0.32);
        hemi.intensity = 2.1 * U.amb.value;
        input.end();
      };
    const draw = () => post.render(scene, camera);
    window.__g = {
      ctx,
      LEVELS,
      update,
      draw,
      sim(sec, fn = null, hz = 60) {
        if (fn) input.script = fn;
        for (let i = 0, n = Math.round(sec * hz); i < n; i++) update(1 / hz);
        if (fn) input.script = null;
      },
      png(type = 'image/png', q) {
        draw();
        return canvas.toDataURL(type, q);
      },
      hour(h) {
        env.hour = h;
        env.update(0);
      },
      cam(pos, at, fov) {
        ctx.cam.free = pos ? { pos, at, fov } : null;
      },
      info: () => ({ calls: post.calls, tris: post.tris, px: [canvas.width, canvas.height], tier: quality.tier, err: window.__err ?? null }),
    };
    if (DBG) jobs.flush();
    update(1 / 60);
    await step(0.85, '正在点亮');
    await renderer.compileAsync(scene, camera);
    draw();
    await step(1);
    el.classList.add('gone');
    setTimeout(() => el.remove(), 900);
    window.__times = { ready: Math.round(performance.now()), jobs: jobs.times };
    window.__ready = true;
    bus.emit('ready');
    if (DBG) return; // tests step by hand
    let last = performance.now(),
      acc = 0,
      n = 0;
    renderer.setAnimationLoop(now => {
      const raw = now - last;
      last = now;
      if (document.hidden) return;
      try {
        update(Math.min(0.05, raw / 1000));
        jobs.tick(ctx.phase === 'title' ? 12 : 4);
        draw();
      } catch (e) {
        fail(e);
        renderer.setAnimationLoop(null);
      }
      if (raw < 400) {
        acc += raw;
        n++;
      }
      if (acc > 1000) {
        ctx.ms = acc / n;
        acc = n = 0;
        if (ctx.time > 5 && !jobs.left() && quality.govern(ctx.ms, input.touch ? 33 : 17)) resize();
      }
    });
  } catch (e) {
    fail(e);
  }
}
