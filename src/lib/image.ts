export async function compressImageFile(
  file: File,
  maxDimension: number = 1280,
  quality: number = 0.84
): Promise<{ dataUrl: string; mimeType: string }> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Could not read selected image file."));
    reader.onload = () => {
      const result = typeof reader.result === "string" ? reader.result : "";
      if (!result) {
        reject(new Error("Empty image data."));
        return;
      }

      const img = new Image();
      img.onerror = () => reject(new Error("Invalid or unsupported image format."));
      img.onload = () => {
        let { width, height } = img;
        if (width > maxDimension || height > maxDimension) {
          if (width >= height) {
            height = Math.round((height * maxDimension) / width);
            width = maxDimension;
          } else {
            width = Math.round((width * maxDimension) / height);
            height = maxDimension;
          }
        }

        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          resolve({ dataUrl: result, mimeType: file.type || "image/jpeg" });
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        const dataUrl = canvas.toDataURL("image/jpeg", quality);
        resolve({ dataUrl, mimeType: "image/jpeg" });
      };
      img.src = result;
    };
    reader.readAsDataURL(file);
  });
}

export async function urlToCompressedDataUrl(
  url: string,
  maxDimension: number = 1024,
  quality: number = 0.82
): Promise<{ dataUrl: string; mimeType: string }> {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Failed to load sample image (${response.status}).`);
  }
  const blob = await response.blob();
  const file = new File([blob], "sample.jpg", { type: blob.type || "image/jpeg" });
  return compressImageFile(file, maxDimension, quality);
}

export function createThumbnailDataUrl(
  sourceDataUrl: string,
  maxWidth: number = 320
): Promise<string> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onerror = () => resolve(sourceDataUrl);
    img.onload = () => {
      const ratio = img.width > maxWidth ? maxWidth / img.width : 1;
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(img.width * ratio);
      canvas.height = Math.round(img.height * ratio);
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        resolve(sourceDataUrl);
        return;
      }
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      resolve(canvas.toDataURL("image/jpeg", 0.7));
    };
    img.src = sourceDataUrl;
  });
}
