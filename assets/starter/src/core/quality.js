// Three levels, plus a governor that lowers the resolution first (nobody notices), then the grass, then the level.
export const LEVELS = [
  { name: '高', dpr: 2, maxPx: 3.2e6, shadow: 2048, msaa: 4, grass: 1, bloom: 1 },
  { name: '均衡', dpr: 1.5, maxPx: 1.5e6, shadow: 1536, msaa: 4, grass: 0.55, bloom: 1 },
  { name: '流畅', dpr: 1, maxPx: 0.8e6, shadow: 1024, msaa: 0, grass: 0.28, bloom: 0 },
];
const q = new URLSearchParams(location.search).get('quality');
export const quality = {
  tier: q != null ? +q : matchMedia('(pointer: coarse)').matches ? 1 : 0,
  scale: 1,
  thin: 1,
  fixed: q != null,
  hot: 0,
  cool: 0,
  get L() {
    return LEVELS[this.tier];
  },
  // ms: mean frame time of the last second. Returns true when something changed. Two slow seconds before anything happens: a single hitch is not a slow phone.
  govern(ms, target) {
    if (this.fixed) return false;
    this.hot = ms > target * 1.2 ? this.hot + 1 : 0;
    this.cool = ms < target * 0.8 ? this.cool + 1 : 0;
    if (this.hot >= 2) {
      this.hot = 0;
      if (this.scale > 0.7) this.scale = Math.max(0.65, this.scale * Math.sqrt(target / ms));
      else if (this.thin > 0.5) this.thin -= 0.25;
      else if (this.tier < 2) {
        this.tier++;
        this.scale = 1;
        this.thin = 1;
      } else return false;
      return true;
    }
    if (this.cool >= 15 && (this.thin < 1 || this.scale < 1)) {
      this.cool = 0;
      if (this.thin < 1) this.thin = Math.min(1, this.thin + 0.25);
      else this.scale = Math.min(1, this.scale + 0.1);
      return true;
    }
    return false;
  },
};
