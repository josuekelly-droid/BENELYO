"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const auth_middleware_1 = require("../middlewares/auth.middleware");
const dashboard_controller_1 = require("../controllers/dashboard.controller");
const router = (0, express_1.Router)();
router.use(auth_middleware_1.requireAuth);
router.get('/stats', dashboard_controller_1.getDashboardStats);
router.get('/chart', dashboard_controller_1.getDashboardChart);
exports.default = router;
//# sourceMappingURL=dashboard.routes.js.map