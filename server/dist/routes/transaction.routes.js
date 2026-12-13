"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const express_rate_limit_1 = require("express-rate-limit");
const auth_middleware_1 = require("../middlewares/auth.middleware");
const transaction_controller_1 = require("../controllers/transaction.controller");
const router = (0, express_1.Router)();
// ===== ROUTE PUBLIQUE =====
// Simulation : lecture seule, rate-limitée, aucune auth requise
const simulatorLimiter = (0, express_rate_limit_1.rateLimit)({
    windowMs: 15 * 60 * 1000, // 15 min
    max: 60, // 60 simulations / IP / 15 min
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    message: {
        success: false,
        message: 'Trop de simulations, réessayez dans quelques instants.',
    },
});
router.post('/simulate', simulatorLimiter, transaction_controller_1.simulateTransfer);
// ===== ROUTES PROTÉGÉES =====
router.use(auth_middleware_1.requireAuth);
router.post('/', transaction_controller_1.createTransferHandler);
router.get('/', transaction_controller_1.listTransactions);
router.get('/:id', transaction_controller_1.getTransaction);
exports.default = router;
//# sourceMappingURL=transaction.routes.js.map