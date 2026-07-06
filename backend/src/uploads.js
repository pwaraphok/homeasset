import fs from 'fs/promises';
import path from 'path';
import multer from 'multer';

export const uploadDir = path.resolve(process.cwd(), 'uploads');

await fs.mkdir(uploadDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, uploadDir);
  },
  filename: (_req, file, cb) => {
    const extension = path.extname(file.originalname).toLowerCase();
    const safeName = `${Date.now()}-${Math.round(Math.random() * 1e9)}${extension}`;
    cb(null, safeName);
  }
});

export const upload = multer({
  storage,
  limits: {
    fileSize: 5 * 1024 * 1024
  },
  fileFilter: (_req, file, cb) => {
    const allowed = new Set(['image/jpeg', 'image/png']);
    if (!allowed.has(file.mimetype)) {
      return cb(new Error('Only .jpg, .jpeg, and .png images are allowed.'));
    }
    return cb(null, true);
  }
});

export function toPublicImagePath(file) {
  return file ? `/uploads/${file.filename}` : null;
}

export async function removeUploadedFile(imagePath) {
  if (!imagePath || !imagePath.startsWith('/uploads/')) {
    return;
  }

  const filename = path.basename(imagePath);
  const target = path.resolve(uploadDir, filename);

  if (!target.startsWith(uploadDir)) {
    return;
  }

  try {
    await fs.unlink(target);
  } catch (error) {
    if (error.code !== 'ENOENT') {
      console.warn(`Unable to remove uploaded file ${filename}:`, error.message);
    }
  }
}
