const AudioSystem = (() => {
  let ctx = null;
  let enabled = true;
  let musicTimer = null;

  function context() {
    if (!ctx) {
      const Ctor = window.AudioContext || window.webkitAudioContext;
      if (!Ctor) return null;
      ctx = new Ctor();
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function tone(freq, duration, type, volume) {
    if (!enabled) return;
    const c = context();
    if (!c) return;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, c.currentTime);
    gain.gain.setValueAtTime(volume || 0.12, c.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + duration);
    osc.connect(gain);
    gain.connect(c.destination);
    osc.start();
    osc.stop(c.currentTime + duration);
  }

  function success() {
    tone(523, 0.1); setTimeout(() => tone(659, 0.1), 90); setTimeout(() => tone(784, 0.18), 180);
  }
  function error() {
    tone(210, 0.14, 'sawtooth', 0.07); setTimeout(() => tone(160, 0.18, 'sawtooth', 0.07), 130);
  }
  function reward() {
    [523, 659, 784, 1047].forEach((n, i) => setTimeout(() => tone(n, 0.16), i * 110));
  }
  function transition() { tone(440, 0.07, 'sine', 0.05); setTimeout(() => tone(554, 0.07, 'sine', 0.05), 70); }
  function click() { tone(760, 0.05, 'sine', 0.04); }

  function startMusic() {
    if (!enabled || musicTimer) return;
    const notes = [261, 293, 329, 349, 392, 349, 329, 293];
    let index = 0;
    const step = () => {
      if (!enabled) { musicTimer = null; return; }
      tone(notes[index % notes.length], 1.4, 'sine', 0.022);
      index += 1;
      musicTimer = setTimeout(step, 1900);
    };
    step();
  }

  function stopMusic() {
    if (musicTimer) { clearTimeout(musicTimer); musicTimer = null; }
  }

  function toggle() {
    enabled = !enabled;
    if (!enabled) stopMusic();
    return enabled;
  }

  function setEnabled(value) {
    enabled = Boolean(value);
    if (!enabled) stopMusic();
  }

  return { success, error, reward, transition, click, startMusic, stopMusic, toggle, setEnabled, isEnabled: () => enabled };
})();