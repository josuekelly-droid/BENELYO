"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.requireRole = exports.requireAuth = void 0;
const jwt_1 = require("../utils/jwt");
const errors_1 = require("../utils/errors");
const requireAuth = async (req, _res, next) => {
    try {
        const token = req.cookies?.token;
        if (!token)
            throw new errors_1.AppError('Non authentifié', 401);
        const payload = (0, jwt_1.verifyToken)(token);
        const validSession = await (0, jwt_1.isSessionValid)(payload.jti);
        if (!validSession)
            throw new errors_1.AppError('Session expirée ou révoquée', 401);
        req.user = payload;
        next();
    }
    catch (err) {
        // ✅ Si c'est déjà une AppError (Non authentifié, Session expirée...),
        // on la laisse passer telle quelle au errorHandler
        if (err instanceof errors_1.AppError) {
            return next(err);
        }
        // Sinon (jwt expired, jwt malformed, jwt invalid...) → Token invalide
        next(new errors_1.AppError('Token invalide', 401));
    }
};
exports.requireAuth = requireAuth;
const requireRole = (...roles) => {
    return (req, _res, next) => {
        if (!req.user || !roles.includes(req.user.role)) {
            return next(new errors_1.AppError('Accès refusé', 403));
        }
        next();
    };
};
exports.requireRole = requireRole;
//# sourceMappingURL=auth.middleware.js.map