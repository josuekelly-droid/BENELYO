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
        return res.status(422).json({
            success: false,
            message: 'Données invalides',
            errors: err.issues.map((e) => ({ field: e.path.join('.'), message: e.message })),
        });
    }
    console.error('[UNHANDLED ERROR]', err);
    return res.status(500).json({ success: false, message: 'Erreur interne du serveur' });
};
exports.errorHandler = errorHandler;
//# sourceMappingURL=error.middleware.js.map