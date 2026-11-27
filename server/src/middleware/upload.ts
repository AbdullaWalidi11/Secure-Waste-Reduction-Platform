import multer from 'multer';
import path from 'path';
import crypto from 'crypto';
import fs from 'fs';

const uploadsDir = path.join(__dirname, '../../uploads');

// Ensure upload directory exists
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, uploadsDir);
  },
  filename: (_req, file, cb) => {
    // Generate secure random filename to prevent Path Traversal / file overwrite attacks
    const uniqueSuffix = crypto.randomBytes(16).toString('hex');
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, `proof-${Date.now()}-${uniqueSuffix}${ext}`);
  },
});

const fileFilter = (
  _req: any,
  file: Express.Multer.File,
  cb: multer.FileFilterCallback
) => {
  const allowedMimeTypes = ['image/jpeg', 'image/png', 'image/webp'];

  if (allowedMimeTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error('Sadece JPG, PNG veya WEBP formatında görsel kanıt yüklenebilir.'));
  }
};

export const uploadProof = multer({
  storage,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5 Megabytes max
  },
  fileFilter,
});

const videoFileFilter = (
  _req: any,
  file: Express.Multer.File,
  cb: multer.FileFilterCallback
) => {
  const allowedVideoTypes = ['video/mp4', 'video/webm', 'video/quicktime'];

  if (allowedVideoTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error('Sadece MP4, WEBM veya MOV formatında video kanıtı yüklenebilir.'));
  }
};

export const uploadVideoProof = multer({
  storage,
  limits: {
    fileSize: 20 * 1024 * 1024, // 20 Megabytes max for short video proof
  },
  fileFilter: videoFileFilter,
});