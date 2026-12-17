import React, { useCallback, useEffect, useState } from 'react';
import {
  ArrowLeft,
  ClipboardPaste,
  Copy,
  Download,
  Film,
  Grid,
  Layers,
  Palette,
  PanelBottom,
  PanelTop,
  Redo2,
  Sparkles,
  Type,
  Undo2,
  UserPlus
} from 'lucide-react';
import { JACKET_STUDIO_TEMPLATES, instantiateJacketTemplate } from '../data/jacketTemplates';
import { fileToNormalizedDataUrl, removePhotoBackground } from '../engine/backgroundRemover';
import { runAiJacketDesigner } from '../engine/jacketAiDesigner';
import { exportJacketImageBlob } from '../engine/jacketCanvasRenderer';
import {
  JACKET_LANGUAGES,
  JACKET_RESOLUTION_SPECS,
  JacketDesignProject,
  JacketExportResolution,
  JacketLanguage,
  JacketPhotoLayer,
  JacketSelectedItem,
  JacketStudioTemplate,
  JacketTextLayer,
  JacketTextRole,
  PhotoRole
} from '../types/jacketStudio';
import { JacketDesignerCanvas } from './JacketDesignerCanvas';
import { JacketPanelControls } from './JacketPanelControls';
import { JacketPhotoControls, JacketTextControls } from './JacketPhotoTextControls';
import {
  JacketAiAndLayersPanel,
  JacketExportPanel,
  JacketTemplatesGallery
} from './JacketTemplatesAndExportPanel';

type JacketStudioTab =
  | 'templates'
  | 'top'
  | 'bottom'
  | 'photos'
  | 'text'
  | 'colors'
  | 'layers_ai'
  | 'export';

interface JacketStudioPageProps {
  onExitToVideoEditor: () => void;
  onUseJacketInVideoEditor?: (transparentPngUrl: string, projectName: string) => void;
}

const STORAGE_KEY = 'clipcraft_saved_jacket_projects_v1';

function loadSavedProjects(): JacketDesignProject[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export const JacketStudioPage: React.FC<JacketStudioPageProps> = ({
  onExitToVideoEditor,
  onUseJacketInVideoEditor
}) => {
  const [project, setProject] = useState<JacketDesignProject>(() =>
    instantiateJacketTemplate(JACKET_STUDIO_TEMPLATES[0])
  );
  const [undoStack, setUndoStack] = useState<JacketDesignProject[]>([]);
  const [redoStack, setRedoStack] = useState<JacketDesignProject[]>([]);

  const [activeTab, setActiveTab] = useState<JacketStudioTab>('templates');
  const [selectedItem, setSelectedItem] = useState<JacketSelectedItem>({ type: 'top' });
  const [clipboardLayer, setClipboardLayer] = useState<JacketPhotoLayer | JacketTextLayer | null>(null);

  const [showGrid, setShowGrid] = useState(false);
  const [previewSampleVideo, setPreviewSampleVideo] = useState(false);
  const [colorSection, setColorSection] = useState<'top' | 'bottom'>('top');

  const [isAiBusy, setIsAiBusy] = useState(false);
  const [aiSummary, setAiSummary] = useState<string | null>(null);

  const [resolution, setResolution] = useState<JacketExportResolution>('1080x1920');
  const [isExporting, setIsExporting] = useState(false);
  const [exportedPreview, setExportedPreview] = useState<{
    url: string;
    fileName: string;
    sizeBytes: number;
    format: 'png' | 'jpg';
  } | null>(null);
  const [savedProjects, setSavedProjects] = useState<JacketDesignProject[]>(() => loadSavedProjects());
  const [studioNotice, setStudioNotice] = useState<string | null>(null);

  const commitChange = useCallback((updater: (prev: JacketDesignProject) => JacketDesignProject) => {
    setProject((prev) => {
      const next = updater(prev);
      setUndoStack((u) => [...u.slice(-39), prev]);
      setRedoStack([]);
      return { ...next, updatedAt: Date.now() };
    });
  }, []);

  const handleUndo = useCallback(() => {
    setUndoStack((u) => {
      if (u.length === 0) return u;
      const previous = u[u.length - 1];
      setProject((cur) => {
        setRedoStack((r) => [...r, cur]);
        return previous;
      });
      return u.slice(0, -1);
    });
  }, []);

  const handleRedo = useCallback(() => {
    setRedoStack((r) => {
      if (r.length === 0) return r;
      const nextState = r[r.length - 1];
      setProject((cur) => {
        setUndoStack((u) => [...u, cur]);
        return nextState;
      });
      return r.slice(0, -1);
    });
  }, []);

  const duplicateLayer = useCallback(
    (id: string) => {
      commitChange((prev) => {
        const photo = prev.photos.find((p) => p.id === id);
        if (photo) {
          const clone: JacketPhotoLayer = {
            ...photo,
            id: crypto.randomUUID(),
            name: `${photo.name} Copy`,
            x: Math.min(0.92, photo.x + 0.05),
            y: Math.min(0.92, photo.y + 0.04)
          };
          setSelectedItem({ type: 'layer', id: clone.id });
          return {
            ...prev,
            photos: [...prev.photos, clone],
            layerOrder: [...prev.layerOrder, clone.id]
          };
        }
        const txt = prev.texts.find((t) => t.id === id);
        if (txt) {
          const clone: JacketTextLayer = {
            ...txt,
            id: crypto.randomUUID(),
            name: `${txt.name} Copy`,
            y: Math.min(0.94, txt.y + 0.05)
          };
          setSelectedItem({ type: 'layer', id: clone.id });
          return {
            ...prev,
            texts: [...prev.texts, clone],
            layerOrder: [...prev.layerOrder, clone.id]
          };
        }
        return prev;
      });
    },
    [commitChange]
  );

  const handleCopySelected = useCallback(() => {
    if (selectedItem?.type !== 'layer') return;
    const found =
      project.photos.find((p) => p.id === selectedItem.id) ||
      project.texts.find((t) => t.id === selectedItem.id);
    if (found) {
      setClipboardLayer({ ...found });
      setStudioNotice(`Copied "${found.name}"`);
    }
  }, [project.photos, project.texts, selectedItem]);

  const handlePaste = useCallback(() => {
    if (!clipboardLayer) return;
    commitChange((prev) => {
      const newId = crypto.randomUUID();
      if (clipboardLayer.kind === 'photo') {
        const pasted: JacketPhotoLayer = {
          ...clipboardLayer,
          id: newId,
          name: `${clipboardLayer.name} (Pasted)`,
          x: Math.min(0.9, clipboardLayer.x + 0.05),
          y: Math.min(0.9, clipboardLayer.y + 0.04)
        };
        setSelectedItem({ type: 'layer', id: newId });
        return { ...prev, photos: [...prev.photos, pasted], layerOrder: [...prev.layerOrder, newId] };
      }
      const pasted: JacketTextLayer = {
        ...clipboardLayer,
        id: newId,
        name: `${clipboardLayer.name} (Pasted)`,
        y: Math.min(0.94, clipboardLayer.y + 0.05)
      };
      setSelectedItem({ type: 'layer', id: newId });
      return { ...prev, texts: [...prev.texts, pasted], layerOrder: [...prev.layerOrder, newId] };
    });
  }, [clipboardLayer, commitChange]);

  const deleteLayer = useCallback(
    (id: string) => {
      commitChange((prev) => ({
        ...prev,
        photos: prev.photos.filter((p) => p.id !== id),
        texts: prev.texts.filter((t) => t.id !== id),
        layerOrder: prev.layerOrder.filter((lid) => lid !== id)
      }));
      if (selectedItem?.type === 'layer' && selectedItem.id === id) {
        setSelectedItem(null);
      }
    },
    [commitChange, selectedItem]
  );

  // Keyboard shortcuts: Ctrl+Z, Ctrl+Y, Ctrl+C, Ctrl+V, Delete
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;

      const mod = e.ctrlKey || e.metaKey;
      if (mod && e.key.toLowerCase() === 'z' && !e.shiftKey) {
        e.preventDefault();
        handleUndo();
      } else if ((mod && e.key.toLowerCase() === 'y') || (mod && e.shiftKey && e.key.toLowerCase() === 'z')) {
        e.preventDefault();
        handleRedo();
      } else if (mod && e.key.toLowerCase() === 'c') {
        e.preventDefault();
        handleCopySelected();
      } else if (mod && e.key.toLowerCase() === 'v') {
        e.preventDefault();
        handlePaste();
      } else if ((e.key === 'Delete' || e.key === 'Backspace') && selectedItem?.type === 'layer') {
        e.preventDefault();
        deleteLayer(selectedItem.id);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [deleteLayer, handleCopySelected, handlePaste, handleRedo, handleUndo, selectedItem]);

  const handleSelectItemFromCanvas = (item: JacketSelectedItem) => {
    setSelectedItem(item);
    if (!item) return;
    if (item.type === 'top') setActiveTab('top');
    else if (item.type === 'bottom') setActiveTab('bottom');
    else {
      const isPhoto = project.photos.some((p) => p.id === item.id);
      setActiveTab(isPhoto ? 'photos' : 'text');
    }
  };

  const handleUploadPhoto = async (file: File, role: PhotoRole) => {
    try {
      const originalDataUrl = await fileToNormalizedDataUrl(file, 1280);
      const id = crypto.randomUUID();
      const defaultPos =
        role === 'host'
          ? { x: 0.16, y: 0.87 }
          : role === 'guest'
          ? { x: 0.84, y: 0.87 }
          : role === 'speaker'
          ? { x: 0.16, y: 0.11 }
          : { x: 0.84, y: 0.11 };

      const newPhoto: JacketPhotoLayer = {
        id,
        kind: 'photo',
        name: file.name.replace(/\.[^.]+$/, '').slice(0, 18) || `${role} Photo`,
        role,
        originalUrl: originalDataUrl,
        cutoutUrl: null,
        useCutout: true,
        bgRemovalStatus: 'processing',
        visible: true,
        locked: false,
        x: defaultPos.x,
        y: defaultPos.y,
        scale: 0.24,
        rotation: 0,
        flipX: false,
        opacity: 1,
        cropShape: 'free',
        cropTop: 0,
        cropBottom: 0,
        cropLeft: 0,
        cropRight: 0,
        outlineWidth: 2,
        outlineColor: '#fbbf24',
        shadowBlur: 10,
        shadowColor: 'rgba(0,0,0,0.75)',
        glowEnabled: false,
        glowColor: '#fbbf24',
        glowBlur: 14
      };

      commitChange((prev) => ({
        ...prev,
        photos: [...prev.photos, newPhoto],
        layerOrder: [...prev.layerOrder, id]
      }));
      setSelectedItem({ type: 'layer', id });

      const result = await removePhotoBackground(originalDataUrl, 0.45);
      setProject((prev) => ({
        ...prev,
        photos: prev.photos.map((p) =>
          p.id === id
            ? {
                ...p,
                cutoutUrl: result.cutoutDataUrl,
                useCutout: true,
                bgRemovalStatus: 'done',
                bgRemovalMethod: result.methodLabel
              }
            : p
        )
      }));
    } catch (err) {
      setStudioNotice(err instanceof Error ? err.message : 'Failed to process photo.');
    }
  };

  const handleRerunBgRemoval = async (id: string, tightness: number) => {
    const target = project.photos.find((p) => p.id === id);
    if (!target) return;
    setProject((prev) => ({
      ...prev,
      photos: prev.photos.map((p) => (p.id === id ? { ...p, bgRemovalStatus: 'processing' } : p))
    }));
    try {
      const res = await removePhotoBackground(target.originalUrl, tightness);
      setProject((prev) => ({
        ...prev,
        photos: prev.photos.map((p) =>
          p.id === id
            ? {
                ...p,
                cutoutUrl: res.cutoutDataUrl,
                useCutout: true,
                bgRemovalStatus: 'done',
                bgRemovalMethod: res.methodLabel
              }
            : p
        )
      }));
    } catch {
      setProject((prev) => ({
        ...prev,
        photos: prev.photos.map((p) => (p.id === id ? { ...p, bgRemovalStatus: 'failed' } : p))
      }));
    }
  };

  const handleAddText = (role: JacketTextRole, language: JacketLanguage) => {
    const langMeta = JACKET_LANGUAGES.find((l) => l.id === language) || JACKET_LANGUAGES[0];
    const samples: Record<JacketLanguage, Record<JacketTextRole, string>> = {
      urdu: {
        headline: 'اہم پیغام • اس ویڈیو کو آخر تک دیکھیں',
        islamic_title: 'دل کو بدل دینے والا بیان • ضرور سنیں',
        breaking: 'بریکنگ نیوز • بڑا اعلان سامنے آگیا',
        host_name: 'میزبان: نام لکھیں',
        guest_name: 'مہمان: نام لکھیں',
        social_handle: '@YourUrduChannel',
        custom: 'اپنا متن یہاں لکھیں'
      },
      arabic: {
        headline: 'مَقْطَعٌ مُمَيَّزٌ • شَاهِدْ حَتَّى النِّهَايَة',
        islamic_title: 'بِسْمِ اللّٰهِ • تَذْكِرَةٌ قَلْبِيَّةٌ',
        breaking: 'خَبَرٌ عَاجِلٌ الْآن',
        host_name: 'المُقَدِّم: الاسم',
        guest_name: 'الضَّيْف: الاسم',
        social_handle: '@ArabicStudio',
        custom: 'اكتب النص هنا'
      },
      punjabi: {
        headline: 'آخیر تیکر ویکھو • کمال دی گل',
        islamic_title: 'سوہنا اسلامی پیغام • ضرور سنو',
        breaking: 'وڈی خبر سامنے آ گئی',
        host_name: 'میزبان: ناں لکھو',
        guest_name: 'مہمان: ناں لکھو',
        social_handle: '@PunjabiReels',
        custom: 'اپنی گل ایتھے لکھو'
      },
      hindi: {
        headline: 'बड़ी खबर • अंत तक ज़रूर देखें',
        islamic_title: 'दिल को छू लेने वाला संदेश',
        breaking: 'ब्रेकिंग न्यूज़ • अभी देखें',
        host_name: 'होस्ट: नाम लिखें',
        guest_name: 'मेहमान: नाम लिखें',
        social_handle: '@HindiStudio',
        custom: 'यहाँ लिखें'
      },
      english: {
        headline: 'WATCH TILL THE END 🔥',
        islamic_title: 'HEART-TOUCHING REMINDER',
        breaking: '⚡ BREAKING UPDATE',
        host_name: 'HOST: NAME',
        guest_name: 'GUEST: NAME',
        social_handle: '@YourPageName',
        custom: 'Type Your Text'
      }
    };

    const yPos =
      role === 'host_name' || role === 'guest_name' || role === 'social_handle' ? 0.9 : 0.1;
    const xPos = role === 'host_name' ? 0.28 : role === 'guest_name' ? 0.72 : 0.5;
    const newId = crypto.randomUUID();
    const layer: JacketTextLayer = {
      id: newId,
      kind: 'text',
      name: role.replace('_', ' ').toUpperCase(),
      role,
      language,
      text: samples[language][role],
      visible: true,
      locked: false,
      x: xPos,
      y: yPos,
      maxWidthRatio: role === 'host_name' || role === 'guest_name' ? 0.44 : 0.88,
      fontFamily: langMeta.defaultFont,
      fontSize: role === 'social_handle' ? 18 : role === 'host_name' || role === 'guest_name' ? 21 : 30,
      bold: true,
      italic: false,
      align: 'center',
      color: role === 'breaking' ? '#facc15' : '#ffffff',
      gradientEnabled: false,
      gradientStart: '#ffffff',
      gradientEnd: '#facc15',
      strokeWidth: 2,
      strokeColor: '#000000',
      shadowBlur: 8,
      shadowColor: 'rgba(0,0,0,0.85)',
      bgPillEnabled: role === 'breaking' || role === 'host_name' || role === 'guest_name',
      bgPillColor: role === 'breaking' ? '#dc2626' : role === 'host_name' ? '#1d4ed8' : '#065f46',
      rotation: 0,
      opacity: 1
    };

    commitChange((prev) => ({
      ...prev,
      texts: [...prev.texts, layer],
      layerOrder: [...prev.layerOrder, newId]
    }));
    setSelectedItem({ type: 'layer', id: newId });
  };

  const handleApplyTemplate = (template: JacketStudioTemplate) => {
    commitChange((prev) => instantiateJacketTemplate(template, prev.photos));
    setSelectedItem({ type: 'top' });
    setStudioNotice(`Loaded "${template.name}" template — all layers are editable.`);
  };

  const handleRunAiPrompt = async (prompt: string) => {
    setIsAiBusy(true);
    try {
      const res = await runAiJacketDesigner(prompt, project);
      commitChange(() => res.project);
      setAiSummary(res.summary);
    } finally {
      setIsAiBusy(false);
    }
  };

  const handleExport = async (format: 'png' | 'jpg') => {
    setIsExporting(true);
    setStudioNotice(null);
    try {
      const spec = JACKET_RESOLUTION_SPECS[resolution];
      const out = await exportJacketImageBlob({
        project,
        width: spec.width,
        height: spec.height,
        format
      });
      setExportedPreview((prev) => {
        if (prev?.url) URL.revokeObjectURL(prev.url);
        return { url: out.url, fileName: out.fileName, sizeBytes: out.blob.size, format };
      });
    } catch (err) {
      setStudioNotice(err instanceof Error ? err.message : 'Export failed.');
    } finally {
      setIsExporting(false);
    }
  };

  const handleSaveProject = () => {
    const updatedList = [project, ...savedProjects.filter((p) => p.id !== project.id)].slice(0, 12);
    setSavedProjects(updatedList);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(updatedList));
    } catch {
      // Ignore quota exceeded if photos are large; file download still succeeds
    }

    const blob = new Blob([JSON.stringify(project, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${(project.name || 'jacket-project').replace(/[^a-z0-9_-]+/gi, '_')}.clipcraft-jacket.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    setStudioNotice('Project saved locally and downloaded as editable .json file.');
  };

  const handleImportProjectFile = async (file: File) => {
    try {
      const txt = await file.text();
      const parsed = JSON.parse(txt) as JacketDesignProject;
      if (!parsed || !parsed.topJacket || !parsed.bottomJacket) {
        throw new Error('Invalid ClipCraft Jacket project file.');
      }
      commitChange(() => ({ ...parsed, updatedAt: Date.now() }));
      setSelectedItem({ type: 'top' });
      setStudioNotice(`Imported "${parsed.name || file.name}"`);
    } catch (err) {
      setStudioNotice(err instanceof Error ? err.message : 'Could not import project file.');
    }
  };

  const handleSendToVideoEditor = async () => {
    if (!onUseJacketInVideoEditor) return;
    setIsExporting(true);
    try {
      const out = await exportJacketImageBlob({
        project,
        width: 1080,
        height: 1920,
        format: 'png'
      });
      onUseJacketInVideoEditor(out.url, project.name);
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="simple-shell">
      {/* Studio Header */}
      <header className="simple-topbar">
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <button type="button" className="btn btn-ghost" onClick={onExitToVideoEditor}>
            <ArrowLeft size={16} /> Back to Video Studio
          </button>
          <div>
            <input
              type="text"
              className="input-field"
              style={{ minHeight: 38, padding: '4px 10px', fontSize: 13.5, fontWeight: 700, width: 210 }}
              value={project.name}
              onChange={(e) => setProject((p) => ({ ...p, name: e.target.value }))}
              aria-label="Jacket project name"
            />
          </div>
        </div>

        {/* Design Tools Bar: Undo/Redo, Copy/Paste, Grid, Sample Video Transparency Check */}
        <div className="wrap-row">
          <button
            type="button"
            className="btn btn-ghost"
            disabled={undoStack.length === 0}
            onClick={handleUndo}
            title="Undo (Ctrl+Z)"
          >
            <Undo2 size={15} /> Undo
          </button>
          <button
            type="button"
            className="btn btn-ghost"
            disabled={redoStack.length === 0}
            onClick={handleRedo}
            title="Redo (Ctrl+Y)"
          >
            <Redo2 size={15} /> Redo
          </button>
          <button
            type="button"
            className="btn btn-ghost"
            disabled={selectedItem?.type !== 'layer'}
            onClick={handleCopySelected}
            title="Copy selected layer (Ctrl+C)"
          >
            <Copy size={15} />
          </button>
          <button
            type="button"
            className="btn btn-ghost"
            disabled={!clipboardLayer}
            onClick={handlePaste}
            title="Paste layer (Ctrl+V)"
          >
            <ClipboardPaste size={15} />
          </button>
          <button
            type="button"
            className={`chip ${showGrid ? 'active' : ''}`}
            onClick={() => setShowGrid((g) => !g)}
          >
            <Grid size={13} /> Grid
          </button>
          <button
            type="button"
            className={`chip indigo ${previewSampleVideo ? 'active' : ''}`}
            onClick={() => setPreviewSampleVideo((v) => !v)}
          >
            <Film size={13} /> {previewSampleVideo ? 'Sample Video: ON' : 'Test Transparency'}
          </button>
          {onUseJacketInVideoEditor && (
            <button
              type="button"
              className="btn btn-secondary"
              onClick={handleSendToVideoEditor}
              disabled={isExporting}
            >
              <Film size={15} /> Use in Video Editor
            </button>
          )}
        </div>
      </header>

      {/* 7 Easy Controls Navigation Bar */}
      <div className="jacket-studio-nav">
        <button
          type="button"
          className={`five-btn ${activeTab === 'templates' ? 'active' : ''}`}
          onClick={() => setActiveTab('templates')}
        >
          <Palette size={15} /> 1. Choose Template
        </button>
        <button
          type="button"
          className={`five-btn ${activeTab === 'top' ? 'active' : ''}`}
          onClick={() => {
            setActiveTab('top');
            setSelectedItem({ type: 'top' });
          }}
        >
          <PanelTop size={15} /> 2. Edit Top Jacket
        </button>
        <button
          type="button"
          className={`five-btn ${activeTab === 'bottom' ? 'active' : ''}`}
          onClick={() => {
            setActiveTab('bottom');
            setSelectedItem({ type: 'bottom' });
          }}
        >
          <PanelBottom size={15} /> 3. Edit Bottom Jacket
        </button>
        <button
          type="button"
          className={`five-btn ${activeTab === 'photos' ? 'active' : ''}`}
          onClick={() => setActiveTab('photos')}
        >
          <UserPlus size={15} /> 4. Add Host / Guest Photos
        </button>
        <button
          type="button"
          className={`five-btn ${activeTab === 'text' ? 'active' : ''}`}
          onClick={() => setActiveTab('text')}
        >
          <Type size={15} /> 5. Add Text
        </button>
        <button
          type="button"
          className={`five-btn ${activeTab === 'colors' ? 'active' : ''}`}
          onClick={() => setActiveTab('colors')}
        >
          <Sparkles size={15} /> 6. Change Colors
        </button>
        <button
          type="button"
          className={`five-btn export ${activeTab === 'export' ? 'active' : ''}`}
          onClick={() => setActiveTab('export')}
        >
          <Download size={15} /> 7. Download PNG
        </button>
        <button
          type="button"
          className={`five-btn ${activeTab === 'layers_ai' ? 'active' : ''}`}
          onClick={() => setActiveTab('layers_ai')}
        >
          <Layers size={15} /> Layers &amp; AI
        </button>
      </div>

      {studioNotice && (
        <div className="simple-notice" role="status">
          <span>{studioNotice}</span>
          <button type="button" className="chip" onClick={() => setStudioNotice(null)}>
            Dismiss
          </button>
        </div>
      )}

      {/* Two-Column Canvas + Active Studio Panel */}
      <main className="simple-main">
        <section className="simple-preview-col">
          <div className="reel-stage-card">
            <div className="reel-stage-header">
              <span className="badge safe">1080 × 1920 Transparent PNG Studio</span>
              <span style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>
                Drag layers • Pull edges to resize
              </span>
            </div>

            <JacketDesignerCanvas
              project={project}
              selectedItem={selectedItem}
              showGrid={showGrid}
              previewOverSampleVideo={previewSampleVideo}
              onSelectItem={handleSelectItemFromCanvas}
              onChangeProjectLive={(updater) => setProject((prev) => updater(prev))}
              onCommitDragHistory={(snap) => {
                setUndoStack((u) => [...u.slice(-39), snap]);
                setRedoStack([]);
              }}
            />

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <span style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>
                Center area stays 100% transparent in exported PNG for CapCut &amp; Premiere Pro.
              </span>
              <button
                type="button"
                className="btn btn-primary"
                style={{ minHeight: 38, padding: '6px 12px', fontSize: 12 }}
                onClick={() => {
                  setActiveTab('export');
                  void handleExport('png');
                }}
              >
                <Download size={14} /> Quick Export PNG
              </button>
            </div>
          </div>
        </section>

        <section className="simple-controls-col">
          {activeTab === 'templates' && (
            <JacketTemplatesGallery onApplyTemplate={handleApplyTemplate} />
          )}

          {activeTab === 'top' && (
            <JacketPanelControls
              panel={project.topJacket}
              onUpdate={(patch) =>
                commitChange((prev) => ({ ...prev, topJacket: { ...prev.topJacket, ...patch } }))
              }
              onResetLayout={() =>
                commitChange((prev) => ({
                  ...prev,
                  topJacket: { ...prev.topJacket, heightRatio: 0.18, widthRatio: 1, offsetX: 0, offsetY: 0 }
                }))
              }
            />
          )}

          {activeTab === 'bottom' && (
            <JacketPanelControls
              panel={project.bottomJacket}
              onUpdate={(patch) =>
                commitChange((prev) => ({
                  ...prev,
                  bottomJacket: { ...prev.bottomJacket, ...patch }
                }))
              }
              onResetLayout={() =>
                commitChange((prev) => ({
                  ...prev,
                  bottomJacket: { ...prev.bottomJacket, heightRatio: 0.18, widthRatio: 1, offsetX: 0, offsetY: 0 }
                }))
              }
            />
          )}

          {activeTab === 'colors' && (
            <div className="studio-panel-stack">
              <div className="panel-card" style={{ display: 'flex', gap: 8 }}>
                <button
                  type="button"
                  className={`btn ${colorSection === 'top' ? 'btn-primary' : 'btn-ghost'}`}
                  style={{ flex: 1 }}
                  onClick={() => setColorSection('top')}
                >
                  Top Jacket Colors
                </button>
                <button
                  type="button"
                  className={`btn ${colorSection === 'bottom' ? 'btn-primary' : 'btn-ghost'}`}
                  style={{ flex: 1 }}
                  onClick={() => setColorSection('bottom')}
                >
                  Bottom Jacket Colors
                </button>
              </div>
              <JacketPanelControls
                panel={colorSection === 'top' ? project.topJacket : project.bottomJacket}
                focusColorsOnly
                onUpdate={(patch) =>
                  commitChange((prev) =>
                    colorSection === 'top'
                      ? { ...prev, topJacket: { ...prev.topJacket, ...patch } }
                      : { ...prev, bottomJacket: { ...prev.bottomJacket, ...patch } }
                  )
                }
                onResetLayout={() => undefined}
              />
            </div>
          )}

          {activeTab === 'photos' && (
            <JacketPhotoControls
              photos={project.photos}
              selectedLayerId={selectedItem?.type === 'layer' ? selectedItem.id : null}
              onUploadPhoto={handleUploadPhoto}
              onSelectLayer={(id) => setSelectedItem({ type: 'layer', id })}
              onUpdatePhoto={(id, patch) =>
                commitChange((prev) => ({
                  ...prev,
                  photos: prev.photos.map((p) => (p.id === id ? { ...p, ...patch } : p))
                }))
              }
              onRerunBgRemoval={handleRerunBgRemoval}
              onDeletePhoto={deleteLayer}
            />
          )}

          {activeTab === 'text' && (
            <JacketTextControls
              texts={project.texts}
              selectedLayerId={selectedItem?.type === 'layer' ? selectedItem.id : null}
              onAddText={handleAddText}
              onSelectLayer={(id) => setSelectedItem({ type: 'layer', id })}
              onUpdateText={(id, patch) =>
                commitChange((prev) => ({
                  ...prev,
                  texts: prev.texts.map((t) => (t.id === id ? { ...t, ...patch } : t))
                }))
              }
              onDeleteText={deleteLayer}
            />
          )}

          {activeTab === 'layers_ai' && (
            <JacketAiAndLayersPanel
              project={project}
              selectedItem={selectedItem}
              isAiBusy={isAiBusy}
              aiSummary={aiSummary}
              onRunAiPrompt={handleRunAiPrompt}
              onSelectItem={handleSelectItemFromCanvas}
              onToggleJacketProp={(which, field) =>
                commitChange((prev) =>
                  which === 'top'
                    ? { ...prev, topJacket: { ...prev.topJacket, [field]: !prev.topJacket[field] } }
                    : { ...prev, bottomJacket: { ...prev.bottomJacket, [field]: !prev.bottomJacket[field] } }
                )
              }
              onToggleLayerProp={(id, field) =>
                commitChange((prev) => ({
                  ...prev,
                  photos: prev.photos.map((p) => (p.id === id ? { ...p, [field]: !p[field] } : p)),
                  texts: prev.texts.map((t) => (t.id === id ? { ...t, [field]: !t[field] } : t))
                }))
              }
              onMoveLayerOrder={(id, dir) =>
                commitChange((prev) => {
                  const arr = [...prev.layerOrder];
                  const idx = arr.indexOf(id);
                  if (idx === -1) return prev;
                  const target = dir === 'up' ? idx + 1 : idx - 1;
                  if (target < 0 || target >= arr.length) return prev;
                  [arr[idx], arr[target]] = [arr[target], arr[idx]];
                  return { ...prev, layerOrder: arr };
                })
              }
              onDuplicateLayer={duplicateLayer}
              onDeleteLayer={deleteLayer}
            />
          )}

          {activeTab === 'export' && (
            <JacketExportPanel
              resolution={resolution}
              isExporting={isExporting}
              exportedPreview={exportedPreview}
              savedProjects={savedProjects}
              onSelectResolution={setResolution}
              onExportPng={() => handleExport('png')}
              onExportJpg={() => handleExport('jpg')}
              onSaveProject={handleSaveProject}
              onImportProjectFile={handleImportProjectFile}
              onLoadSavedProject={(sp) => {
                commitChange(() => sp);
                setSelectedItem({ type: 'top' });
                setStudioNotice(`Loaded saved project "${sp.name}"`);
              }}
            />
          )}
        </section>
      </main>
    </div>
  );
};
