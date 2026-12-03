// All sound is synthesised with WebAudio, no sound files: a two-oscillator engine whose pitch follows rpm and gear,
// tyre screech (filtered noise) while sliding, a crunch on wall scrapes, the start-light beeps and a finish fanfare.
// The context starts on the first key or click, as browsers require.
export function createAudio() {
  let ac = null;
  let master;
  let engineA;
  let engineB;
  let engineGain;
  let screechGain;
  let noise;
  let muted = false;

  function noiseBuffer() {
    const len = ac.sampleRate * 1.5;
    const buf = ac.createBuffer(1, len, ac.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    return buf;
  }

  function start() {
    if (ac) return;
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    ac = new Ctx();
    master = ac.createGain();
    master.gain.value = 0.32;
    master.connect(ac.destination);
    const lp = ac.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 900;
    engineGain = ac.createGain();
    engineGain.gain.value = 0;
    engineA = ac.createOscillator();
    engineA.type = 'sawtooth';
    engineB = ac.createOscillator();
    engineB.type = 'square';
    engineA.connect(lp);
    engineB.connect(lp);
    lp.connect(engineGain);
    engineGain.connect(master);
    engineA.start();
    engineB.start();
    noise = noiseBuffer();
    const src = ac.createBufferSource();
    src.buffer = noise;
    src.loop = true;
    const bp = ac.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 1800;
    bp.Q.value = 3;
    screechGain = ac.createGain();
    screechGain.gain.value = 0;
    src.connect(bp);
    bp.connect(screechGain);
    screechGain.connect(master);
    src.start();
  }

  function blip(freq, dur, type = 'square', vol = 0.25, when = 0) {
    if (!ac || muted) return;
    const o = ac.createOscillator();
    const g = ac.createGain();
    o.type = type;
    o.frequency.value = freq;
    const t = ac.currentTime + when;
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g);
    g.connect(master);
    o.start(t);
    o.stop(t + dur + 0.02);
  }

  return {
    start,
    toggleMute() {
      muted = !muted;
      if (master) master.gain.value = muted ? 0 : 0.32;
      return muted;
    },
    /** Called every frame with the player's car. */
    update(car, racing) {
      if (!ac) return;
      const t = ac.currentTime;
      const base = 55 + car.gear * 9;
      const f = base + car.rpm * (140 + car.gear * 12);
      engineA.frequency.setTargetAtTime(f, t, 0.03);
      engineB.frequency.setTargetAtTime(f * 0.5, t, 0.03);
      engineGain.gain.setTargetAtTime(muted ? 0 : (racing ? 0.1 + car.throttle * 0.12 : 0.08), t, 0.05);
      const slide = car.sliding || Math.abs(car.driftAngle) > 0.15 ? Math.min(0.22, 0.06 + Math.abs(car.slip) * 0.02) : 0;
      screechGain.gain.setTargetAtTime(muted ? 0 : slide, t, 0.04);
    },
    event(ev) {
      if (!ac || muted) return;
      if (ev.type === 'light') blip(440, 0.18, 'square', 0.2);
      if (ev.type === 'lights-out') blip(880, 0.45, 'square', 0.25);
      if (ev.type === 'scrape' && ev.entrant?.isPlayer) {
        const src = ac.createBufferSource();
        src.buffer = noise;
        const g = ac.createGain();
        const tt = ac.currentTime;
        g.gain.setValueAtTime(Math.min(0.5, 0.1 + ev.intensity * 0.03), tt);
        g.gain.exponentialRampToValueAtTime(0.001, tt + 0.18);
        src.connect(g);
        g.connect(master);
        src.start(tt, Math.random());
        src.stop(tt + 0.2);
      }
      if (ev.type === 'grade' && (ev.grade === 'CLEAN' || ev.grade === 'FLAT')) blip(660 + ev.streak * 80, 0.12, 'triangle', 0.18);
      if (ev.type === 'surge') {
        blip(330, 0.3, 'sawtooth', 0.15);
        blip(660, 0.4, 'sawtooth', 0.12, 0.08);
      }
      if (ev.type === 'finish' && ev.entrant?.isPlayer) [523, 659, 784, 1046].forEach((f, i) => blip(f, 0.35, 'triangle', 0.22, i * 0.14));
    },
    silence() {
      if (!ac) return;
      engineGain.gain.setTargetAtTime(0, ac.currentTime, 0.05);
      screechGain.gain.setTargetAtTime(0, ac.currentTime, 0.05);
    },
  };
}
