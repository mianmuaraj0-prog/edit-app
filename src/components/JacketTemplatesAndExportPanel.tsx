import React, { useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Copy,
  Download,
  Eye,
  EyeOff,
  FileImage,
  FolderOpen,
  Layers,
  Loader2,
  Lock,
  Palette,
  Save,
  Sparkles,
  Trash2,
  Unlock
} from 'lucide-react';
import { JACKET_STUDIO_TEMPLATES } from '../data/jacketTemplates';
import {
  JACKET_RESOLUTION_SPECS,
  JACKET_TEMPLATE_CATEGORIES,
  JacketDesignProject,
  JacketExportResolution,
  JacketSelectedItem,
  JacketStudioTemplate,
  JacketTemplateCategory
} from '../types/jacketStudio';
import { formatBytes } from '../utils/formatters';

interface JacketTemplatesGalleryProps {
  onApplyTemplate: (template: JacketStudioTemplate) => void;
}

export const JacketTemplatesGallery: React.FC<JacketTemplatesGalleryProps> = ({
  onApplyTemplate
}) => {
  const [activeCategory, setActiveCategory] = useState<'All' | JacketTemplateCategory>('All');

  const filtered =
    activeCategory === 'All'
      ? JACKET_STUDIO_TEMPLATES
      : JACKET_STUDIO_TEMPLATES.filter((t) => t.category === activeCategory);

  return (
    <div className="studio-panel-stack">
      <div className="panel-card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div className="panel-title-row" style={{ marginBottom: 0 }}>
          <Palette size={17} style={{ color: 'var(--coral)' }} />
          <span>Ready-Made Jacket Templates (12 Categories)</span>
        </div>

        <div className="wrap-row">
          <button
            type="button"
            className={`chip ${activeCategory === 'All' ? 'active' : ''}`}
            onClick={() => setActiveCategory('All')}
          >
            All ({JACKET_STUDIO_TEMPLATES.length})
          </button>
          {JACKET_TEMPLATE_CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              className={`chip ${activeCategory === cat ? 'active' : ''}`}
              onClick={() => setActiveCategory(cat)}
            >
              {cat.replace(' Jackets', '')}
            </button>
          ))}
        </div>

        <div className="jacket-tpl-grid">
          {filtered.map((tpl) => (
            <button
              key={tpl.id}
              type="button"
              className="jacket-tpl-card"
              onClick={() => onApplyTemplate(tpl)}
            >
              <div className="jacket-tpl-mini">
                <div
                  style={{
                    height: 16,
                    background: tpl.topJacket.gradientEnabled
                      ? `linear-gradient(135deg, ${tpl.topJacket.gradientColor1}, ${tpl.topJacket.gradientColor2})`
                      : tpl.topJacket.bgColor,
                    borderBottom: `2px solid ${tpl.topJacket.accentColor}`
                  }}
                />
                <div className="jacket-tpl-mini-center">TRANSPARENT</div>
                <div
                  style={{
                    height: 14,
                    background: tpl.bottomJacket.gradientEnabled
                      ? `linear-gradient(135deg, ${tpl.bottomJacket.gradientColor1}, ${tpl.bottomJacket.gradientColor2})`
                      : tpl.bottomJacket.bgColor,
                    borderTop: `2px solid ${tpl.bottomJacket.accentColor}`
                  }}
                />
              </div>
              <div style={{ textAlign: 'left', flex: 1 }}>
                <div style={{ fontSize: 12.5, fontWeight: 700, color: 'var(--text)' }}>{tpl.name}</div>
                <div style={{ fontSize: 11, color: 'var(--cyan)', marginBottom: 2 }}>{tpl.category}</div>
                <div style={{ fontSize: 11, color: 'var(--text-muted)', lineHeight: 1.3 }}>
                  {tpl.description}
                </div>
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};

interface JacketAiAndLayersPanelProps {
  project: JacketDesignProject;
  selectedItem: JacketSelectedItem;
  isAiBusy: boolean;
  aiSummary: string | null;
  onRunAiPrompt: (prompt: string) => void;
  onSelectItem: (item: JacketSelectedItem) => void;
  onToggleJacketProp: (which: 'top' | 'bottom', field: 'visible' | 'locked') => void;
  onToggleLayerProp: (id: string, field: 'visible' | 'locked') => void;
  onMoveLayerOrder: (id: string, dir: 'up' | 'down') => void;
  onDuplicateLayer: (id: string) => void;
  onDeleteLayer: (id: string) => void;
}

const AI_QUICK_COMMANDS = [
  'Red Islamic jacket banao',
  'Golden news frame banao',
  'Host ki picture left par lagao',
  'Guest ki picture right par lagao',
  'Bottom jacket bara karo',
  'Urdu headline add karo'
];

export const JacketAiAndLayersPanel: React.FC<JacketAiAndLayersPanelProps> = ({
  project,
  selectedItem,
  isAiBusy,
  aiSummary,
  onRunAiPrompt,
  onSelectItem,
  onToggleJacketProp,
  onToggleLayerProp,
  onMoveLayerOrder,
  onDuplicateLayer,
  onDeleteLayer
}) => {
  const [promptInput, setPromptInput] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!promptInput.trim() || isAiBusy) return;
    onRunAiPrompt(promptInput);
  };

  const layerMap = new Map<string, { id: string; name: string; kind: 'photo' | 'text'; visible: boolean; locked: boolean }>();
  project.photos.forEach((p) =>
    layerMap.set(p.id, { id: p.id, name: `${p.name} (${p.role})`, kind: 'photo', visible: p.visible, locked: p.locked })
  );
  project.texts.forEach((t) =>
    layerMap.set(t.id, { id: t.id, name: t.name, kind: 'text', visible: t.visible, locked: t.locked })
  );

  const orderedLayersTopDown = [...project.layerOrder]
    .reverse()
    .map((id) => layerMap.get(id))
    .filter((v): v is NonNullable<typeof v> => Boolean(v));

  return (
    <div className="studio-panel-stack">
      {/* AI Jacket Designer */}
      <div className="panel-card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div className="panel-title-row" style={{ marginBottom: 0 }}>
          <Sparkles size={17} style={{ color: 'var(--amber)' }} />
          <span>AI Jacket Designer (Urdu • Roman Urdu • English)</span>
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'flex', gap: 8 }}>
          <input
            type="text"
            className="input-field"
            dir="auto"
            value={promptInput}
            placeholder='e.g. "Red Islamic jacket banao" or "Bottom jacket bara karo"'
            onChange={(e) => setPromptInput(e.target.value)}
          />
          <button
            type="submit"
            className="btn btn-primary"
            style={{ minHeight: 44, flexShrink: 0 }}
            disabled={isAiBusy || !promptInput.trim()}
          >
            {isAiBusy ? <Loader2 size={15} className="spin" /> : <Sparkles size={15} />}
            Apply
          </button>
        </form>

        <div className="wrap-row">
          {AI_QUICK_COMMANDS.map((cmd) => (
            <button
              key={cmd}
              type="button"
              className="chip"
              onClick={() => {
                setPromptInput(cmd);
                onRunAiPrompt(cmd);
              }}
            >
              {cmd}
            </button>
          ))}
        </div>

        {aiSummary && (
          <div className="badge safe" style={{ width: '100%', justifyContent: 'flex-start', whiteSpace: 'normal', padding: '7px 10px' }}>
            {aiSummary}
          </div>
        )}
      </div>

      {/* Layers Panel */}
      <div className="panel-card" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        <div className="panel-title-row" style={{ marginBottom: 0 }}>
          <Layers size={17} style={{ color: 'var(--cyan)' }} />
          <span>Layers Panel</span>
        </div>

        {/* Fixed Top & Bottom Jackets */}
        {(['top', 'bottom'] as const).map((which) => {
          const panel = which === 'top' ? project.topJacket : project.bottomJacket;
          const isSel = selectedItem?.type === which;
          return (
            <div key={which} className={`layer-item-row ${isSel ? 'selected' : ''}`}>
              <button
                type="button"
                className="layer-name-btn"
                onClick={() => onSelectItem({ type: which })}
              >
                <span className="badge">{which === 'top' ? 'TOP' : 'BOT'}</span>
                <span>{panel.name}</span>
              </button>
              <button
                type="button"
                className="chip"
                style={{ minHeight: 32, padding: '2px 8px' }}
                onClick={() => onToggleJacketProp(which, 'locked')}
                aria-label={`Toggle lock ${panel.name}`}
              >
                {panel.locked ? <Lock size={13} /> : <Unlock size={13} />}
              </button>
              <button
                type="button"
                className="chip"
                style={{ minHeight: 32, padding: '2px 8px' }}
                onClick={() => onToggleJacketProp(which, 'visible')}
                aria-label={`Toggle visibility ${panel.name}`}
              >
                {panel.visible ? <Eye size={13} /> : <EyeOff size={13} />}
              </button>
            </div>
          );
        })}

        {orderedLayersTopDown.map((layer) => {
          const isSel = selectedItem?.type === 'layer' && selectedItem.id === layer.id;
          return (
            <div key={layer.id} className={`layer-item-row ${isSel ? 'selected' : ''}`}>
              <button
                type="button"
                className="layer-name-btn"
                onClick={() => onSelectItem({ type: 'layer', id: layer.id })}
              >
                <span className="badge">{layer.kind === 'photo' ? 'IMG' : 'TXT'}</span>
                <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {layer.name}
                </span>
              </button>
              <button
                type="button"
                className="chip"
                style={{ minHeight: 32, padding: '2px 7px' }}
                onClick={() => onMoveLayerOrder(layer.id, 'up')}
                aria-label="Bring layer forward"
              >
                <ArrowUp size={13} />
              </button>
              <button
                type="button"
                className="chip"
                style={{ minHeight: 32, padding: '2px 7px' }}
                onClick={() => onMoveLayerOrder(layer.id, 'down')}
                aria-label="Send layer backward"
              >
                <ArrowDown size={13} />
              </button>
              <button
                type="button"
                className="chip"
                style={{ minHeight: 32, padding: '2px 7px' }}
                onClick={() => onDuplicateLayer(layer.id)}
                aria-label="Duplicate layer"
              >
                <Copy size={13} />
              </button>
              <button
                type="button"
                className="chip"
                style={{ minHeight: 32, padding: '2px 7px' }}
                onClick={() => onToggleLayerProp(layer.id, 'locked')}
                aria-label="Lock layer"
              >
                {layer.locked ? <Lock size={13} /> : <Unlock size={13} />}
              </button>
              <button
                type="button"
                className="chip"
                style={{ minHeight: 32, padding: '2px 7px' }}
                onClick={() => onToggleLayerProp(layer.id, 'visible')}
                aria-label="Toggle layer visibility"
              >
                {layer.visible ? <Eye size={13} /> : <EyeOff size={13} />}
              </button>
              <button
                type="button"
                className="chip"
                style={{ minHeight: 32, padding: '2px 7px', color: 'var(--crimson)' }}
                onClick={() => onDeleteLayer(layer.id)}
                aria-label="Delete layer"
              >
                <Trash2 size={13} />
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
};

interface JacketExportPanelProps {
  resolution: JacketExportResolution;
  isExporting: boolean;
  exportedPreview: { url: string; fileName: string; sizeBytes: number; format: 'png' | 'jpg' } | null;
  savedProjects: JacketDesignProject[];
  onSelectResolution: (res: JacketExportResolution) => void;
  onExportPng: () => void;
  onExportJpg: () => void;
  onSaveProject: () => void;
  onImportProjectFile: (file: File) => void;
  onLoadSavedProject: (proj: JacketDesignProject) => void;
}

export const JacketExportPanel: React.FC<JacketExportPanelProps> = ({
  resolution,
  isExporting,
  exportedPreview,
  savedProjects,
  onSelectResolution,
  onExportPng,
  onExportJpg,
  onSaveProject,
  onImportProjectFile,
  onLoadSavedProject
}) => {
  const importRef = useRef<HTMLInputElement | null>(null);

  return (
    <div className="studio-panel-stack">
      <input
        ref={importRef}
        type="file"
        accept=".json,application/json"
        style={{ display: 'none' }}
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) onImportProjectFile(f);
          e.target.value = '';
        }}
      />

      <div className="panel-card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div className="panel-title-row" style={{ marginBottom: 0 }}>
          <Download size={17} style={{ color: 'var(--safe)' }} />
          <span>Export Transparent PNG &amp; Project</span>
        </div>

        <div>
          <label className="field-label">Export Resolution (9:16)</label>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>
            {(Object.keys(JACKET_RESOLUTION_SPECS) as JacketExportResolution[]).map((res) => (
              <button
                key={res}
                type="button"
                className={`btn ${resolution === res ? 'btn-primary' : 'btn-ghost'}`}
                style={{ minHeight: 44, fontSize: 12, padding: '6px 8px' }}
                onClick={() => onSelectResolution(res)}
              >
                {JACKET_RESOLUTION_SPECS[res].label}
              </button>
            ))}
          </div>
        </div>

        <button
          type="button"
          className="btn btn-primary"
          style={{ minHeight: 50, fontSize: 14 }}
          disabled={isExporting}
          onClick={onExportPng}
        >
          {isExporting ? <Loader2 size={16} className="spin" /> : <Download size={16} />}
          EXPORT TRANSPARENT PNG
        </button>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
          <button
            type="button"
            className="btn btn-secondary"
            style={{ minHeight: 44 }}
            disabled={isExporting}
            onClick={onExportJpg}
          >
            <FileImage size={15} />
            EXPORT JPG PREVIEW
          </button>
          <button
            type="button"
            className="btn btn-ghost"
            style={{ minHeight: 44 }}
            onClick={onSaveProject}
          >
            <Save size={15} />
            SAVE EDITABLE PROJECT
          </button>
        </div>

        <button
          type="button"
          className="btn btn-ghost"
          style={{ minHeight: 44 }}
          onClick={() => importRef.current?.click()}
        >
          <FolderOpen size={15} />
          IMPORT SAVED PROJECT (.json)
        </button>

        {exportedPreview && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 4 }}>
            <div className="wrap-row">
              <span className="badge safe">
                <CheckCircle2 size={12} /> {exportedPreview.format === 'png' ? 'Alpha Transparent PNG' : 'JPG Preview'}
              </span>
              <span className="badge">{formatBytes(exportedPreview.sizeBytes)}</span>
            </div>
            <div className={exportedPreview.format === 'png' ? 'checkerboard-bg' : ''} style={{ borderRadius: 12, padding: 8, display: 'flex', justifyContent: 'center', border: '1px solid var(--border)' }}>
              <img
                src={exportedPreview.url}
                alt="Exported jacket preview"
                style={{ maxHeight: 250, width: 'auto', borderRadius: 8 }}
              />
            </div>
            <a
              href={exportedPreview.url}
              download={exportedPreview.fileName}
              className="btn btn-primary"
              style={{ textDecoration: 'none', minHeight: 46 }}
            >
              <Download size={16} /> Download {exportedPreview.fileName}
            </a>
          </div>
        )}
      </div>

      {savedProjects.length > 0 && (
        <div className="panel-card" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <label className="field-label">Saved Browser Projects ({savedProjects.length})</label>
          {savedProjects.map((sp) => (
            <div key={sp.id} className="layer-item-row">
              <span style={{ flex: 1, fontSize: 13, fontWeight: 600 }}>{sp.name}</span>
              <button
                type="button"
                className="chip active"
                onClick={() => onLoadSavedProject(sp)}
              >
                Open
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
