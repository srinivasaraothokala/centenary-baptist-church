import express from 'express';
import multer from 'multer';
import { supabase } from './supabaseClient.js';
import { requireAuth, requireAdmin } from './authMiddleware.js';
import { logAudit } from './logAudit.js';
const router = express.Router();
import crypto from 'crypto';

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 4 * 1024 * 1024 // 4 MB limit (Vercel serverless payload limit compatible)
  },
  fileFilter: (req, file, cb) => {
    const allowedMimeTypes = ['image/jpeg', 'image/png', 'image/webp'];
    if (allowedMimeTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('INVALID_FILE_TYPE'));
    }
  }
});

router.post('/', requireAuth, requireAdmin, (req, res) => {
  upload.single('file')(req, res, async (err) => {
    if (err) {
      if (err.message === 'INVALID_FILE_TYPE') {
        return res.status(400).json({ error: 'Invalid file type. Only JPG, PNG, and WebP are allowed.' });
      }
      if (err.code === 'LIMIT_FILE_SIZE') {
        return res.status(413).json({ error: 'File too large. Maximum size is 4MB.' });
      }
      return res.status(400).json({ error: 'File upload error' });
    }

    try {
      if (!req.file) {
        return res.status(400).json({ error: 'No file uploaded' });
      }

      const file = req.file;
      const mimeMap = { 'image/jpeg': 'jpeg', 'image/png': 'png', 'image/webp': 'webp' };
      const ext = mimeMap[file.mimetype] || 'bin';
      const fileName = `${crypto.randomUUID()}.${ext}`;
      
      const { error } = await supabase.storage
        .from('public-images')
        .upload(fileName, file.buffer, {
          contentType: file.mimetype,
          upsert: false
        });

      if (error) {
        console.error('Supabase upload error:', error);
        return res.status(500).json({ error: 'File upload failed' });
      }

      const { data: publicUrlData } = supabase.storage
        .from('public-images')
        .getPublicUrl(fileName);

      await logAudit({ action: 'uploaded', entityType: 'media', entityId: fileName, entityName: fileName, userEmail: req.user.email, ip: req.ip });
      res.status(201).json({ url: publicUrlData.publicUrl });
    } catch (error) {
      console.error('Upload Error:', error);
      res.status(500).json({ error: 'File upload failed' });
    }
  });
});

export default router;
