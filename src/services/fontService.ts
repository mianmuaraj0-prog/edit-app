import { CustomFontAsset, FONT_FAMILIES, FontFamilyKey } from '../types/editor';

const CUSTOM_FONTS_STORAGE_KEY = 'clipcraft_custom_fonts_v1';
const loadedFamilies = new Set<string>();

export async function registerFontAssetInDocument(font: CustomFontAsset): Promise<void> {
  if (loadedFamilies.has(font.family)) return;
  try {
    const face = new FontFace(font.family, `url(${font.dataUrl})`);
    const loaded = await face.load();
    document.fonts.add(loaded);
    loadedFamilies.add(font.family);
  } catch {
    // Fallback gracefully if font binary cannot parse
  }
}

export function loadCustomFonts(): CustomFontAsset[] {
  try {
    const raw = window.localStorage.getItem(CUSTOM_FONTS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const list = parsed as CustomFontAsset[];
    list.forEach((f) => {
      registerFontAssetInDocument(f).catch(() => undefined);
    });
    return list;
  } catch {
    return [];
  }
}

export async function importCustomFontFile(file: File): Promise<{
  asset: CustomFontAsset;
  allFonts: CustomFontAsset[];
}> {
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') resolve(reader.result);
      else reject(new Error('Could not read font file.'));
    };
    reader.onerror = () => reject(new Error('Font file read error.'));
    reader.readAsDataURL(file);
  });

  const cleanName = file.name.replace(/\.[^.]+$/, '').slice(0, 28) || 'Custom Font';
  const family = `ClipCraftFont_${Date.now().toString(36)}`;
  const asset: CustomFontAsset = {
    id: crypto.randomUUID(),
    name: cleanName,
    family,
    dataUrl
  };

  await registerFontAssetInDocument(asset);

  const existing = loadCustomFonts();
  const next = [asset, ...existing].slice(0, 12);
  try {
    window.localStorage.setItem(CUSTOM_FONTS_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // ignore quota limits
  }
  return { asset, allFonts: next };
}

export function removeCustomFont(id: string): CustomFontAsset[] {
  const next = loadCustomFonts().filter((f) => f.id !== id);
  try {
    window.localStorage.setItem(CUSTOM_FONTS_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
  return next;
}

export function resolveFontSpec(
  key: FontFamilyKey,
  customFonts: CustomFontAsset[] = []
): { label: string; css: string; rtlDefault?: boolean } {
  const builtin = FONT_FAMILIES[key];
  if (builtin) return builtin;

  const custom = customFonts.find((f) => f.id === key || f.family === key);
  if (custom) {
    return {
      label: custom.name,
      css: `"${custom.family}", "Noto Nastaliq Urdu", "Plus Jakarta Sans", sans-serif`
    };
  }
  return FONT_FAMILIES.english_bold;
}
