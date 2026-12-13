import React from 'react';
import {
  Bot,
  Captions,
  Download,
  FolderOpen,
  Frame,
  LayoutTemplate,
  Music,
  Scissors,
  Sparkles,
  Upload,
  Wand2
} from 'lucide-react';
import {
  EditorStyleMode,
  REEL_TEMPLATES,
  ReelTemplateId,
  SavedProjectSnapshot,
  STYLE_MODES
} from '../types/editor';

export type StudioPageId =
  | 'home'
  | 'auto_reel'
  | 'edit'
  | 'captions'
  | 'music'
  | 'templates'
  | 'frames'
  | 'assistant'
  | 'export'
  | 'account';

interface HomePageProps {
  clipCount: number;
  styleMode: EditorStyleMode;
  selectedTemplateId: ReelTemplateId;
  isImporting: boolean;
  isAutoEditing: boolean;
  savedProjects: SavedProjectSnapshot[];
  onUploadClick: () => void;
  onSelectStyle: (style: EditorStyleMode) => void;
  onSelectTemplate: (id: ReelTemplateId) => void;
  onGenerateReel: () => void;
  onNavigate: (page: StudioPageId) => void;
  onLoadProject: (project: SavedProjectSnapshot) => void;
}

export const HomePage: React.FC<HomePageProps> = ({
  clipCount,
  styleMode,
  selectedTemplateId,
  isImporting,
  isAutoEditing,
  savedProjects,
  onUploadClick,
  onSelectStyle,
  onSelectTemplate,
  onGenerateReel,
  onNavigate,
  onLoadProject
}) => {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      {/* Hero Banner */}
      <div
        className="panel-card"
        style={{
          padding: 0,
          overflow: 'hidden',
          position: 'relative',
          minHeight: 220,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'flex-end'
        }}
      >
        <img
          src="/hero-studio.jpg"
          alt="ClipCraft AI Reel Studio"
          style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', opacity: 0.45 }}
        />
        <div
          style={{
            position: 'relative',
            padding: 18,
            background: 'linear-gradient(180deg, rgba(11,13,18,0.18) 0%, rgba(11,13,18,0.96) 100%)',
            display: 'flex',
            flexDirection: 'column',
            gap: 10
          }}
        >
          <span className="badge" style={{ alignSelf: 'flex-start', color: 'var(--safe)', background: 'var(--safe-soft)' }}>
            World&apos;s Easiest AI Reel Studio · 1-Click Creation
          </span>
          <h2 style={{ fontSize: 22, lineHeight: 1.2 }}>
            Upload Your Clip &amp; Create a Viral Reel in One Click
          </h2>
          <p style={{ margin: 0, fontSize: 13, color: 'var(--text-muted)', maxWidth: 640 }}>
            AI automatically cuts silence, adds headlines, Urdu/English/Punjabi/Arabic/Hindi captions, music, transitions &amp; frames. Zero sliders or complicated controls.
          </p>

          <div className="wrap-row" style={{ marginTop: 4 }}>
            <button
              type="button"
              className="btn btn-primary"
              disabled={isImporting}
              onClick={onUploadClick}
              style={{ minHeight: 46, padding: '8px 18px', fontSize: 14 }}
            >
              <Upload size={16} /> {isImporting ? 'Importing...' : clipCount > 0 ? `Add More Clips (${clipCount})` : '1. Upload Video Clips'}
            </button>
            {clipCount > 0 ? (
              <button
                type="button"
                className="btn btn-secondary"
                disabled={isAutoEditing}
                onClick={onGenerateReel}
                style={{ minHeight: 46, padding: '8px 18px', fontSize: 14 }}
              >
                <Sparkles size={16} /> {isAutoEditing ? 'Creating Reel...' : '2. One-Click Generate Reel'}
              </button>
            ) : (
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => onNavigate('assistant')}
                style={{ minHeight: 46, padding: '8px 18px', fontSize: 14 }}
              >
                <Bot size={16} /> Talk to AI Assistant
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Quick Style & Template Picker */}
      <div className="tray-grid">
        <div className="panel-card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div style={{ fontSize: 14, fontWeight: 700 }}>Choose Reel Style</div>
          <div className="wrap-row">
            {STYLE_MODES.map((m) => (
              <button
                key={m.id}
                type="button"
                className={`chip indigo ${styleMode === m.id ? 'active' : ''}`}
                onClick={() => onSelectStyle(m.id)}
              >
                {m.label}
              </button>
            ))}
          </div>

          <div style={{ fontSize: 14, fontWeight: 700, marginTop: 4 }}>Pick Starting Template</div>
          <div className="wrap-row">
            {REEL_TEMPLATES.map((tpl) => (
              <button
                key={tpl.id}
                type="button"
                className={`chip ${selectedTemplateId === tpl.id ? 'active' : ''}`}
                onClick={() => onSelectTemplate(tpl.id)}
              >
                {tpl.label}
              </button>
            ))}
          </div>
        </div>

        {/* Clean Shortcut Cards */}
        <div className="panel-card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div style={{ fontSize: 14, fontWeight: 700 }}>Studio Quick Launch</div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(135px, 1fr))', gap: 8 }}>
            <button type="button" className="btn btn-ghost" onClick={() => onNavigate('auto_reel')} style={{ justifyContent: 'flex-start' }}>
              <Wand2 size={15} style={{ color: 'var(--coral)' }} /> Auto Reel
            </button>
            <button type="button" className="btn btn-ghost" onClick={() => onNavigate('edit')} style={{ justifyContent: 'flex-start' }}>
              <Scissors size={15} style={{ color: 'var(--cyan)' }} /> Edit &amp; Overlays
            </button>
            <button type="button" className="btn btn-ghost" onClick={() => onNavigate('captions')} style={{ justifyContent: 'flex-start' }}>
              <Captions size={15} style={{ color: 'var(--indigo)' }} /> Captions
            </button>
            <button type="button" className="btn btn-ghost" onClick={() => onNavigate('music')} style={{ justifyContent: 'flex-start' }}>
              <Music size={15} style={{ color: 'var(--safe)' }} /> Audio Studio
            </button>
            <button type="button" className="btn btn-ghost" onClick={() => onNavigate('templates')} style={{ justifyContent: 'flex-start' }}>
              <LayoutTemplate size={15} style={{ color: 'var(--amber)' }} /> Templates
            </button>
            <button type="button" className="btn btn-ghost" onClick={() => onNavigate('frames')} style={{ justifyContent: 'flex-start' }}>
              <Frame size={15} style={{ color: 'var(--coral)' }} /> Frame Designer
            </button>
            <button type="button" className="btn btn-ghost" onClick={() => onNavigate('assistant')} style={{ justifyContent: 'flex-start' }}>
              <Bot size={15} style={{ color: 'var(--indigo)' }} /> AI Assistant
            </button>
            <button type="button" className="btn btn-ghost" onClick={() => onNavigate('export')} style={{ justifyContent: 'flex-start' }}>
              <Download size={15} style={{ color: 'var(--safe)' }} /> Export 4K
            </button>
          </div>
        </div>
      </div>

      {/* Recent Projects */}
      {savedProjects.length > 0 && (
        <div className="panel-card" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 14, fontWeight: 700 }}>
            <FolderOpen size={15} style={{ color: 'var(--indigo)' }} /> Recent Projects
          </div>
          <div className="wrap-row">
            {savedProjects.slice(0, 6).map((p) => (
              <button
                key={p.id}
                type="button"
                className="btn btn-ghost"
                onClick={() => {
                  onLoadProject(p);
                  onNavigate('edit');
                }}
                style={{ minHeight: 38, fontSize: 12 }}
              >
                {p.name} · {p.platform.toUpperCase()}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default HomePage;
