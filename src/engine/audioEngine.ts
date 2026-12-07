export interface BuiltinMusicPreset {
  id: string;
  name: string;
  bpm: number;
  vibe: string;
  durationSec: number;
}

export const BUILTIN_MUSIC_PRESETS: BuiltinMusicPreset[] = [
  {
    id: 'upbeat-reels',
    name: 'Neon Pulse (Upbeat Reels)',
    bpm: 120,
    vibe: 'Energetic pop synth & kick groove',
    durationSec: 30
  },
  {
    id: 'lofi-vlog',
    name: 'Warm Tape (Lo-Fi Vlog)',
    bpm: 84,
    vibe: 'Chill Rhodes chords & soft vinyl beat',
    durationSec: 30
  },
  {
    id: 'cinema-rise',
    name: 'Horizon Drive (Cinematic)',
    bpm: 100,
    vibe: 'Atmospheric pads & deep pulse',
    durationSec: 30
  },
  {
    id: 'tech-clean',
    name: 'Crisp Frame (Tutorial Clean)',
    bpm: 108,
    vibe: 'Minimal pluck & subtle percussion',
    durationSec: 30
  }
];

export async function analyzeFileAudioEnergy(file: File, buckets: number): Promise<number[]> {
  try {
    const arrayBuffer = await file.slice(0, 12 * 1024 * 1024).arrayBuffer();
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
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
      scores.push(Math.min(100, Math.round(rms * 280)));
    }
    await ctx.close();
    return scores;
  } catch {
    return Array.from({ length: buckets }, () => 30);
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

/**
 * Generates a royalty-free synthesized studio music track as a local WAV Blob URL
 * so built-in tracks work 100% offline, in preview, and in MediaRecorder export.
 */
export function synthesizePresetMusicUrl(preset: BuiltinMusicPreset): string {
  const sampleRate = 22050;
  const totalSamples = sampleRate * preset.durationSec;
  const buffer = new Float32Array(totalSamples);
  const beatSec = 60 / preset.bpm;

  const chords =
    preset.id === 'lofi-vlog'
      ? [
          [261.63, 329.63, 392.0, 493.88],
          [220.0, 261.63, 329.63, 392.0],
          [174.61, 220.0, 261.63, 349.23],
          [196.0, 246.94, 293.66, 392.0]
        ]
      : preset.id === 'cinema-rise'
      ? [
          [130.81, 196.0, 261.63, 311.13],
          [116.54, 174.61, 233.08, 293.66],
          [103.83, 155.56, 207.65, 261.63],
          [98.0, 146.83, 196.0, 246.94]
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

    // Warm pad / chord layer
    let pad = 0;
    for (let c = 0; c < chord.length; c++) {
      pad += Math.sin(2 * Math.PI * chord[c] * t) * (0.055 / chord.length);
    }

    // Soft pluck arpeggio on eighth notes
    const eighthIdx = Math.floor(t / (beatSec / 2)) % chord.length;
    const eighthPos = (t % (beatSec / 2)) / (beatSec / 2);
    const pluckEnv = Math.exp(-eighthPos * 6.5);
    const arpFreq = chord[eighthIdx] * (preset.id === 'tech-clean' ? 2 : 1.5);
    const pluck = Math.sin(2 * Math.PI * arpFreq * t) * pluckEnv * 0.08;

    // Kick drum pulse on each beat
    const kickFreq = 110 * Math.exp(-beatPos * 14) + 42;
    const kickEnv = Math.exp(-beatPos * 11);
    const kick = Math.sin(2 * Math.PI * kickFreq * t) * kickEnv * (preset.id === 'lofi-vlog' ? 0.16 : 0.24);

    // Subtle hi-hat on off-beats
    const hatPos = ((t + beatSec * 0.5) % beatSec) / beatSec;
    const hatEnv = Math.exp(-hatPos * 28);
    const hat = ((Math.sin(t * 9731.3) * 43758.54) % 1) * hatEnv * 0.035;

    // Gentle fade in/out for seamless loop
    const fadeIn = Math.min(1, t / 0.6);
    const fadeOut = Math.min(1, (preset.durationSec - t) / 0.8);
    buffer[i] = Math.max(-0.9, Math.min(0.9, (pad + pluck + kick + hat) * fadeIn * fadeOut));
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
