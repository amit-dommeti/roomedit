import { checkPhoto } from "./photo-check.mjs";
const maxBytes = 25 * 1024 * 1024;
const formatError =
  "Choose a JPEG, PNG, WebP, HEIC, HEIF or AVIF photo. Export other formats as JPEG or PNG first.";

// Trust the file signature, since a phone or drag-and-drop can supply a blank
// or stale MIME type. Limit the brand scan to the first ISO media box.
export async function photoType(file) {
  if (!file?.size || typeof file.slice !== "function")
    throw new Error("Choose a photo that isn’t empty.");
  if (file.size > maxBytes)
    throw new Error(
      "Choose a photo up to 25 MB. Try exporting a smaller copy.",
    );
  let bytes;
  try {
    bytes = new Uint8Array(await file.slice(0, 512).arrayBuffer());
  } catch {
    throw new Error(
      "Couldn’t read this file. Save a copy on this device and try again.",
    );
  }
  const tag = (offset) =>
    String.fromCharCode(...bytes.subarray(offset, offset + 4));
  if (bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255)
    return "image/jpeg";
  if ([137, 80, 78, 71, 13, 10, 26, 10].every((v, i) => bytes[i] === v))
    return "image/png";
  if (
    tag(0) === "RIFF" &&
    tag(8) === "WEBP" &&
    ["VP8 ", "VP8L", "VP8X"].includes(tag(12))
  )
    return "image/webp";
  if (tag(4) === "ftyp" && bytes.length >= 16) {
    const length = new DataView(bytes.buffer).getUint32(0);
    if (length < 16 || length % 4) throw new Error(formatError);
    const brands = [tag(8)];
    for (let i = 16; i + 4 <= Math.min(length, bytes.length); i += 4)
      brands.push(tag(i));
    if (brands.some((b) => ["avif", "avis"].includes(b))) return "image/avif";
    if (brands.some((b) => /^he(ic|ix|vc|vx|im|is|vm|vs)$/.test(b)))
      return "image/heic";
    if (brands.some((b) => b === "mif1" || b === "msf1")) return "image/heif";
  }
  throw new Error(formatError);
}

// Only erase neutral, nearly white pixels reachable from the frame. Alpha
// doubles as a visited flag. Transparent margins protect existing cutouts.
export function trimProduct({ data, width, height }) {
  const queue = new Uint32Array(width * height);
  let head = 0,
    tail = 0;
  function visit(pixel) {
    const p = pixel * 4;
    if (data[p + 3] !== 255) return;
    const low = Math.min(data[p], data[p + 1], data[p + 2]);
    if (low < 244 || Math.max(data[p], data[p + 1], data[p + 2]) - low > 9)
      return;
    data[p + 3] = 0;
    queue[tail++] = pixel;
  }
  for (let x = 0; x < width; x++) {
    visit(x);
    visit((height - 1) * width + x);
  }
  for (let y = 1; y < height - 1; y++) {
    visit(y * width);
    visit(y * width + width - 1);
  }
  while (head < tail) {
    const p = queue[head++];
    if (p % width > 0) visit(p - 1);
    if (p % width < width - 1) visit(p + 1);
    if (p >= width) visit(p - width);
    if (p + width < queue.length) visit(p + width);
  }
  let left = width,
    top = height,
    right = -1,
    bottom = -1;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (!data[(y * width + x) * 4 + 3]) continue;
      left = Math.min(left, x);
      right = Math.max(right, x);
      top = Math.min(top, y);
      bottom = y;
    }
  }
  if (right < 0)
    throw new Error(
      "No item stood out from the background. Try a photo with more contrast or a transparent PNG.",
    );
  return { left, top, width: right - left + 1, height: bottom - top + 1 };
}

function loadImage(src, message) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error(message));
    image.src = src;
  });
}

export async function readPhoto(file, product = false) {
  const type = await photoType(file);
  const fail = "Couldn’t process this photo. Try a smaller JPEG or PNG.";
  const url = URL.createObjectURL(file.slice(0, file.size, type));
  const canvas = document.createElement("canvas");
  try {
    // Native image decoding applies EXIF orientation before drawImage.
    const image = await loadImage(
      url,
      type === "image/heic" || type === "image/heif"
        ? "This browser couldn’t open the HEIC or HEIF photo. Export it as JPEG in Photos or Files and try again."
        : fail,
    );
    const scale = Math.min(
      1,
      (product ? 960 : 2048) /
        Math.max(image.naturalWidth, image.naturalHeight),
    );
    canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error(fail);
    if (!product) {
      ctx.fillStyle = "#fff";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }
    ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
    const { review } = await checkPhoto(canvas, product);
    if (product) {
      const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const crop = trimProduct(pixels);
      canvas.width = crop.width;
      canvas.height = crop.height;
      ctx.putImageData(pixels, -crop.left, -crop.top);
    }
    const src = canvas.toDataURL(product ? "image/png" : "image/jpeg", 0.9);
    if (!src.startsWith("data:image/")) throw new Error(fail);
    return { img: await loadImage(src, fail), review };
  } catch (error) {
    if (error instanceof DOMException) throw new Error(fail);
    throw error;
  } finally {
    URL.revokeObjectURL(url);
    canvas.width = canvas.height = 0;
  }
}
