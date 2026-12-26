export interface ResizedImage {
  blob: Blob;
  width: number;
  height: number;
  filename: string;
}

const MAX_LONG_SIDE = 1600;

/**
 * Resizes an image file in the browser to at most 1600px on its long side.
 * Drawing to a fresh canvas also strips EXIF/location metadata.
 */
export async function resizeImageForUpload(
  file: File
): Promise<ResizedImage> {
  const bitmapUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error(`Could not read ${file.name}`));
      el.src = bitmapUrl;
    });

    const srcWidth = img.naturalWidth || img.width;
    const srcHeight = img.naturalHeight || img.height;

    if (!srcWidth || !srcHeight) {
      throw new Error(`Invalid image dimensions for ${file.name}`);
    }

    const scale = Math.min(1, MAX_LONG_SIDE / Math.max(srcWidth, srcHeight));
    const width = Math.max(1, Math.round(srcWidth * scale));
    const height = Math.max(1, Math.round(srcHeight * scale));

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      throw new Error("Canvas is not supported in this browser");
    }

    ctx.drawImage(img, 0, 0, width, height);

    const blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (b) => {
          if (b) resolve(b);
          else reject(new Error("Could not encode image"));
        },
        "image/jpeg",
        0.85
      );
    });

    const baseName = file.name.replace(/\.[^.]+$/, "") || "photo";
    return {
      blob,
      width,
      height,
      filename: `${baseName}.jpg`,
    };
  } finally {
    URL.revokeObjectURL(bitmapUrl);
  }
}
