"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const express_rate_limit_1 = require("express-rate-limit");
const antibot_middleware_1 = require("../middlewares/antibot.middleware");
const auth_middleware_1 = require("../middlewares/auth.middleware");
const auth_controller_1 = require("../controllers/auth.controller");
const auth_controller_2 = require("../controllers/auth.controller");
const router = (0, express_1.Router)();
const strictLimiter = (0, express_rate_limit_1.rateLimit)({
    windowMs: 15 * 60 * 1000,
    max: 10,
    message: { success: false, message: 'Trop de tentatives, réessayez plus tard.' },
});
const resetLimiter = (0, express_rate_limit_1.rateLimit)({
    windowMs: 60 * 60 * 1000,
    max: 5,
    message: {
        success: false,
        message: 'Trop de demandes de réinitialisation, réessayez dans 1h.',
    },
});
router.post('/register', strictLimiter, antibot_middleware_1.verifyAntiBot, auth_controller_1.register);
router.post('/login', strictLimiter, auth_controller_1.login);
router.post('/logout', auth_middleware_1.requireAuth, auth_controller_1.logout);
router.get('/me', auth_middleware_1.requireAuth, auth_controller_1.me);
router.get('/verify-email/:token', auth_controller_1.verifyEmail);
router.post('/forgot-password', resetLimiter, auth_controller_1.forgotPassword);
router.post('/reset-password', strictLimiter, auth_controller_1.resetPassword);
router.patch('/profile', auth_middleware_1.requireAuth, auth_controller_2.updateProfile);
router.post('/change-password', auth_middleware_1.requireAuth, auth_controller_2.changePassword);
exports.default = router;
//# sourceMappingURL=auth.routes.js.map