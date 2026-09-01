import JSZip from 'jszip';
import { getAllPhotos } from './db';
import type { PhotoRecord } from './types';

/** Longest edge, in px, that a stored photo is resized down to. */
export const MAX_EDGE = 800;
/** JPEG quality used when re-encoding. */
export const JPEG_QUALITY = 0.7;

export interface CompressedImage {
  blob: Blob;
  width: number;
  height: number;
}

/**
 * Resize to at most 800px on the long edge and re-encode as JPEG at q=0.7.
 *
 * Returns a Blob rather than a data URL: a base64 string is ~33% larger than
 * the bytes it encodes, and storing thousands of them in IndexedDB is what
 * makes photo-heavy PWAs slow to open.
 */
export function compressImage(file: File | Blob): Promise<CompressedImage> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();

    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('Could not read that image'));
    };

    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      let { width, height } = img;

      if (width >= height && width > MAX_EDGE) {
        height = Math.round((height * MAX_EDGE) / width);
        width = MAX_EDGE;
      } else if (height > width && height > MAX_EDGE) {
        width = Math.round((width * MAX_EDGE) / height);
        height = MAX_EDGE;
      }

      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        reject(new Error('Canvas is unavailable'));
        return;
      }
      ctx.drawImage(img, 0, 0, width, height);

      canvas.toBlob(
        blob => {
          if (!blob) {
            reject(new Error('Could not compress that image'));
            return;
          }
          resolve({ blob, width, height });
        },
        'image/jpeg',
        JPEG_QUALITY
      );
    };

    img.src = objectUrl;
  });
}

/** Build a stable, sortable filename for a photo inside the export zip. */
export function photoFilename(p: PhotoRecord): string {
  const stamp = new Date(p.takenAt).toISOString().slice(0, 19).replace(/[:T]/g, '-');
  return `${p.slot}/${p.date}_${stamp}_${p.id}.jpg`;
}

/**
 * Zip every stored photo, foldered by slot.
 *
 * Kept separate from the JSON export so the JSON stays small: photos are the
 * only part of this dataset that runs to megabytes.
 */
export async function exportPhotosZip(): Promise<{ blob: Blob; count: number }> {
  const photos = await getAllPhotos();
  const zip = new JSZip();

  for (const p of photos) {
    zip.file(photoFilename(p), p.blob);
  }

  zip.file(
    'manifest.json',
    JSON.stringify(
      {
        exportedAt: new Date().toISOString(),
        count: photos.length,
        photos: photos.map(p => ({
          file: photoFilename(p),
          id: p.id,
          slot: p.slot,
          date: p.date,
          takenAt: p.takenAt,
          width: p.width,
          height: p.height,
          bytes: p.bytes,
          checkInId: p.checkInId,
        })),
      },
      null,
      2
    )
  );

  const blob = await zip.generateAsync({ type: 'blob', compression: 'STORE' });
  return { blob, count: photos.length };
}

/**
 * Object URL cache so a grid of photos does not leak a URL per render.
 * Callers get a stable URL per photo id for the lifetime of the page.
 */
const urlCache = new Map<string, string>();

export function photoObjectUrl(photo: PhotoRecord): string {
  const cached = urlCache.get(photo.id);
  if (cached) return cached;
  const url = URL.createObjectURL(photo.blob);
  urlCache.set(photo.id, url);
  return url;
}

export function releasePhotoUrl(id: string) {
  const url = urlCache.get(id);
  if (url) {
    URL.revokeObjectURL(url);
    urlCache.delete(id);
  }
}
