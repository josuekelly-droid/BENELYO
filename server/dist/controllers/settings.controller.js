"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getPublicSettings = void 0;
const settings_service_1 = require("../services/settings.service");
// Route publique : expose uniquement les paramètres non-sensibles
const getPublicSettings = async (_req, res, next) => {
    try {
        const settings = await (0, settings_service_1.getSettings)();
        res.json({
            success: true,
            data: {
                exchangeRate: Number(settings.exchangeRate),
                commissionRate: Number(settings.commissionRate),
                minAmount: Number(settings.minAmount),
                maxAmount: Number(settings.maxAmount),
            },
        });
    }
    catch (err) {
        next(err);
    }
};
exports.getPublicSettings = getPublicSettings;
//# sourceMappingURL=settings.controller.js.map