import dotenv from 'dotenv';

dotenv.config();

function text(name, fallback) {
  const value = process.env[name];
  return value === undefined || value === '' ? fallback : value;
}

function firstText(...names) {
  for (const name of names) {
    const value = process.env[name];
    if (value !== undefined && value !== '') return value;
  }
  return undefined;
}

const DEFAULT_MONGO = 'mongodb://127.0.0.1:27017/lecture_attendance';
const rawMongo = firstText('MONGO_URI', 'MONGODB_URI');

export const config = {
  port: Number(text('PORT', '4000')),
  mongoUri: rawMongo || DEFAULT_MONGO,
  mongoUriConfigured: Boolean(rawMongo),
  accessSecret: text('JWT_ACCESS_SECRET', 'dev-access-secret-change-me'),
  refreshSecret: text('JWT_REFRESH_SECRET', 'dev-refresh-secret-change-me'),
  embeddingKey: text(
    'EMBEDDING_KEY',
    '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef',
  ),
  faceUrl: text('FACE_SERVICE_URL', 'http://127.0.0.1:8000'),
  faceKey: text('FACE_INTERNAL_KEY', 'dev-face-key-change-me'),
  match: {
    threshold: Number(text('MATCH_THRESHOLD', '0.75')),
    margin: Number(text('MATCH_MARGIN', '0.06')),
  },
  universityName: text('UNIVERSITY_NAME', 'University of Ghana'),
  policyVersion: text('POLICY_VERSION', '1.0'),
  exposeOtp: text('EXPOSE_OTP', 'true') === 'true',
  signupKey: text('STUDENT_SIGNUP_KEY', 'legon-pilot'),
  inactivityMinutes: Number(text('INACTIVITY_MINUTES', '30')),
  /** One-time / operator key for POST /api/auth/bootstrap-pilot on empty Atlas DBs. */
  bootstrapKey: text('BOOTSTRAP_KEY', ''),
  isVercel: Boolean(process.env.VERCEL),
};

const key = Buffer.from(config.embeddingKey, 'hex');
if (key.length !== 32) {
  throw new Error('EMBEDDING_KEY must be 64 hex characters');
}

export function isLocalMongoUri(uri = config.mongoUri) {
  return /127\.0\.0\.1|localhost/i.test(String(uri || ''));
}

/** Actionable message when Mongo cannot be used from this host. */
export function mongoSetupHint() {
  if (!config.mongoUriConfigured) {
    return 'Set MONGO_URI (or MONGODB_URI) in the Vercel project env to a MongoDB Atlas connection string, then redeploy.';
  }
  if (config.isVercel && isLocalMongoUri()) {
    return 'MONGO_URI points at localhost, which Vercel cannot reach. Use a MongoDB Atlas URI and allow the Vercel deployment IPs (or 0.0.0.0/0 for a pilot).';
  }
  return 'Could not connect to MongoDB. Check MONGO_URI, Atlas Network Access, and that the database user password is correct.';
}
