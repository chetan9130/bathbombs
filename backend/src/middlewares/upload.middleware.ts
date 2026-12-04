import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { Request } from 'express';

// Ensure uploads directory exists
export const UPLOADS_DIR = process.env.UPLOADS_DIR || path.join(process.cwd(), 'uploads');
if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

// Multer Disk Storage Configuration
const storage = multer.diskStorage({
  destination: (_req: Request, _file: Express.Multer.File, cb) => {
    cb(null, UPLOADS_DIR);
  },
  filename: (_req: Request, file: Express.Multer.File, cb) => {
    const rawExt = path.extname(file.originalname).toLowerCase();
    const safeExts = new Set(['.jpg', '.jpeg', '.png', '.webp', '.gif']);
    const ext = safeExts.has(rawExt) ? rawExt : '.png';
    const sanitizedBase = path
      .basename(file.originalname, rawExt)
      .replace(/[^a-zA-Z0-9_-]/g, '_')
      .slice(0, 40);
    const uniqueSuffix = `${Date.now()}-${Math.round(Math.random() * 1e6)}`;
    cb(null, `${sanitizedBase}-${uniqueSuffix}${ext}`);
  },
});

const allowedMimeTypes = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
];

const fileFilter = (
  _req: Request,
  file: Express.Multer.File,
  cb: multer.FileFilterCallback
) => {
  if (allowedMimeTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error(`Invalid image file type "${file.mimetype}". Only JPG, PNG, WebP, and GIF are accepted.`));
  }
};

export const uploadImageMiddleware = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 10 * 1024 * 1024, // 10 MB per file
    files: 10, // Maximum 10 files per request
  },
});

const MAX_BASE64_BYTES = 5 * 1024 * 1024; // 5 MB decoded limit

/**
 * Verifies magic bytes match a permitted raster image format (JPEG, PNG, GIF, WebP).
 */
export const hasValidImageMagicBytes = (buffer: Buffer): boolean => {
  if (buffer.length < 12) return false;
  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) return true;
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) return true;
  // GIF: GIF87a or GIF89a
  if (buffer.subarray(0, 6).toString('ascii') === 'GIF87a' || buffer.subarray(0, 6).toString('ascii') === 'GIF89a') {
    return true;
  }
  // WebP: RIFF....WEBP
  if (buffer.subarray(0, 4).toString('ascii') === 'RIFF' && buffer.subarray(8, 12).toString('ascii') === 'WEBP') {
    return true;
  }
  return false;
};

/**
 * Saves a base64 Data URL to the uploads directory and returns its relative URI
 */
export const saveBase64Image = async (dataUrl: string): Promise<string> => {
  const matches = dataUrl.match(/^data:([A-Za-z0-9.+\/-]+);base64,(.+)$/);
  if (!matches || matches.length !== 3) {
    throw new Error('Invalid base64 Data URL format');
  }

  const mimeType = matches[1].toLowerCase();
  if (!allowedMimeTypes.includes(mimeType)) {
    throw new Error(`Invalid image file type "${mimeType}". Only JPG, PNG, WebP, and GIF are accepted.`);
  }

  const buffer = Buffer.from(matches[2], 'base64');
  if (buffer.length === 0 || buffer.length > MAX_BASE64_BYTES) {
    throw new Error('Image size must be between 1 byte and 5 MB.');
  }
  if (!hasValidImageMagicBytes(buffer)) {
    throw new Error('Uploaded file content does not match a valid JPG, PNG, WebP, or GIF image.');
  }

  let ext = '.png';
  if (mimeType === 'image/jpeg') ext = '.jpg';
  else if (mimeType === 'image/webp') ext = '.webp';
  else if (mimeType === 'image/gif') ext = '.gif';

  const filename = `upload-${Date.now()}-${Math.round(Math.random() * 1e6)}${ext}`;
  const filepath = path.join(UPLOADS_DIR, filename);

  await fs.promises.writeFile(filepath, buffer);
  return `/uploads/${filename}`;
};
