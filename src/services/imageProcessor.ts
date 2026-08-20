/**
 * OpenGomart - High Performance Client-Side Image Processor
 * Optimizes, resizes, and prepares fashion photos for fast IndexedDB storage
 */

export interface ProcessedImage {
  dataUrl: string;
  width: number;
  height: number;
  dominantColor?: string;
  sizeBytes: number;
}

/**
 * Resize and compress an image file to a lightweight data URL
 * Max dimension: 1080px, quality: 0.82 JPEG/WebP
 */
export async function processImageFile(file: File, maxDim = 1080, quality = 0.85): Promise<ProcessedImage> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Erreur de lecture du fichier image'));
    reader.onload = (e) => {
      const img = new Image();
      img.onerror = () => reject(new Error('Format d\'image non supporté'));
      img.onload = () => {
        let width = img.width;
        let height = img.height;

        // Calculate scaling
        if (width > maxDim || height > maxDim) {
          if (width > height) {
            height = Math.round((height * maxDim) / width);
            width = maxDim;
          } else {
            width = Math.round((width * maxDim) / height);
            height = maxDim;
          }
        }

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        if (!ctx) {
          return resolve({
            dataUrl: e.target?.result as string,
            width: img.width,
            height: img.height,
            sizeBytes: file.size,
          });
        }

        // Fill subtle neutral background in case of transparent PNGs
        ctx.fillStyle = '#1A1A1F';
        ctx.fillRect(0, 0, width, height);

        // Draw resized image
        ctx.drawImage(img, 0, 0, width, height);

        // Try to sample a representative color from center
        let dominantColor: string | undefined;
        try {
          const sampleSize = Math.min(20, width, height);
          const startX = Math.floor((width - sampleSize) / 2);
          const startY = Math.floor((height - sampleSize) / 2);
          const imgData = ctx.getImageData(startX, startY, sampleSize, sampleSize);
          let r = 0, g = 0, b = 0, count = 0;
          for (let i = 0; i < imgData.data.length; i += 4) {
            r += imgData.data[i];
            g += imgData.data[i + 1];
            b += imgData.data[i + 2];
            count++;
          }
          if (count > 0) {
            r = Math.round(r / count);
            g = Math.round(g / count);
            b = Math.round(b / count);
            dominantColor = `rgb(${r}, ${g}, ${b})`;
          }
        } catch {
          // ignore sampling errors
        }

        // Export as optimized JPEG
        const dataUrl = canvas.toDataURL('image/jpeg', quality);
        resolve({
          dataUrl,
          width,
          height,
          dominantColor,
          sizeBytes: Math.round((dataUrl.length * 3) / 4),
        });
      };
      img.src = e.target?.result as string;
    };
    reader.readAsDataURL(file);
  });
}

/**
 * Smart Category and Name extractor from file name
 */
export function analyzeFilename(filename: string): { name: string; category: string; color?: string } {
  const clean = filename
    .replace(/\.[^.]+$/, '')
    .replace(/[_\-]+/g, ' ')
    .replace(/^\d+/, '')
    .trim();

  const f = clean.toLowerCase();

  let category = 'hauts';
  if (/shirt|tshirt|t-shirt|chemise|pull|hoodie|sweat|top|blouse|polo|cardigan|gilet|cachemire/.test(f)) {
    category = 'hauts';
  } else if (/pant|jean|denim|short|skirt|jupe|legging|chino|jogging|cargo|bermuda/.test(f)) {
    category = 'bas';
  } else if (/dress|robe|combinaison|combi|salopette/.test(f)) {
    category = 'robes';
  } else if (/jacket|veste|manteau|coat|blazer|parka|doudoune|trench|perfecto|bomber|blouson/.test(f)) {
    category = 'vestes';
  } else if (/shoe|sneaker|boot|heel|chaussure|basket|mocassin|sandale|derbie|escarpin|bottine/.test(f)) {
    category = 'chaussures';
  } else if (/bag|sac|hat|chapeau|scarf|echarpe|foulard|belt|ceinture|accessoire|bijou|lunette/.test(f)) {
    category = 'accessoires';
  }

  let color: string | undefined;
  const colors = ['noir', 'blanc', 'gris', 'beige', 'crème', 'camel', 'marron', 'rouge', 'bordeaux', 'rose', 'bleu marine', 'bleu clair', 'bleu', 'vert', 'kaki', 'jaune', 'orange'];
  for (const c of colors) {
    if (f.includes(c)) {
      color = c;
      break;
    }
  }

  const name = clean
    .split(' ')
    .map(w => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
    .join(' ')
    .substring(0, 45) || 'Nouvelle pièce';

  return { name, category, color };
}
