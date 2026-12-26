/**
 * Center-crop and compress any image file to an exact 4:6 portrait JPEG data URL.
 * Keeps student photos lightweight (~8-14 KB at 180x270) so localStorage stays healthy.
 */
export function resizeImageTo4x6(
  file,
  { width = 180, height = 270, quality = 0.74 } = {}
) {
  return new Promise((resolve, reject) => {
    if (!file || !file.type?.startsWith('image/')) {
      reject(new Error('សូមជ្រើសរើសឯកសាររូបភាព (JPG, PNG, WEBP)'));
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => reject(new Error('មិនអាចអានឯកសាររូបភាពបានទេ'));
    reader.onload = e => {
      const img = new Image();
      img.onerror = () => reject(new Error('រូបភាពមិនត្រឹមត្រូវ ឬខូចទ្រង់ទ្រាយ'));
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Browser មិនគាំទ្រការបំលែងរូបភាពទេ'));
          return;
        }

        // Fill white background for transparent PNGs
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, width, height);

        const imgAspect = img.width / img.height;
        const targetAspect = width / height; // 4/6

        let sx = 0;
        let sy = 0;
        let sWidth = img.width;
        let sHeight = img.height;

        if (imgAspect > targetAspect) {
          sWidth = img.height * targetAspect;
          sx = (img.width - sWidth) / 2;
        } else {
          sHeight = img.width / targetAspect;
          sy = (img.height - sHeight) / 2;
        }

        ctx.drawImage(img, sx, sy, sWidth, sHeight, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.src = String(e.target.result);
    };
    reader.readAsDataURL(file);
  });
}
