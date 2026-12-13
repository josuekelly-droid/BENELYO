"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.errorHandler = void 0;
const errors_1 = require("../utils/errors");
const zod_1 = require("zod");
const errorHandler = (err, _req, res, _next) => {
    if (err instanceof errors_1.AppError) {
        return res.status(err.statusCode).json({ success: false, message: err.message });
    }
    if (err instanceof zod_1.ZodError) {
        const details = err.issues.map((e) => ({
            field: e.path.join('.'),
            message: e.message,
            code: e.code,
        }));
        // ✅ Log côté serveur (Railway) — indispensable pour diagnostiquer
        console.error('[ZOD VALIDATION]', JSON.stringify(details, null, 2));
        return res.status(422).json({
            success: false,
            message: 'Données invalides',
            errors: details,
        });
    }
    console.error('[UNHANDLED ERROR]', err);
    return res.status(500).json({ success: false, message: 'Erreur interne du serveur' });
};
exports.errorHandler = errorHandler;
//# sourceMappingURL=error.middleware.js.map