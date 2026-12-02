import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import mongoose from 'mongoose';

const bucketName = 'photos';
const allowedTypes = new Set([
  'image/jpeg',
  'image/png',
  'image/gif',
  'image/webp',
]);
const allowedExtensions = new Set(['.jpg', '.jpeg', '.png', '.gif', '.webp']);

const bucket = () =>
  new mongoose.mongo.GridFSBucket(mongoose.connection.db, { bucketName });

export async function saveImage(file) {
  const extension = path.extname(file.originalname || '').toLowerCase();
  const safeExtension = allowedExtensions.has(extension) ? extension : '';
  const mimeFromExtension = {
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.png': 'image/png',
    '.gif': 'image/gif',
    '.webp': 'image/webp',
  }[safeExtension];
  // Some browsers leave the file type empty. Trust a known extension in that case.
  if (!allowedTypes.has(file.mimetype)) {
    if (!mimeFromExtension) {
      const error = new Error('Only JPG, PNG, GIF, and WebP images can be uploaded');
      error.status = 400;
      throw error;
    }
    file.mimetype = mimeFromExtension;
  }
  const filename = `${Date.now()}-${crypto.randomBytes(8).toString('hex')}${safeExtension}`;

  await new Promise((resolve, reject) => {
    const upload = bucket().openUploadStream(filename, {
      contentType: file.mimetype,
    });
    upload.on('error', reject);
    upload.on('finish', resolve);
    upload.end(file.buffer);
  });

  return filename;
}

export async function streamImage(filename, res, assetsDir) {
  const safeName = path.basename(filename);
  const files = await mongoose.connection.db
    .collection(`${bucketName}.files`)
    .find({ filename: safeName })
    .limit(1)
    .toArray();

  if (files.length) {
    res.setHeader(
      'Content-Type',
      files[0].contentType || 'application/octet-stream'
    );
    res.setHeader('Cache-Control', 'public, max-age=86400');
    bucket()
      .openDownloadStreamByName(safeName)
      .on('error', () => {
        if (!res.headersSent) res.status(404).end();
      })
      .pipe(res);
    return;
  }

  const root = path.resolve(assetsDir);
  const diskPath = path.resolve(root, safeName);
  if (path.dirname(diskPath) !== root || !fs.existsSync(diskPath)) {
    res.status(404).json({ message: 'Image not found' });
    return;
  }

  res.sendFile(diskPath);
}
