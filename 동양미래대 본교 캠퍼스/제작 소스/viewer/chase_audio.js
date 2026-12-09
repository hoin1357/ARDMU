// One voice follows the chaser. Start synchronously inside the activation gesture.
export function createChaseAudio() {
  let music = null;
  let context = null;
  let gain = null;
  let balance = null;
  let running = false;
  let muted = false;
  let volume = 0;
  let pan = 0;
  let voiceCreated = false;

  function prepare() {
    if (music) return;
    const asset = document.getElementById('chase-song');
    const embedded = asset?.textContent.trim();
    const source = asset?.dataset.src || (embedded && 'data:audio/mpeg;base64,' + embedded);
    if (!source) return;
    music = new Audio();
    music.loop = true;
    music.preload = 'auto';
    music.src = source;
  }

  function createVoice() {
    prepare();
    if (!music) throw new Error('추격 음악이 포함되지 않았습니다.');
    if (voiceCreated) return;
    voiceCreated = true;
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return;
    try {
      context = new AudioContext();
      gain = context.createGain();
      if (context.createStereoPanner) {
        balance = context.createStereoPanner();
        gain.connect(balance);
        balance.connect(context.destination);
      } else {
        gain.connect(context.destination);
      }
      // Attach the element only after a complete output path exists.
      context.createMediaElementSource(music).connect(gain);
    } catch {
      // Browsers without a usable Web Audio device can still play a media element.
      if (context) void context.close().catch(() => {});
      context = gain = balance = null;
    }
  }

  function setLevels(immediate = false) {
    if (!music) return;
    const level = muted ? 0 : volume;
    if (gain) {
      const now = context.currentTime;
      if (immediate) gain.gain.setValueAtTime(level, now);
      else gain.gain.setTargetAtTime(level, now, 0.09);
      if (balance) balance.pan.setTargetAtTime(pan, now, 0.12);
    } else {
      music.volume = level;
      music.muted = muted;
    }
  }

  function setDistance(metres, stereoPan = 0) {
    const distance = Number.isFinite(metres) ? Math.max(0, metres) : Infinity;
    const nextVolume = Math.max(0.025, 0.9 / (1 + (Math.max(0, distance - 1.4) / 8) ** 1.35));
    const nextPan = Math.max(-0.85, Math.min(0.85, stereoPan || 0));
    if (Math.abs(nextVolume - volume) < 0.0005 && Math.abs(nextPan - pan) < 0.002) return;
    volume = nextVolume;
    pan = nextPan;
    setLevels();
  }

  function play() {
    if (!running || document.hidden) return;
    if (context && context.state !== 'running') void context.resume().catch(() => {});
    void music.play().catch(() => {});
  }

  function visibilityChanged() {
    if (!running) return;
    if (document.hidden) music.pause();
    else play();
  }
  prepare();
  document.addEventListener('visibilitychange', visibilityChanged);

  return {
    start(metres = 8) {
      createVoice();
      running = true;
      music.pause();
      music.currentTime = 0;
      setDistance(metres);
      setLevels(true);
      play();
    },
    setDistance,
    setMuted(value) {
      muted = Boolean(value);
      setLevels(true);
    },
    stop() {
      running = false;
      if (!music) return;
      music.pause();
      music.currentTime = 0;
    },
    dispose() {
      running = false;
      document.removeEventListener('visibilitychange', visibilityChanged);
      if (music) {
        music.pause();
        music.removeAttribute('src');
        music.load();
        music = null;
      }
      if (context) void context.close().catch(() => {});
      context = gain = balance = null;
    },
  };
}
