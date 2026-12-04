// Images travel to the backend as base64 data URLs inside a JSON body, so the
// whole request is capped by Django's DATA_UPLOAD_MAX_MEMORY_SIZE (2.5 MB by
// default). Keep some room for the rest of the payload (description, links…).
export const UPLOAD_REQUEST_BUDGET = 2.5 * 1024 * 1024 - 128 * 1024;

// The backend stores member images as JPEG inside a 1920×1080 box
// (api/images.py resize_image), so anything bigger is wasted bandwidth.
const MAX_WIDTH = 1920;
const MAX_HEIGHT = 1080;
const MIN_SIDE = 320;
const INITIAL_QUALITY = 0.85;
const MIN_QUALITY = 0.6;
const SCALE_STEP = 0.8;

export const fitWithin = (width, height, maxWidth = MAX_WIDTH, maxHeight = MAX_HEIGHT) => {
  const ratio = Math.min(1, maxWidth / width, maxHeight / height);
  return { width: Math.round(width * ratio), height: Math.round(height * ratio) };
};

export const isDataURL = (value) => typeof value === "string" && value.startsWith("data:");

// Size the data URLs add to the request body; already-uploaded images are sent
// back as plain URLs and barely count.
export const dataURLsLength = (values) =>
  values.filter(isDataURL).reduce((total, value) => total + value.length, 0);

const loadImage = (file) =>
  new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = (error) => {
      URL.revokeObjectURL(url);
      reject(error);
    };
    img.src = url;
  });

const renderJPEG = (img, width, height, quality) => {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  // JPEG has no alpha: paint transparent PNG/GIF areas white instead of black
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, width, height);
  ctx.drawImage(img, 0, 0, width, height);
  return canvas.toDataURL("image/jpeg", quality);
};

// Downscales and re-encodes an image file as a JPEG data URL no longer than
// maxLength characters, lowering quality first and then dimensions.
export const compressImage = async (file, maxLength) => {
  const img = await loadImage(file);
  let { width, height } = fitWithin(img.naturalWidth, img.naturalHeight);
  let quality = INITIAL_QUALITY;

  for (;;) {
    const dataURL = renderJPEG(img, width, height, quality);
    if (dataURL.length <= maxLength || Math.min(width, height) <= MIN_SIDE) {
      return dataURL;
    }
    if (quality > MIN_QUALITY) {
      quality -= 0.1;
    } else {
      width = Math.round(width * SCALE_STEP);
      height = Math.round(height * SCALE_STEP);
    }
  }
};
