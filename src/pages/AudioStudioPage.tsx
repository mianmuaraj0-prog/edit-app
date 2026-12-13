import React from 'react';
import { AudioMusicPanel } from '../components/AudioMusicPanel';
import { AiEnhancementSettings, MusicTrack, SfxEvent } from '../types/editor';

interface AudioStudioPageProps {
  music: MusicTrack | null;
  sfxEvents: SfxEvent[];
  playheadSec: number;
  enhancements: AiEnhancementSettings;
  onUpdateEnhancements: (patch: Partial<AiEnhancementSettings>) => void;
  onSetMusic: (track: MusicTrack | null) => void;
  onUpdateMusic: (patch: Partial<MusicTrack>) => void;
  onAddSfx: (sfx: SfxEvent) => void;
  onRemoveSfx: (id: string) => void;
}

export const AudioStudioPage: React.FC<AudioStudioPageProps> = (props) => {
  return <AudioMusicPanel {...props} />;
};

export default AudioStudioPage;
