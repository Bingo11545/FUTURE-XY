/**
 * Compresses a chosen photo in the browser before it is sent to the API.
 *
 * The API accepts only a small base64 JPEG/PNG/WebP data URL, so the file is
 * resized and re-encoded here. Nothing is uploaded to a public folder and the
 * original file never leaves the device.
 */
const MAX_CHARS = 130000;
const ALLOWED = ['image/jpeg', 'image/png', 'image/webp'];

function loadImage(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const image = new Image();
    image.onload = () => {
      URL.revokeObjectURL(url);
      resolve(image);
    };
    image.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('That image could not be read. Choose another file.'));
    };
    image.src = url;
  });
}

export async function preparePhoto(file) {
  if (!file) return '';

  if (!ALLOWED.includes(file.type)) {
    throw new Error('Choose a JPG, PNG or WebP image.');
  }

  if (file.size > 8 * 1024 * 1024) {
    throw new Error('Choose an image under 8 MB.');
  }

  const image = await loadImage(file);
  const attempts = [
    { width: 1000, quality: 0.82 },
    { width: 900, quality: 0.72 },
    { width: 760, quality: 0.62 },
    { width: 640, quality: 0.55 },
    { width: 520, quality: 0.5 },
    { width: 420, quality: 0.45 },
  ];

  for (const attempt of attempts) {
    const ratio = Math.min(1, attempt.width / image.naturalWidth);
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(image.naturalWidth * ratio));
    canvas.height = Math.max(1, Math.round(image.naturalHeight * ratio));

    const context = canvas.getContext('2d');
    // White base keeps transparent PNGs from turning black in the JPEG.
    context.fillStyle = '#ffffff';
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(image, 0, 0, canvas.width, canvas.height);

    const dataUrl = canvas.toDataURL('image/jpeg', attempt.quality);
    if (dataUrl.length <= MAX_CHARS) return dataUrl;
  }

  throw new Error('That photo is still too large after compression. Choose a smaller image.');
}
