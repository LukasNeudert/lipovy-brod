/* Sound made in the browser itself (no sound files): a quiet background for each settlement and short sounds for
   what the player does. It starts with the first tap (browsers do not allow sound before that) and can be turned off
   in the menu; the choice is remembered on the device. */
(() => {
  'use strict';
  const KEY = 'village.sound', AC = window.AudioContext || window.webkitAudioContext;
  let on = true; try { on = localStorage.getItem(KEY) !== 'off'; } catch {}
  let ctx = null, master = null, bed = null, noiseBuf = null, timers = [];
  const town = window.TOWN || 'home', rnd = (a, b) => a + Math.random() * (b - a);

  function noise() {
    if (noiseBuf) return noiseBuf;
    const n = ctx.sampleRate * 3, b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0);
    let last = 0;
    for (let i = 0; i < n; i++) { const w = Math.random() * 2 - 1; last = (last + .04 * w) / 1.04; d[i] = last * 6 + w * .08; }   // soft brownish noise
    return noiseBuf = b;
  }
  /* a looping band of noise: wind, river, surf; `swell` makes it breathe like waves */
  function layer(freq, q, gain, swell, type = 'bandpass') {
    const src = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    src.buffer = noise(); src.loop = true; src.playbackRate.value = rnd(.9, 1.1);
    f.type = type; f.frequency.value = freq; f.Q.value = q; g.gain.value = gain;
    src.connect(f); f.connect(g); g.connect(bed);
    if (swell) { const lfo = ctx.createOscillator(), lg = ctx.createGain(); lfo.frequency.value = swell; lg.gain.value = gain * .75; lfo.connect(lg); lg.connect(g.gain); lfo.start(); }
    src.start();
  }
  /* one voice: a tone that glides from f0 to f1 and fades */
  function tone(f0, f1, dur, gain, type = 'sine', when = 0, dest = master) {
    const t = ctx.currentTime + when, o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(gain, t + Math.min(.02, dur / 4)); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    o.connect(g); g.connect(dest); o.start(t); o.stop(t + dur + .05);
  }
  function knock(freq, gain, when = 0) {   // a short burst of filtered noise: hammer, drum, footstep
    const t = ctx.currentTime + when, src = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    src.buffer = noise(); f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = 6;
    g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(.0001, t + .12);
    src.connect(f); f.connect(g); g.connect(master); src.start(t, rnd(0, 2), .15);
  }
  const night = () => { const m = (location.search.match(/[?&]time=(day|night)/) || [])[1]; return m ? m === 'night' : (Date.now() % (12 * 60000)) / (12 * 60000) > .62; };
  const life = {
    bird() { const f = rnd(2400, 3600); for (let i = 0; i < Math.floor(rnd(2, 5)); i++) tone(f * rnd(.9, 1.15), f * rnd(1.1, 1.5), .09, .035, 'sine', i * .13, bed); },
    gull() { for (let i = 0; i < Math.floor(rnd(2, 4)); i++) tone(rnd(1500, 1800), rnd(800, 1000), .38, .03, 'triangle', i * .45, bed); },
    cricket() { for (let i = 0; i < 6; i++) tone(4300, 4200, .04, .012, 'sine', i * .07, bed); },
    bell() { [392, 784, 1176].forEach((f, i) => tone(f, f * .995, 2.4, .02 / (i + 1), 'sine', 0, bed)); },   // a far-off cowbell or chapel bell
    owl() { tone(420, 380, .35, .03, 'sine', 0, bed); tone(400, 350, .5, .03, 'sine', .45, bed); }
  };
  function ambience() {
    bed = ctx.createGain(); bed.gain.value = .55; bed.connect(master);
    if (town === 'delta') { layer(380, .6, .3, .09, 'lowpass'); layer(2000, .8, .08, .13); }   // a slow river meeting the surf, wind in the reeds
    else if (town === 'port') { layer(420, .6, .5, .11, 'lowpass'); layer(1800, .8, .1, .17); }            // surf
    else if (town === 'mount') { layer(300, .7, .32, .07, 'lowpass'); layer(2600, .6, .11, 0); }      // wind in the valley, the waterfall
    else { layer(350, .7, .2, .06, 'lowpass'); layer(2200, .7, .09, 0); }                               // a light wind, the river and the weir
    const loop = () => {
      if (!ctx || ctx.state !== 'running') return;
      const n = night(), pick = n ? (Math.random() < .75 ? 'cricket' : 'owl') : town === 'port' ? (Math.random() < .7 ? 'gull' : 'bird') : (Math.random() < .12 ? 'bell' : 'bird');
      life[pick]();
    };
    timers.push(setInterval(() => { if (Math.random() < .5) loop(); }, 2600));
  }
  const fx = {
    tick() { knock(2400, .05); },
    build() { [0, .16, .32].forEach(w => { knock(1500, .28, w); tone(190, 120, .09, .1, 'triangle', w); }); },
    done() { [523, 659, 784, 1047].forEach((f, i) => { tone(f, f, 1.6, .09, 'sine', i * .09); tone(f * 2.01, f * 2, 1.1, .025, 'sine', i * .09); }); },
    coin() { tone(1900, 1850, .22, .09, 'sine'); tone(2550, 2500, .3, .08, 'sine', .07); },
    horn() { tone(147, 147, .9, .12, 'sawtooth'); tone(220, 220, .9, .06, 'sawtooth', .05); },
    drum() { knock(160, .5); knock(160, .35, .18); },
    study() { tone(660, 990, .35, .06, 'triangle'); tone(990, 1320, .4, .05, 'triangle', .12); }
  };

  function start() {
    if (ctx || !on || !AC) return;
    ctx = new AC(); master = ctx.createGain(); master.gain.value = .5; master.connect(ctx.destination);
    ambience();
  }
  function stop() { timers.forEach(clearInterval); timers = []; if (ctx) { ctx.close().catch(() => {}); ctx = null; master = bed = noiseBuf = null; } }
  window.addEventListener('pointerdown', () => { start(); if (ctx && ctx.state === 'suspended') ctx.resume(); }, { capture: true });
  document.addEventListener('visibilitychange', () => { if (!ctx) return; if (document.hidden) ctx.suspend(); else if (on) ctx.resume(); });
  document.addEventListener('click', e => { if (e.target.closest('button,a')) api.play('tick'); }, true);

  const api = window.VillageSound = {
    get on() { return on; },
    get state() { return ctx ? ctx.state : 'off'; },
    play(name) { if (on && ctx && ctx.state === 'running' && fx[name]) { try { fx[name](); } catch (err) { console.warn('sound', name, err); } } },
    toggle() { on = !on; try { localStorage.setItem(KEY, on ? 'on' : 'off'); } catch {} if (on) start(); else stop(); return on; }
  };
})();
