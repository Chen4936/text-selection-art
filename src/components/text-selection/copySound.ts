/** A short synthesized Ctrl-down / C-down / key-release chord. No audio downloads. */
export function createCopySound(enabled: boolean, volume: number) {
  let context: AudioContext | null = null;
  let noise: AudioBuffer | null = null;
  let disposed = false;
  const unlock = () => {
    if (!enabled || disposed) return;
    try {
      context ??= new AudioContext();
      if (!noise) {
        noise = context.createBuffer(1, Math.ceil(context.sampleRate * 0.06), context.sampleRate);
        const data = noise.getChannelData(0);
        for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
      }
      if (context.state === 'suspended') void context.resume().catch(() => {});
    } catch { /* Visual playback continues when audio is unavailable. */ }
  };
  // Attempt autoplay when browser/site policy allows it; gestures remain a fallback.
  unlock();
  window.addEventListener('pointerdown', unlock);
  window.addEventListener('keydown', unlock);
  return {
    play() {
      if (!enabled || disposed || !context || context.state !== 'running' || !noise) return;
      const audio = context;
      for (const [delay, strength, pitch] of [[0, 0.7, 1500], [0.037, 1, 2200], [0.095, 0.35, 2800]]) {
        const source = audio.createBufferSource();
        const filter = audio.createBiquadFilter();
        const gain = audio.createGain();
        source.buffer = noise;
        filter.type = 'bandpass'; filter.frequency.value = pitch; filter.Q.value = 0.75;
        const start = audio.currentTime + delay;
        gain.gain.setValueAtTime(0, start);
        gain.gain.linearRampToValueAtTime(Math.max(0, Math.min(1, volume)) * strength, start + 0.0015);
        gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.043);
        source.connect(filter); filter.connect(gain); gain.connect(audio.destination);
        source.onended = () => { source.disconnect(); filter.disconnect(); gain.disconnect(); };
        source.start(start); source.stop(start + 0.055);
      }
    },
    dispose() {
      disposed = true;
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
      if (context && context.state !== 'closed') void context.close().catch(() => {});
      context = null; noise = null;
    },
  };
}
