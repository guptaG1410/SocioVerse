import express from 'express';
import mongoose from 'mongoose';
import bodyParser from 'body-parser';
import cors from 'cors';
import dotenv from 'dotenv';
import multer from 'multer';
import helmet from 'helmet';
import morgan from 'morgan';
import path from 'path';
import { fileURLToPath } from 'url';
import { register } from './controllers/auth.js';
import { verifyToken } from './middlewares/auth.js';
import { createPost } from './controllers/posts.js';
import authRoutes from './routes/auth.js';
import userRoutes from './routes/user.js';
import postRoutes from './routes/posts.js';
import notificationRoutes from './routes/notifications.js';
import messageRoutes from './routes/messages.js';
import User from './models/User.js';
import Post from './models/Posts.js';
import { users, posts } from './data/index.js';
import { streamImage } from './utils/images.js';

// CONFIGURATIONS //

const __fileName = fileURLToPath(import.meta.url); //Need to do only when type is module//
const __dirName = path.dirname(__fileName);
dotenv.config();
const app = express();
app.use(express.json());
app.use(helmet());
app.use(helmet.crossOriginResourcePolicy({ policy: 'cross-origin' }));
app.use(bodyParser.urlencoded({ limit: '39mb', extended: true }));
app.use(bodyParser.json({ limit: '39mb', extended: true }));
app.use(cors());
const assetsDir = path.join(__dirName, 'public', 'assets');

// FILE STORAGE //
// Keep the file in memory, then store it in MongoDB so a deploy
// does not lose uploads when the host disk is wiped.
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 },
});

const uploadSingle = (field) => (req, res, next) => {
  upload.single(field)(req, res, (err) => {
    if (err) return res.status(400).json({ error: err.message });
    next();
  });
};

// ROUTES WITH FILES//
// --------Using this route in index.js because we want to use "upload" in this route.
app.post('/auth/register', uploadSingle('picture'), register);
app.post('/posts', verifyToken, uploadSingle('picture'), createPost);

// Photos already shipped with the repo stay on disk.
// New uploads are read back from MongoDB.
app.get('/assets/:filename', async (req, res) => {
  try {
    await streamImage(req.params.filename, res, assetsDir);
  } catch (error) {
    if (!res.headersSent) res.status(500).json({ error: error.message });
  }
});

// ROUTES //
app.use('/auth', authRoutes);
app.use('/users', userRoutes);
app.use('/posts', postRoutes);
app.use('/notifications', notificationRoutes);
app.use('/messages', messageRoutes);

app.get('/health', (req, res) => {
  res.status(200).json({ ok: true });
});

// Serve the React build in production. The file lives in client/build,
// not in a top-level build folder.
const clientBuild = path.join(__dirName, 'client', 'build');
app.use(express.static(clientBuild));

app.get('*', function (req, res) {
  res.sendFile(path.join(clientBuild, 'index.html'), (err) => {
    if (err && !res.headersSent) res.status(404).json({ message: 'Not found' });
  });
});

// MONGODB SETUP //
const PORT = process.env.PORT || 8080;

if (!process.env.MONGODB_URL || !process.env.JWT_SECRET_KEY) {
  console.error('Set MONGODB_URL and JWT_SECRET_KEY before starting the server.');
  process.exit(1);
}

mongoose
  .connect(process.env.MONGODB_URL, {
    serverSelectionTimeoutMS: 8000,
  })
  .then(() => {
    app.listen(PORT, () => {
      console.log(`Server is running at ${PORT}`);

      // ADD ONLY ONE TIME WHILE FEEDING MONGODB DATA //
      //   User.insertMany(users);
      //   Post.insertMany(posts);
    });
  })
  .catch((err) => {
    console.log(`${err} didn't connect !!!`);
    process.exit(1);
  });
