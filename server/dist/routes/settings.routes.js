"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const settings_controller_1 = require("../controllers/settings.controller");
const router = (0, express_1.Router)();
// Publique, sans auth — juste les paramètres affichables
router.get('/public', settings_controller_1.getPublicSettings);
exports.default = router;
//# sourceMappingURL=settings.routes.js.map