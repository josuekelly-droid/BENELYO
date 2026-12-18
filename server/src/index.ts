import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import { rateLimit } from 'express-rate-limit';
import { connectRedis } from './lib/redis';
import { errorHandler } from './middlewares/error.middleware';
import authRoutes from './routes/auth.routes';
import beneficiaryRoutes from './routes/beneficiary.routes';
import transactionRoutes from './routes/transaction.routes';
import webhookRoutes from './routes/webhook.routes';
import settingsRoutes from './routes/settings.routes';
import kycRoutes from './routes/kyc.routes';
import dashboardRoutes from './routes/dashboard.routes';
import adminRoutes from './routes/admin.routes';

const app = express();
const PORT = process.env.PORT || 5000;

// ✅ CRITIQUE : Railway (et la plupart des PaaS) utilise un reverse proxy
// Sans ceci, express-rate-limit lit req.ip comme l'IP du proxy (127.0.0.1)
// au lieu de la vraie IP de l'utilisateur
app.set('trust proxy', 1);

// --- Sécurité HTTP headers ---
app.use(helmet());

// --- JSON body parser (API classique) ---
// Le `verify` capture le rawBody (utile si on ajoute un jour une signature HMAC)
app.use(
  express.json({
    verify: (req: any, _res, buf) => {
      req.rawBody = buf.toString('utf8');
    },
  })
);

// ✅ CRITIQUE pour CinetPay : ses webhooks arrivent en
// `application/x-www-form-urlencoded`, pas en JSON.
// Sans ce parser, express.json() ignore le body → req.body = {} → webhook cassé.
app.use(express.urlencoded({ extended: true }));

// --- CORS dynamique (local + prod + previews Vercel) ---
const allowedOrigins = [
  'http://localhost:3000',
  process.env.FRONTEND_URL,
].filter(Boolean) as string[];

// ✅ Regex pour autoriser toutes les previews Vercel du projet BENELYO
// Format : benelyo-<hash>.vercel.app (URL de preview jetable)
const VERCEL_PREVIEW_PATTERN = /^https:\/\/benelyo-[a-z0-9-]+\.vercel\.app$/;

app.use(
  cors({
    origin: (origin, callback) => {
      // Autorise les requêtes sans origin (Postman, curl, webhooks serveur-à-serveur)
      if (!origin) return callback(null, true);

      // Origines explicitement autorisées (localhost + production)
      if (allowedOrigins.includes(origin)) return callback(null, true);

      // ✅ Previews Vercel du projet BENELYO
      if (VERCEL_PREVIEW_PATTERN.test(origin)) return callback(null, true);

      return callback(new Error(`Origin not allowed by CORS: ${origin}`));
    },
    credentials: true,
  })
);

app.use(cookieParser());

// globalLimiter
const globalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 300,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  skip: (req) => req.path.startsWith('/transactions/simulate'),
  message: { success: false, message: 'Trop de requêtes, réessayez plus tard.' },
});
app.use('/api/', globalLimiter);

// --- Health check ---
app.get('/api/health', (_req, res) => res.json({ status: 'OK' }));

// --- Routes ---
app.use('/api/auth', authRoutes);
app.use('/api/beneficiaries', beneficiaryRoutes);
app.use('/api/transactions', transactionRoutes);
app.use('/api/webhooks', webhookRoutes);
app.use('/api/settings', settingsRoutes);
app.use('/api/kyc', kycRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/admin', adminRoutes);

// --- Gestion d'erreurs globale (TOUJOURS en dernier) ---
app.use(errorHandler);

// --- Démarrage ---
const start = async () => {
  await connectRedis();

  await import('./lib/queues');

  app.listen(PORT, () => {
    console.log(`[SERVER] Running on http://localhost:${PORT}`);
    console.log(`[SERVER] ENV: ${process.env.NODE_ENV || 'development'}`);
    console.log(`[SERVER] CORS allowed: ${allowedOrigins.join(', ')}`);
  });
};

start();