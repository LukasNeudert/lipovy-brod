/* How much drawing this device can carry ("Výkon" in the settings).
   Krása (beauty) draws everything; Plynulost (smoothness) thins the effects, draws them at a lower resolution and at
   30 frames a second, and drops the soft shadows and glowing pulses that are costly to paint while the map moves.
   Automaticky watches the frame times during the first minute of play and the first opening of the world map and steps
   down to Plynulost by itself if frames come late; what it found is remembered on this device, the player can override. */
(() => {
  'use strict';
  const KEY = 'lb.perf', AUTO = 'lb.perf.auto', MAPPED = 'lb.perf.map';
  const get = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };   // private mode: nothing is remembered
  const put = (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* private mode */ } };
  let choice = ({ auto: 1, smooth: 1, beauty: 1 })[get(KEY)] ? get(KEY) : 'auto';
  let found = get(AUTO) === 'smooth' ? 'smooth' : get(AUTO) === 'beauty' ? 'beauty' : '';   // what the automatic watch concluded ('' = not yet)
  const subs = [];
  const level = () => choice === 'auto' ? (found || 'beauty') : choice;
  function apply() {
    const lite = level() === 'smooth';
    document.documentElement.classList.toggle('lite', lite);   // the CSS drops costly shadows and pulses under .lite
    for (const f of subs) try { f(lite); } catch (e) { /* one listener must not stop the others */ }
  }

  /* The watch: frame intervals while the page is in front. A frame later than 25 ms means at least one missed refresh on a
     60 Hz screen; if more than one frame in eight is that late (or the middle frame is slow), the device is struggling. */
  let watching = null;
  function watch(kind, frames) {
    if (choice !== 'auto' || found === 'smooth' || watching) return;
    if (kind === 'start' && found) return;   // the first minute was already judged on this device
    const list = [], t0 = performance.now(); let last = 0;
    watching = kind;
    const step = now => {
      if (choice !== 'auto') { watching = null; return; }
      if (last && !document.hidden) { const d = now - last; if (d < 250) list.push(d); }   // a long gap is the page sleeping, not a slow frame
      last = now;
      const early = list.length >= 240 && list.length % 60 === 0 && list.filter(d => d > 25).length > list.length * .25;   // clearly struggling: no need to wait the whole minute
      if (!early && list.length < frames && now - t0 < 70000) { requestAnimationFrame(step); return; }
      watching = null;
      if (!early && list.length < frames * .5) return;   // too little seen (the page was mostly hidden): judge another time
      const late = list.filter(d => d > 25).length / list.length, mid = list.slice().sort((a, b) => a - b)[Math.floor(list.length / 2)];
      if (late > .125 || mid > 20) { found = 'smooth'; put(AUTO, found); apply(); }
      else if (kind === 'start' && !found) { found = 'beauty'; put(AUTO, found); }
      if (kind === 'map') put(MAPPED, '1');
    };
    requestAnimationFrame(step);
  }
  apply();
  setTimeout(() => watch('start', 1800), 4000);   // after the first pictures are in: about the first minute of play

  window.VillagePerf = {
    get choice() { return choice; },
    get lite() { return level() === 'smooth'; },
    get found() { return found; },
    set(c) { if (!({ auto: 1, smooth: 1, beauty: 1 })[c]) return; choice = c; put(KEY, c); apply(); },
    on(f) { subs.push(f); },
    /* the world map was opened: the first time on this device, it is watched as well (the heaviest screen) */
    map() { if (!get(MAPPED)) setTimeout(() => watch('map', 360), 1200); }
  };
})();
