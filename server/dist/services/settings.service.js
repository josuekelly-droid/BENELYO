"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getSettings = void 0;
const prisma_1 = require("../lib/prisma");
// Récupère les paramètres globaux (ou les crée si absents)
const getSettings = async () => {
    let settings = await prisma_1.prisma.settings.findUnique({ where: { id: 'global' } });
    if (!settings) {
        settings = await prisma_1.prisma.settings.create({ data: { id: 'global' } });
        console.log('[SETTINGS] Paramètres globaux initialisés');
    }
    return settings;
};
exports.getSettings = getSettings;
//# sourceMappingURL=settings.service.js.map