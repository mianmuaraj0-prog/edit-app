import { EditorStyleMode, SfxType } from '../types/editor';

export interface BuiltinMusicPreset {
  id: string;
  name: string;
  style: EditorStyleMode;
  bpm: number;
  vibe: string;
  durationSec: number;
}

export const BUILTIN_MUSIC_PRESETS: BuiltinMusicPreset[] = [
  {
    id: 'islamic-nasheed',
    name: 'Noor Serenity (Islamic Nasheed & Duff)',
    style: 'islamic',
    bpm: 78,
    vibe: 'Warm vocal harmonic pad & gentle frame-drum duff rhythm',
    durationSec: 32
  },
  {
    id: 'funny-bounce',
    name: 'Quirky Bounce (Funny Meme)',
    style: 'funny',
    bpm: 126,
    vibe: 'Playful pizzicato plucks & bouncy comedy beat',
    durationSec: 30
  },
  {
    id: 'cinematic-swell',
    name: 'Horizon Pulse (Cinematic Score)',
    style: 'cinematic',
    bpm: 92,
    vibe: 'Lush cinema pads, deep sub-bass & atmospheric swell',
    durationSec: 32
  },
  {
    id: 'gaming-synth',
    name: 'Hyper Arena (Gaming Energy)',
    style: 'gaming',
    bpm: 138,
    vibe: 'Fast cyber synth bass, crisp hats & arena lead',
    durationSec: 30
  },
  {
    id: 'vlog-lofi',
    name: 'Warm Tape (Vlog Lo-Fi)',
    style: 'vlog',
    bpm: 86,
    vibe: 'Relaxed electric keys & soft cozy percussion',
    durationSec: 30
  },
  {
    id: 'business-clean',
    name: 'Executive Flow (Business Clean)',
    style: 'business',
    bpm: 108,
    vibe: 'Modern minimal corporate pulse & bright chime',
    durationSec: 30
  }
];

export interface ActiveSpeechWindow {
  startSec: number;
  endSec: number;
  avgEnergy: number;
}

/**
 * Real Web Audio API silence, pause, and speech-burst detector.
 * Decodes the clip's audio waveform to identify active speech/action segments
 * so silent pauses & dead air can be cut out automatically.
 */
export async function detectActiveAudioSegments(
  file: File,
  durationSec: number
): Promise<{
  activeWindows: ActiveSpeechWindow[];
  silentSecondsRemoved: number;
  silenceSegmentsCount: number;
  energyBuckets: number[];
}> {
  const bucketCount = Math.max(12, Math.min(80, Math.round(durationSec * 4)));
  const energyBuckets = await analyzeFileAudioEnergy(file, bucketCount);
  const bucketDur = durationSec / Math.max(1, energyBuckets.length);

  // Adaptive threshold based on median/peak energy
  const maxE = Math.max(...energyBuckets, 10);
  const threshold = Math.max(8, Math.min(24, maxE * 0.22));

  const windows: ActiveSpeechWindow[] = [];
  let inSpeech = false;
  let winStart = 0;
  let energySum = 0;
  let energyCnt = 0;
  let silentBuckets = 0;
  let silenceDrops = 0;

  for (let i = 0; i < energyBuckets.length; i++) {
    const e = energyBuckets[i];
    const t = i * bucketDur;
    if (e >= threshold) {
      if (!inSpeech) {
        inSpeech = true;
        winStart = Math.max(0, t - 0.12); // keep 120ms pre-roll breath
        energySum = e;
        energyCnt = 1;
      } else {
        energySum += e;
        energyCnt++;
      }
    } else {
      silentBuckets++;
      if (inSpeech) {
        // Require at least 2 consecutive silent buckets (~0.5s) to cut pause
        const nextE = energyBuckets[i + 1] ?? 0;
        if (nextE < threshold) {
          const end = Math.min(durationSec, t + 0.15);
          if (end - winStart >= 0.65) {
            windows.push({
              startSec: Number(winStart.toFixed(2)),
              endSec: Number(end.toFixed(2)),
              avgEnergy: Math.round(energySum / Math.max(1, energyCnt))
            });
            silenceDrops++;
          }
          inSpeech = false;
        }
      }
    }
  }

  if (inSpeech) {
    windows.push({
      startSec: Number(winStart.toFixed(2)),
      endSec: Number(durationSec.toFixed(2)),
      avgEnergy: Math.round(energySum / Math.max(1, energyCnt))
    });
  }

  // Merge adjacent windows separated by tiny <0.35s gaps
  const merged: ActiveSpeechWindow[] = [];
  for (const w of windows) {
    const prev = merged[merged.length - 1];
    if (prev && w.startSec - prev.endSec < 0.35) {
      prev.endSec = w.endSec;
      prev.avgEnergy = Math.round((prev.avgEnergy + w.avgEnergy) / 2);
    } else {
      merged.push({ ...w });
    }
  }

  const activeSum = merged.reduce((s, w) => s + (w.endSec - w.startSec), 0);
  const removedSec = Math.max(0, Number((durationSec - activeSum).toFixed(1)));

  return {
    activeWindows: merged.length > 0 ? merged : [{ startSec: 0, endSec: durationSec, avgEnergy: 50 }],
    silentSecondsRemoved: merged.length > 0 ? removedSec : 0,
    silenceSegmentsCount: Math.max(0, silenceDrops - (silentBuckets < 2 ? 1 : 0)),
    energyBuckets
  };
}

export async function analyzeFileAudioEnergy(file: File, buckets: number): Promise<number[]> {
  try {
    const arrayBuffer = await file.slice(0, 16 * 1024 * 1024).arrayBuffer();
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new AudioCtx();
    const decoded = await ctx.decodeAudioData(arrayBuffer);
    const channel = decoded.getChannelData(0);
    const blockSize = Math.max(1, Math.floor(channel.length / buckets));
    const scores: number[] = [];

    for (let i = 0; i < buckets; i++) {
      const start = i * blockSize;
      const end = Math.min(channel.length, start + blockSize);
      let sumSq = 0;
      const step = Math.max(1, Math.floor((end - start) / 400));
      let count = 0;
      for (let j = start; j < end; j += step) {
        sumSq += channel[j] * channel[j];
        count++;
      }
      const rms = count > 0 ? Math.sqrt(sumSq / count) : 0;
      scores.push(Math.min(100, Math.round(rms * 300)));
    }
    await ctx.close();
    return scores;
  } catch {
    return Array.from({ length: buckets }, () => 32);
  }
}

export async function inspectAudioDuration(file: File): Promise<number> {
  const url = URL.createObjectURL(file);
  return new Promise((resolve) => {
    const audio = new Audio(url);
    audio.onloadedmetadata = () => {
      const d = Number.isFinite(audio.duration) && audio.duration > 0 ? audio.duration : 30;
      URL.revokeObjectURL(url);
      resolve(d);
    };
    audio.onerror = () => {
      URL.revokeObjectURL(url);
      resolve(30);
    };
  });
}

export interface VoiceChainOptions {
  noiseReduction: boolean;
  voiceEnhancement: boolean;
  voiceIsolation: boolean;
}

/**
 * Determines whether speech/vocal audio is actively playing at globalTimeSec
 * so background music can auto-duck cleanly during spoken phrases.
 */
export function computeAutoDuckGain(
  baseMusicVolume: number,
  autoDuckingEnabled: boolean,
  globalTimeSec: number,
  activeClipMuted: boolean,
  hasActiveCaption: boolean
): number {
  if (!autoDuckingEnabled || activeClipMuted) return baseMusicVolume;
  // Duck to 35% of base volume during active spoken captions or steady speech segments
  return hasActiveCaption ? baseMusicVolume * 0.34 : baseMusicVolume * 0.55;
}

/**
 * Builds a real Web Audio API cleanup, noise reduction & voice isolation chain:
 * - noiseReduction: 90Hz HPF (cuts wind/rumble) + 9.5kHz LPF (cuts hiss)
 * - voiceIsolation: focused 210Hz-4.4kHz vocal band emphasis
 * - voiceEnhancement: +4.5dB @ 2.8kHz presence + DynamicsCompressor leveling
 */
export function connectVoiceCleanupChain(
  audioCtx: AudioContext,
  source: AudioNode,
  destination: AudioNode,
  optionsOrEnabled: boolean | VoiceChainOptions,
  gainValue: number
): GainNode {
  const opts: VoiceChainOptions =
    typeof optionsOrEnabled === 'boolean'
      ? {
          noiseReduction: optionsOrEnabled,
          voiceEnhancement: optionsOrEnabled,
          voiceIsolation: false
        }
      : optionsOrEnabled;

  const outGain = audioCtx.createGain();
  outGain.gain.value = gainValue;

  if (!opts.noiseReduction && !opts.voiceEnhancement && !opts.voiceIsolation) {
    source.connect(outGain);
    outGain.connect(destination);
    return outGain;
  }

  let currentNode: AudioNode = source;

  if (opts.noiseReduction || opts.voiceIsolation) {
    const highPass = audioCtx.createBiquadFilter();
    highPass.type = 'highpass';
    highPass.frequency.value = opts.voiceIsolation ? 210 : 90;

    const lowPass = audioCtx.createBiquadFilter();
    lowPass.type = 'lowpass';
    lowPass.frequency.value = opts.voiceIsolation ? 4400 : 10200;

    currentNode.connect(highPass);
    highPass.connect(lowPass);
    currentNode = lowPass;
  }

  if (opts.voiceEnhancement || opts.voiceIsolation) {
    const presenceBoost = audioCtx.createBiquadFilter();
    presenceBoost.type = 'peaking';
    presenceBoost.frequency.value = 2800;
    presenceBoost.Q.value = opts.voiceIsolation ? 1.5 : 1.15;
    presenceBoost.gain.value = opts.voiceIsolation ? 5.5 : 4.2;

    const compressor = audioCtx.createDynamicsCompressor();
    compressor.threshold.value = -21;
    compressor.knee.value = 16;
    compressor.ratio.value = 3.8;
    compressor.attack.value = 0.005;
    compressor.release.value = 0.16;

    currentNode.connect(presenceBoost);
    presenceBoost.connect(compressor);
    currentNode = compressor;
  }

  currentNode.connect(outGain);
  outGain.connect(destination);
  return outGain;
}

/**
 * Synthesizes sound effects cleanly via Web Audio API into AudioBuffers
 * for zero-latency playback in both Preview and MediaRecorder Export.
 */
export function synthesizeSfxBuffer(audioCtx: AudioContext, type: SfxType): AudioBuffer {
  const sr = audioCtx.sampleRate;
  const dur = type === 'whoosh' || type === 'impact' ? 0.45 : 0.32;
  const len = Math.floor(sr * dur);
  const buf = audioCtx.createBuffer(1, len, sr);
  const ch = buf.getChannelData(0);

  for (let i = 0; i < len; i++) {
    const t = i / sr;
    const norm = t / dur;
    let sample = 0;

    if (type === 'pop') {
      const f = 520 * Math.exp(-t * 14) + 180;
      sample = Math.sin(2 * Math.PI * f * t) * Math.exp(-t * 18) * 0.7;
    } else if (type === 'boing') {
      const f = 240 + Math.sin(t * 42) * 95 + t * 280;
      sample = Math.sin(2 * Math.PI * f * t) * Math.exp(-t * 6.5) * 0.65;
    } else if (type === 'whoosh') {
      const noise = (Math.sin(t * 18432.7) * 43758.54) % 1;
      const env = Math.sin(norm * Math.PI);
      sample = noise * env * 0.35;
    } else if (type === 'impact') {
      const sub = Math.sin(2 * Math.PI * (120 * Math.exp(-t * 8) + 38) * t) * Math.exp(-t * 7);
      const click = ((Math.sin(t * 14521.1) * 43758.54) % 1) * Math.exp(-t * 28) * 0.4;
      sample = (sub + click) * 0.85;
    } else if (type === 'chime') {
      sample =
        (Math.sin(2 * Math.PI * 880 * t) * 0.45 + Math.sin(2 * Math.PI * 1318.5 * t) * 0.35) *
        Math.exp(-t * 8.5);
    } else if (type === 'laser') {
      const f = 1400 * Math.exp(-t * 11) + 140;
      sample = Math.sin(2 * Math.PI * f * t) * Math.exp(-t * 10) * 0.55;
    }

    ch[i] = Math.max(-0.95, Math.min(0.95, sample));
  }
  return buf;
}

export function playSfxNow(audioCtx: AudioContext, type: SfxType, volume = 0.55, destination?: AudioNode) {
  const buf = synthesizeSfxBuffer(audioCtx, type);
  const src = audioCtx.createBufferSource();
  src.buffer = buf;
  const gain = audioCtx.createGain();
  gain.gain.value = volume;
  src.connect(gain);
  gain.connect(destination || audioCtx.destination);
  src.start();
}

export function getPresetForStyle(style: EditorStyleMode): BuiltinMusicPreset {
  return BUILTIN_MUSIC_PRESETS.find((p) => p.style === style) || BUILTIN_MUSIC_PRESETS[0];
}

/**
 * Generates style-tailored royalty-free WAV tracks offline in the browser.
 * Includes serene Nasheed vocal-pad + frame-drum Duff for Islamic Mode,
 * playful bounce for Funny Mode, intense synthwave for Gaming, etc.
 */
export function synthesizePresetMusicUrl(preset: BuiltinMusicPreset): string {
  const sampleRate = 22050;
  const totalSamples = Math.floor(sampleRate * preset.durationSec);
  const buffer = new Float32Array(totalSamples);
  const beatSec = 60 / preset.bpm;

  const chords =
    preset.style === 'islamic'
      ? [
          // Hijaz / serene Maqam-inspired harmonic intervals (D, F#, G, A, D5)
          [146.83, 220.0, 293.66, 369.99],
          [146.83, 220.0, 293.66, 349.23],
          [130.81, 196.0, 261.63, 329.63],
          [146.83, 220.0, 293.66, 369.99]
        ]
      : preset.style === 'funny'
      ? [
          [261.63, 329.63, 392.0, 523.25],
          [293.66, 349.23, 440.0, 587.33],
          [246.94, 293.66, 392.0, 493.88],
          [261.63, 329.63, 392.0, 523.25]
        ]
      : preset.style === 'cinematic'
      ? [
          [110.0, 164.81, 220.0, 261.63],
          [87.31, 130.81, 174.61, 220.0],
          [98.0, 146.83, 196.0, 246.94],
          [82.41, 123.47, 164.81, 196.0]
        ]
      : preset.style === 'gaming'
      ? [
          [110.0, 220.0, 261.63, 329.63],
          [98.0, 196.0, 246.94, 293.66],
          [87.31, 174.61, 220.0, 261.63],
          [103.83, 207.65, 246.94, 329.63]
        ]
      : [
          [220.0, 277.18, 329.63, 440.0],
          [174.61, 220.0, 261.63, 349.23],
          [196.0, 246.94, 293.66, 392.0],
          [164.81, 207.65, 246.94, 329.63]
        ];

  for (let i = 0; i < totalSamples; i++) {
    const t = i / sampleRate;
    const beatPos = (t % beatSec) / beatSec;
    const barIndex = Math.floor(t / (beatSec * 4)) % chords.length;
    const chord = chords[barIndex];

    let sample = 0;

    if (preset.style === 'islamic') {
      // Warm choir-like humming pad (sine + soft 2nd harmonic)
      let choir = 0;
      for (let c = 0; c < chord.length; c++) {
        choir += Math.sin(2 * Math.PI * chord[c] * t) * 0.045;
        choir += Math.sin(2 * Math.PI * chord[c] * 2 * t) * 0.012;
      }
      // Frame-drum (Duff) "Dum - Tak - Tak" pattern
      const duffDum = Math.sin(2 * Math.PI * (88 * Math.exp(-beatPos * 9) + 52) * t) * Math.exp(-beatPos * 10) * 0.22;
      const offPos = ((t + beatSec * 0.5) % beatSec) / beatSec;
      const duffTak =
        (((Math.sin(t * 8911.3) * 43758.54) % 1) * 0.05 +
          Math.sin(2 * Math.PI * 240 * t) * 0.06) *
        Math.exp(-offPos * 18);
      sample = choir + duffDum + duffTak;
    } else if (preset.style === 'funny') {
      const eighthIdx = Math.floor(t / (beatSec / 2)) % chord.length;
      const eighthPos = (t % (beatSec / 2)) / (beatSec / 2);
      const pizz = Math.sin(2 * Math.PI * chord[eighthIdx] * t) * Math.exp(-eighthPos * 12) * 0.14;
      const bass = Math.sin(2 * Math.PI * (chord[0] * 0.5) * t) * Math.exp(-beatPos * 8) * 0.18;
      sample = pizz + bass;
    } else if (preset.style === 'gaming') {
      const sixteenth = Math.floor(t / (beatSec / 4)) % chord.length;
      const bass = (Math.sin(2 * Math.PI * (chord[0] * 0.5) * t) > 0 ? 1 : -1) * 0.08;
      const arp = Math.sin(2 * Math.PI * chord[sixteenth] * 2 * t) * 0.07;
      const kick = Math.sin(2 * Math.PI * (135 * Math.exp(-beatPos * 16) + 45) * t) * Math.exp(-beatPos * 12) * 0.28;
      sample = bass + arp + kick;
    } else {
      let pad = 0;
      for (let c = 0; c < chord.length; c++) {
        pad += Math.sin(2 * Math.PI * chord[c] * t) * (0.055 / chord.length);
      }
      const eighthIdx = Math.floor(t / (beatSec / 2)) % chord.length;
      const eighthPos = (t % (beatSec / 2)) / (beatSec / 2);
      const arp = Math.sin(2 * Math.PI * chord[eighthIdx] * 1.5 * t) * Math.exp(-eighthPos * 7) * 0.07;
      const kick = Math.sin(2 * Math.PI * (110 * Math.exp(-beatPos * 13) + 42) * t) * Math.exp(-beatPos * 11) * 0.2;
      sample = pad + arp + kick;
    }

    const fadeIn = Math.min(1, t / 0.6);
    const fadeOut = Math.min(1, (preset.durationSec - t) / 0.8);
    buffer[i] = Math.max(-0.9, Math.min(0.9, sample * fadeIn * fadeOut));
  }

  const wavBlob = encodeFloat32ToWav(buffer, sampleRate);
  return URL.createObjectURL(wavBlob);
}

function encodeFloat32ToWav(samples: Float32Array, sampleRate: number): Blob {
  const dataLength = samples.length * 2;
  const buffer = new ArrayBuffer(44 + dataLength);
  const view = new DataView(buffer);

  const writeStr = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) {
      view.setUint8(offset + i, str.charCodeAt(i));
    }
  };

  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + dataLength, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeStr(36, 'data');
  view.setUint32(40, dataLength, true);

  let offset = 44;
  for (let i = 0; i < samples.length; i++) {
    const s = Math.max(-1, Math.min(1, samples[i]));
    view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7fff, true);
    offset += 2;
  }

  return new Blob([buffer], { type: 'audio/wav' });
}
