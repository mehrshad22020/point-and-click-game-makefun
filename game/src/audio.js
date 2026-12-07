// The Lantern Keeper — tiny WebAudio blips, no audio files.
// The context is created lazily on the first user gesture; every call is
// wrapped so a browser without audio never breaks the game.

export function createAudio() {
  let ctx = null;

  function ensure() {
    if (ctx) return ctx;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    } catch {
      ctx = null;
    }
    return ctx;
  }

  function blip(freq, at, dur, vol = 0.08) {
    const c = ensure();
    if (!c) return;
    try {
      const osc = c.createOscillator();
      const gain = c.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0, c.currentTime + at);
      gain.gain.linearRampToValueAtTime(vol, c.currentTime + at + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + at + dur);
      osc.connect(gain);
      gain.connect(c.destination);
      osc.start(c.currentTime + at);
      osc.stop(c.currentTime + at + dur + 0.05);
    } catch {
      // Silence is fine; the game never depends on sound.
    }
  }

  return {
    pickup() {
      blip(880, 0, 0.18);
      blip(1318, 0.09, 0.22);
    },
    use() {
      blip(180, 0, 0.16, 0.12);
      blip(120, 0.05, 0.18, 0.1);
    },
    win() {
      blip(523, 0, 0.25);
      blip(659, 0.14, 0.25);
      blip(784, 0.28, 0.25);
      blip(1046, 0.42, 0.5);
    },
  };
}
