import 'dotenv/config';
import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import path from 'path';
import { fileURLToPath } from 'url';
import { loginHandler, requireAuth } from './auth.js';
import { assetsRouter } from './assets.js';
import { pingDatabase } from './db.js';
import { uploadDir } from './uploads.js';

const app = express();
const port = Number(process.env.PORT || 4000);
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

app.use(helmet({
  crossOriginResourcePolicy: { policy: 'cross-origin' }
}));
app.use(cors({
  origin: process.env.FRONTEND_ORIGIN || 'http://localhost:5173',
  credentials: true
}));
app.use(express.json());
app.use('/uploads', express.static(uploadDir));

app.get('/health', (_req, res) => {
  res.json({ ok: true });
});

app.post('/api/auth/login', loginHandler);
app.use('/api/assets', requireAuth, assetsRouter);

app.use((error, _req, res, _next) => {
  if (error.message?.includes('Only .jpg')) {
    return res.status(400).json({ message: error.message });
  }
  if (error.code === 'LIMIT_FILE_SIZE') {
    return res.status(400).json({ message: 'Image size must not exceed 5MB.' });
  }
  console.error(error);
  return res.status(500).json({ message: 'Internal server error.' });
});

pingDatabase()
  .then(() => {
    app.listen(port, '0.0.0.0', () => {
      console.log(`Home Assets API running on port ${port}`);
      console.log(`Static uploads served from ${path.relative(path.resolve(__dirname, '..'), uploadDir)}`);
    });
  })
  .catch((error) => {
    console.error('Database connection failed:', error);
    process.exit(1);
  });
