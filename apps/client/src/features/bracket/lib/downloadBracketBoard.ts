import { toPng } from 'html-to-image';
import { serverApiBase } from '@/lib/env';
import { supabase } from '@/lib/supabase';

const coverCache = new Map<string, string>();

async function coverDataUrl(src: string, token: string): Promise<string | null> {
  const cached = coverCache.get(src);
  if (cached) return cached;
  const response = await fetch(`${serverApiBase()}/library/covers?url=${encodeURIComponent(src)}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!response.ok) return null;
  const blob = await response.blob();
  const data = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('cover'));
    reader.readAsDataURL(blob);
  });
  coverCache.set(src, data);
  return data;
}

/** Catalogue covers are cross-origin. Pull them through our API so the PNG can paint them. */
async function inlineCovers(root: HTMLElement): Promise<void> {
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;
  if (!token) return;
  const images = [...root.querySelectorAll('img')];
  await Promise.all(
    images.map(async (img) => {
      const src = img.getAttribute('src');
      if (!src || src.startsWith('data:') || src.startsWith('blob:')) return;
      const dataUrl = await coverDataUrl(src, token).catch(() => null);
      if (dataUrl) img.src = dataUrl;
    }),
  );
}

/** Background-clipped wordmarks export as empty text. Paint them with the brand color. */
function paintWordmark(root: HTMLElement): void {
  const styles = getComputedStyle(document.documentElement);
  const primary = styles.getPropertyValue('--primary').trim();
  const accent = styles.getPropertyValue('--accent').trim();
  for (const node of root.querySelectorAll<HTMLElement>('.gradient-text')) {
    node.style.background = 'none';
    node.style.webkitTextFillColor = `hsl(${primary})`;
    node.style.color = `hsl(${primary})`;
  }
  if (!accent) return;
  for (const node of root.querySelectorAll<HTMLElement>('.eq')) {
    node.style.color = `hsl(${accent})`;
  }
}

function coverPlaceholder(): string {
  const canvas = document.createElement('canvas');
  canvas.width = 8;
  canvas.height = 8;
  const context = canvas.getContext('2d');
  if (!context) return '';
  context.fillStyle = 'hsl(266 22% 16%)';
  context.fillRect(0, 0, 8, 8);
  return canvas.toDataURL('image/png');
}

/** Saves the bracket tree as a PNG. The camera chrome stays out of the picture. */
export async function downloadBracketBoard(node: HTMLElement, filename: string): Promise<void> {
  const host = document.createElement('div');
  host.setAttribute('aria-hidden', 'true');
  host.style.cssText = 'position:fixed;left:0;top:0;z-index:-1;opacity:0;pointer-events:none;';
  const clone = node.cloneNode(true) as HTMLElement;
  host.appendChild(clone);
  document.body.appendChild(host);
  try {
    await inlineCovers(clone);
    paintWordmark(clone);
    const raw = getComputedStyle(document.documentElement).getPropertyValue('--background').trim();
    const backgroundColor = raw ? `hsl(${raw})` : 'hsl(265 25% 7%)';
    const width = clone.scrollWidth;
    const height = clone.scrollHeight;
    const longest = Math.max(width, height);
    const pixelRatio = longest > 2400 ? 1 : 2;
    const cap = Math.min(1, 4096 / Math.max(longest, 1));
    const options = {
      backgroundColor,
      pixelRatio,
      cacheBust: false,
      imagePlaceholder: coverPlaceholder(),
      canvasWidth: Math.max(1, Math.round(width * cap * pixelRatio)),
      canvasHeight: Math.max(1, Math.round(height * cap * pixelRatio)),
    };
    const dataUrl = await toPng(clone, options).catch(() =>
      toPng(clone, { ...options, skipFonts: true, fontEmbedCSS: '' }),
    );
    const link = document.createElement('a');
    link.href = dataUrl;
    link.download = filename;
    link.click();
  } finally {
    host.remove();
  }
}

export function bracketPngName(title: string | null | undefined): string {
  const safe = (title ?? 'bracket')
    .replace(/[^\p{L}\p{N}]+/gu, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
  return `aniquizz-${safe || 'bracket'}.png`;
}
