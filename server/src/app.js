import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import mongoose from 'mongoose';
import { config, isLocalMongoUri, mongoSetupHint } from './config.js';
import { ensureDb } from './db.js';
import { errorHandler } from './middleware/error.js';
import { faceHealth } from './services/faceClient.js';
import { authRouter } from './routes/auth.js';
import { catalogRouter } from './routes/catalog.js';
import { studentRouter } from './routes/students.js';
import { sessionRouter } from './routes/sessions.js';
import { insightRouter } from './routes/insights.js';
import { wrap } from './utils/http.js';

export const app = express();

app.set('trust proxy', 1);
app.disable('x-powered-by');
app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
app.use(cors());
app.use(express.json({ limit: '2mb' }));

app.get('/api/meta', (req, res) => {
  res.json({ universityName: config.universityName, policyVersion: config.policyVersion });
});

app.get('/api/health', wrap(async (req, res) => {
  let mongoError;
  try {
    await ensureDb();
  } catch (error) {
    mongoError = error.message;
  }
  const mongo = mongoose.connection.readyState === 1;
  const face = await faceHealth();
  const ready = mongo;
  const body = {
    ok: ready,
    mongo,
    face,
    config: {
      mongoUriConfigured: config.mongoUriConfigured,
      mongoLooksLocal: isLocalMongoUri(),
      bootstrapEnabled: Boolean(config.bootstrapKey),
      faceServiceConfigured: !/127\.0\.0\.1|localhost/i.test(config.faceUrl),
      vercel: config.isVercel,
    },
  };
  if (!mongo) {
    body.error = mongoSetupHint();
    if (mongoError) body.mongoError = mongoError;
  }
  res.status(ready ? 200 : 503).json(body);
}));

app.use('/api/auth', authRouter);
app.use('/api', catalogRouter);
app.use('/api', studentRouter);
app.use('/api', sessionRouter);
app.use('/api', insightRouter);

app.use('/api', (req, res) => {
  res.status(404).json({ error: 'Not found' });
});

function publicDirectory() {
  const here = path.dirname(fileURLToPath(import.meta.url));
  const candidates = [
    path.resolve(here, '../public'),
    path.resolve(here, '../../public'),
    path.resolve(process.cwd(), 'public'),
    path.resolve(process.cwd(), '../public'),
  ];
  return candidates.find((dir) => existsSync(path.join(dir, 'index.html'))) || candidates[0];
}

app.use(express.static(publicDirectory()));

app.use((req, res) => {
  res.status(404).type('text/plain').send('Not found');
});

app.use(errorHandler);
