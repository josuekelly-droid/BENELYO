"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const webhook_controller_1 = require("../controllers/webhook.controller");
const router = (0, express_1.Router)();
// Route publique mais protégée par signature HMAC
router.post('/fedapay', webhook_controller_1.fedapayWebhook);
exports.default = router;
//# sourceMappingURL=webhook.routes.js.map