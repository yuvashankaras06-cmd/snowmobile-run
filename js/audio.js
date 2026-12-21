const MELODY = [
  659.25, 0, 783.99, 0, 987.77, 0, 783.99, 0,
  659.25, 0, 523.25, 0, 587.33, 0, 783.99, 0,
];
const BASS_ROOTS = [110, 130.81, 146.83, 98];
// Manages background music and sound effects for the game.
export class AudioEngine {
  constructor({
    musicEnabled = true,
    effectsEnabled = true,
    musicVolume = 0.78,
    effectsVolume = 0.86,
    muted = false,
  } = {}) {
    this.musicEnabled = musicEnabled;
    this.effectsEnabled = effectsEnabled;
    this.musicVolume = this.clampVolume(musicVolume);
    this.effectsVolume = this.clampVolume(effectsVolume);
    this.muted = muted;
    this.context = null;
    this.masterGain = null;
    this.compressor = null;
    this.musicGain = null;
    this.effectsGain = null;
    this.engineGain = null;
    this.engineFilter = null;
    this.engineOscillators = [];
    this.musicTimer = null;
    this.musicStep = 0;
    this.musicBar = 0;
    this.musicNextStepTime = 0;
    this.wasAccelerating = false;
    this.wasBraking = false;
    this.lastEngineControlTime = 0;
    this.lastEngineSpeed = 0;
    this.unavailable = false;
  }
// Keeps audio volume within the allowed range.
  clampVolume(volume) {
    return Math.max(0, Math.min(1, Number.isFinite(volume) ? volume : 0));
  }

  unlock() {
    if (this.unavailable) return false;
    if (!this.context) {
      const Context = window.AudioContext || window.webkitAudioContext;
      if (!Context) {
        console.warn("Web Audio is unavailable; the game will continue without sound.");
        this.unavailable = true;
        return false;
      }

      try {
        this.context = new Context();
        this.createAudioGraph();
      } catch (error) {
        console.warn("Could not initialize game audio.", error);
        this.unavailable = true;
        return false;
      }
    }

    if (this.context.state === "suspended") {
      this.context.resume().catch((error) => console.warn("Could not resume game audio.", error));
    }
    this.syncLevels();
    this.startMusic();
    return true;
  }

  createAudioGraph() {
    const context = this.context;
    this.masterGain = context.createGain();
    this.compressor = context.createDynamicsCompressor();
    this.compressor.threshold.value = -13;
    this.compressor.knee.value = 4;
    this.compressor.ratio.value = 8;
    this.compressor.attack.value = 0.003;
    this.compressor.release.value = 0.16;
    this.musicGain = context.createGain();
    this.effectsGain = context.createGain();
    this.musicGain.connect(this.masterGain);
    this.effectsGain.connect(this.masterGain);
    this.masterGain.connect(this.compressor);
    this.compressor.connect(context.destination);

    this.engineFilter = context.createBiquadFilter();
    this.engineFilter.type = "lowpass";
    this.engineFilter.frequency.value = 820;
    this.engineGain = context.createGain();
    this.engineGain.gain.value = 0.0001;
    this.engineFilter.connect(this.engineGain);
    this.engineGain.connect(this.effectsGain);

    for (const [type, multiplier, detune, volume] of [
      ["sawtooth", 1, 0, 0.76],
      ["triangle", 2.01, -7, 0.48],
    ]) {
      const oscillator = context.createOscillator();
      const voiceGain = context.createGain();
      oscillator.type = type;
      oscillator.frequency.value = 58 * multiplier;
      oscillator.detune.value = detune;
      voiceGain.gain.value = volume;
      oscillator.connect(voiceGain);
      voiceGain.connect(this.engineFilter);
      oscillator.start();
      this.engineOscillators.push({ oscillator, multiplier });
    }
    this.syncLevels();
  }

  syncLevels() {
    if (!this.context) return;
    const now = this.context.currentTime;
    this.masterGain.gain.setTargetAtTime(this.muted ? 0 : 0.82, now, 0.08);
    this.musicGain.gain.setTargetAtTime(this.musicEnabled ? this.musicVolume : 0, now, 0.12);
    this.effectsGain.gain.setTargetAtTime(this.effectsEnabled ? this.effectsVolume : 0, now, 0.07);
  }
// Starts the background music during gameplay.
  startMusic() {
    if (!this.context || !this.musicEnabled || this.musicVolume === 0 || this.muted) return;
    if (this.musicTimer !== null) return;

    this.musicNextStepTime = this.context.currentTime + 0.05;
    this.musicTimer = window.setInterval(() => {
      if (!this.context || !this.musicEnabled || this.musicVolume === 0 || this.muted) {
        this.stopMusic();
        return;
      }
      let scheduledSteps = 0;
      const scheduleUntil = this.context.currentTime + 0.12;
      while (this.musicNextStepTime <= scheduleUntil && scheduledSteps < 8) {
        this.scheduleMusicStep(this.musicNextStepTime);
        this.musicNextStepTime += 0.125;
        scheduledSteps += 1;
      }
    }, 25);
  }

  scheduleMusicStep(time) {
    const step = this.musicStep;
    if (step === 0) this.musicBar += 1;
    const note = MELODY[step];
    if (note > 0) this.playTone(note, 0.19, 0.09, "triangle", note * 1.006, this.musicGain, time);

    if (step % 4 === 0) {
      const beat = step / 4;
      const root = BASS_ROOTS[(this.musicBar - 1) % BASS_ROOTS.length];
      this.playTone(root, 0.4, 0.12, "triangle", root * 0.94, this.musicGain, time);
      if (beat % 2 === 0) {
        this.playTone(96, 0.18, 0.17, "sine", 43, this.musicGain, time);
      } else {
        this.playNoise(0.15, 0.095, "bandpass", 2200, 900, this.musicGain, time);
      }
    }

    if (step === 2 || step === 6 || step === 10 || step === 14) {
      this.playNoise(0.055, 0.035, "highpass", 4500, 3300, this.musicGain, time);
    }
    this.musicStep = (step + 1) % MELODY.length;
  }

  stopMusic() {
    if (this.musicTimer !== null) {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }

  setMusicEnabled(enabled) {
    this.musicEnabled = enabled;
    this.syncLevels();
    if (enabled) this.startMusic();
    else this.stopMusic();
  }

  setMusicVolume(volume) {
    this.musicVolume = this.clampVolume(volume);
    this.syncLevels();
    if (this.musicVolume > 0) this.startMusic();
    else this.stopMusic();
  }

  setEffectsEnabled(enabled) {
    this.effectsEnabled = enabled;
    this.syncLevels();
    if (!enabled || this.effectsVolume === 0) this.stopEngine();
  }

  setEffectsVolume(volume) {
    this.effectsVolume = this.clampVolume(volume);
    this.syncLevels();
    if (this.effectsVolume === 0) this.stopEngine();
  }

  setMuted(muted) {
    this.muted = muted;
    this.syncLevels();
    if (muted) {
      this.stopMusic();
      this.stopEngine();
    } else {
      this.unlock();
    }
  }

  toggleMuted() {
    this.setMuted(!this.muted);
    return this.muted;
  }

  playNoise(duration, volume, filterType, startFrequency, endFrequency, destination, startTime = null) {
    if (!this.context || !destination) return;
    const context = this.context;
    const start = Math.max(startTime ?? context.currentTime, context.currentTime);
    const buffer = context.createBuffer(1, Math.ceil(context.sampleRate * duration), context.sampleRate);
    const samples = buffer.getChannelData(0);
    for (let index = 0; index < samples.length; index += 1) {
      samples[index] = (Math.random() * 2 - 1) * (1 - index / samples.length);
    }

    const source = context.createBufferSource();
    const filter = context.createBiquadFilter();
    const gain = context.createGain();
    source.buffer = buffer;
    filter.type = filterType;
    filter.frequency.setValueAtTime(startFrequency, start);
    if (endFrequency !== startFrequency) {
      filter.frequency.exponentialRampToValueAtTime(Math.max(25, endFrequency), start + duration);
    }
    gain.gain.setValueAtTime(Math.max(0.0001, volume), start);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(destination);
    source.start(start);
    source.stop(start + duration);
  }

  playTone(frequency, duration, volume, type, endFrequency, destination, startTime = null) {
    if (!this.context || !destination) return;
    const context = this.context;
    const start = Math.max(startTime ?? context.currentTime, context.currentTime);
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, start);
    if (endFrequency !== frequency) {
      oscillator.frequency.exponentialRampToValueAtTime(Math.max(25, endFrequency), start + duration);
    }
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, volume), start + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    oscillator.connect(gain);
    gain.connect(destination);
    oscillator.start(start);
    oscillator.stop(start + duration + 0.02);
  }

  playCountdown(count) {
    if (!this.context || !this.effectsEnabled || this.effectsVolume === 0 || this.muted) return;
    const notes = { 3: 440, 2: 554.37, 1: 659.25 };
    if (notes[count]) this.playTone(notes[count], 0.16, 0.11, "triangle", notes[count], this.effectsGain);
  }

  playRaceStart() {
    if (!this.context || !this.effectsEnabled || this.effectsVolume === 0 || this.muted) return;
    this.playTone(587.33, 0.22, 0.12, "triangle", 783.99, this.effectsGain);
    this.playTone(783.99, 0.26, 0.13, "sine", 1046.5, this.effectsGain, this.context.currentTime + 0.09);
  }

  playAcceleration() {
    if (!this.context || !this.effectsEnabled || this.effectsVolume === 0 || this.muted) return;
    this.playTone(126, 0.32, 0.085, "sawtooth", 335, this.effectsGain);
  }

  playBrake() {
    if (!this.context || !this.effectsEnabled || this.effectsVolume === 0 || this.muted) return;
    this.playTone(330, 0.3, 0.09, "sawtooth", 82, this.effectsGain);
    this.playNoise(0.22, 0.075, "highpass", 1900, 620, this.effectsGain);
  }

  updateEngine(speed, accelerating, braking) {
    if (!this.context || !this.engineGain || !this.effectsEnabled || this.effectsVolume === 0 || this.muted) return;
    const now = this.context.currentTime;
    const throttleChanged = accelerating !== this.wasAccelerating;
    const brakeChanged = braking !== this.wasBraking;
    if (brakeChanged && braking) this.playBrake();
    if (now - this.lastEngineControlTime < 0.07
      && !throttleChanged
      && !brakeChanged
      && Math.abs(speed - this.lastEngineSpeed) < 5) return;

    const speedRatio = Math.max(0, Math.min(1, (speed - 110) / 540));
    const baseFrequency = 54 + speedRatio * 102 + (accelerating ? 23 : 0) - (braking ? 19 : 0);
    for (const voice of this.engineOscillators) {
      voice.oscillator.frequency.setTargetAtTime(baseFrequency * voice.multiplier, now, braking ? 0.045 : 0.08);
    }
    this.engineFilter.frequency.setTargetAtTime(
      760 + speedRatio * 1260 + (accelerating ? 260 : 0) - (braking ? 250 : 0),
      now,
      0.08,
    );
    const engineLevel = Math.max(0.045, 0.085 + speedRatio * 0.075 + (accelerating ? 0.065 : 0) - (braking ? 0.025 : 0));
    this.engineGain.gain.setTargetAtTime(engineLevel, now, 0.075);

    if (accelerating && !this.wasAccelerating) this.playAcceleration();
    this.wasAccelerating = accelerating;
    this.wasBraking = braking;
    this.lastEngineControlTime = now;
    this.lastEngineSpeed = speed;
  }

  stopEngine() {
    this.wasAccelerating = false;
    this.wasBraking = false;
    if (!this.context || !this.engineGain) return;
    this.engineGain.gain.setTargetAtTime(0.0001, this.context.currentTime, 0.09);
  }
// Plays a sound effect when the snowmobile collides with an obstacle.
  playCollision() {
    if (!this.context || !this.effectsEnabled || this.effectsVolume === 0 || this.muted) return;
    const context = this.context;
    const now = context.currentTime;
    const duration = 0.32;
    this.playNoise(duration, 0.2, "lowpass", 1750, 240, this.effectsGain, now);
    this.playTone(148, 0.32, 0.18, "triangle", 38, this.effectsGain, now);
    this.playTone(360, 0.12, 0.09, "square", 92, this.effectsGain, now);
    this.stopEngine();
  }

  playCoin() {
    if (!this.context || !this.effectsEnabled || this.effectsVolume === 0 || this.muted) return;
    const now = this.context.currentTime;
    this.playTone(1046.5, 0.16, 0.13, "sine", 1318.5, this.effectsGain, now);
    this.playTone(1568, 0.2, 0.1, "triangle", 1760, this.effectsGain, now + 0.055);
  }

  playReward() {
    if (!this.context || !this.effectsEnabled || this.effectsVolume === 0 || this.muted) return;
    const now = this.context.currentTime;
    [659.25, 783.99, 987.77, 1318.5].forEach((note, index) => {
      this.playTone(note, 0.32, 0.12, "triangle", note * 1.004, this.effectsGain, now + index * 0.09);
    });
  }
// Plays the victory sound when the player completes the game.
  playVictory() {
    if (!this.context || !this.effectsEnabled || this.effectsVolume === 0 || this.muted) return;
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    const start = this.context.currentTime;
    notes.forEach((note, index) => {
      this.playTone(note, 0.48, 0.12, "triangle", note * 1.004, this.effectsGain, start + index * 0.13);
    });
    this.stopEngine();
  }
// Plays the game over sound when the player loses.
  playGameOver() {
    if (!this.context || !this.effectsEnabled || this.effectsVolume === 0 || this.muted) return;
    const now = this.context.currentTime;
    this.playTone(392, 0.45, 0.13, "triangle", 196, this.effectsGain, now);
    this.playTone(261.63, 0.72, 0.13, "sawtooth", 65, this.effectsGain, now + 0.12);
    this.stopEngine();
  }
}
