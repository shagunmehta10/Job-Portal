// utils/upload.js
// File uploads, stored on local disk for now. Everything storage-specific
// lives in this one file on purpose — swapping to AWS S3 or Cloudinary later
// means replacing `multer.diskStorage(...)` with `multer-s3` / a Cloudinary
// storage engine here, without touching any route files.

const multer = require('multer');
const path = require('path');
const fs = require('fs');

const UPLOAD_ROOT = process.env.VERCEL
  ? path.join('/tmp', 'uploads')
  : path.join(__dirname, '..', 'uploads');

// Make sure the folders exist (Git won't track empty dirs, so this is
// re-created automatically on server start too — see index.js).
['resumes', 'avatars', 'logos'].forEach((dir) => {
  try {
    fs.mkdirSync(path.join(UPLOAD_ROOT, dir), { recursive: true });
  } catch (err) {
    // Ignore read-only filesystem errors on serverless environments
  }
});

function storageFor(subfolder) {
  return multer.diskStorage({
    destination: (req, file, cb) => cb(null, path.join(UPLOAD_ROOT, subfolder)),
    filename: (req, file, cb) => {
      const userId = req.user ? req.user.id : 'anon';
      const unique = `${userId}-${Date.now()}${path.extname(file.originalname)}`;
      cb(null, unique);
    },
  });
}

const maxSizeBytes = (Number(process.env.MAX_UPLOAD_MB) || 5) * 1024 * 1024;

const resumeUpload = multer({
  storage: storageFor('resumes'),
  limits: { fileSize: maxSizeBytes },
  fileFilter: (req, file, cb) => {
    if (file.mimetype !== 'application/pdf') {
      return cb(new Error('Resume must be a PDF file'));
    }
    cb(null, true);
  },
});

const imageUpload = (subfolder) =>
  multer({
    storage: storageFor(subfolder),
    limits: { fileSize: maxSizeBytes },
    fileFilter: (req, file, cb) => {
      if (!file.mimetype.startsWith('image/')) {
        return cb(new Error('File must be an image'));
      }
      cb(null, true);
    },
  });

module.exports = {
  resumeUpload,
  avatarUpload: imageUpload('avatars'),
  logoUpload: imageUpload('logos'),
};

