"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
require("dotenv/config");
const express_1 = __importDefault(require("express"));
const cors_1 = __importDefault(require("cors"));
const helmet_1 = __importDefault(require("helmet"));
const cookie_parser_1 = __importDefault(require("cookie-parser"));
const express_rate_limit_1 = require("express-rate-limit");
const redis_1 = require("./lib/redis");
const error_middleware_1 = require("./middlewares/error.middleware");
const auth_routes_1 = __importDefault(require("./routes/auth.routes"));
const beneficiary_routes_1 = __importDefault(require("./routes/beneficiary.routes"));
const transaction_routes_1 = __importDefault(require("./routes/transaction.routes"));
const webhook_routes_1 = __importDefault(require("./routes/webhook.routes"));
const settings_routes_1 = __importDefault(require("./routes/settings.routes"));
const kyc_routes_1 = __importDefault(require("./routes/kyc.routes"));
const dashboard_routes_1 = __importDefault(require("./routes/dashboard.routes"));
const app = (0, express_1.default)();
const PORT = process.env.PORT || 5000;
// ✅ CRITIQUE : Railway (et la plupart des PaaS) utilise un reverse proxy
// Sans ceci, express-rate-limit lit req.ip comme l'IP du proxy (127.0.0.1)
// au lieu de la vraie IP de l'utilisateur
app.set('trust proxy', 1);
// --- Sécurité HTTP headers ---
app.use((0, helmet_1.default)());
// --- ⚠️ CRITIQUE : capture le rawBody pour vérifier la signature HMAC des webhooks ---
app.use(express_1.default.json({
    verify: (req, _res, buf) => {
        req.rawBody = buf.toString('utf8');
    },
}));
// --- CORS dynamique (local + prod + previews Vercel) ---
const allowedOrigins = [
    'http://localhost:3000',
    process.env.FRONTEND_URL,
].filter(Boolean);
// ✅ Regex pour autoriser toutes les previews Vercel du projet BENELYO
// Format : benelyo-<hash>.vercel.app (URL de preview jetable)
const VERCEL_PREVIEW_PATTERN = /^https:\/\/benelyo-[a-z0-9-]+\.vercel\.app$/;
app.use((0, cors_1.default)({
    origin: (origin, callback) => {
        // Autorise les requêtes sans origin (Postman, curl, webhooks serveur-à-serveur)
        if (!origin)
            return callback(null, true);
        // Origines explicitement autorisées (localhost + production)
        if (allowedOrigins.includes(origin))
            return callback(null, true);
        // ✅ Previews Vercel du projet BENELYO
        if (VERCEL_PREVIEW_PATTERN.test(origin))
            return callback(null, true);
        return callback(new Error(`Origin not allowed by CORS: ${origin}`));
    },
    credentials: true,
}));
app.use((0, cookie_parser_1.default)());
// globalLimiter
const globalLimiter = (0, express_rate_limit_1.rateLimit)({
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
app.use('/api/auth', auth_routes_1.default);
app.use('/api/beneficiaries', beneficiary_routes_1.default);
app.use('/api/transactions', transaction_routes_1.default);
app.use('/api/webhooks', webhook_routes_1.default);
app.use('/api/settings', settings_routes_1.default);
app.use('/api/kyc', kyc_routes_1.default);
app.use('/api/dashboard', dashboard_routes_1.default);
// --- Gestion d'erreurs globale (TOUJOURS en dernier) ---
app.use(error_middleware_1.errorHandler);
// --- Démarrage ---
const start = async () => {
    await (0, redis_1.connectRedis)();
    await Promise.resolve().then(() => __importStar(require('./lib/queues')));
    app.listen(PORT, () => {
        console.log(`[SERVER] Running on http://localhost:${PORT}`);
        console.log(`[SERVER] ENV: ${process.env.NODE_ENV || 'development'}`);
        console.log(`[SERVER] CORS allowed: ${allowedOrigins.join(', ')}`);
    });
};
start();
//# sourceMappingURL=index.js.map