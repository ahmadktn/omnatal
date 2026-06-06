import { Buffer } from 'buffer';
import * as jpeg from 'jpeg-js';

export function getAverageRGB(base64Image: string) {
  try {
    const rawImageData = Buffer.from(base64Image, 'base64');
    const jpegData = jpeg.decode(rawImageData, { useTArray: true });
    
    let totalRed = 0;
    let totalGreen = 0;
    let totalBlue = 0;
    const pixels = jpegData.width * jpegData.height;
    
    for (let i = 0; i < pixels * 4; i += 4) {
      totalRed += jpegData.data[i];
      totalGreen += jpegData.data[i + 1];
      totalBlue += jpegData.data[i + 2];
    }
    
    return {
      r: totalRed / pixels,
      g: totalGreen / pixels,
      b: totalBlue / pixels,
    };
  } catch (err) {
    console.error("Error decoding JPEG", err);
    return { r: 0, g: 0, b: 0 };
  }
}

export function processPallor(base64Image: string): string {
  const { r, g, b } = getAverageRGB(base64Image);
  if (r === 0 && g === 0) return 'Normal';

  // Based on train_pallor_model.py:
  // Normal: ~[200, 50, 50]
  // Mild: ~[220, 120, 120]
  // Severe: ~[240, 200, 200]
  
  // We determine pallor by how "white/pale" the eyelid is (high green/blue means it's pale, low green/blue means it's healthy pink/red)
  const averageNonRed = (g + b) / 2;
  
  if (averageNonRed > 160) {
    return 'Severe Anaemia';
  } else if (averageNonRed > 85) {
    return 'Mild Anaemia';
  } else {
    return 'Normal';
  }
}
