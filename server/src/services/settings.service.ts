import { prisma } from '../lib/prisma';

// Récupère les paramètres globaux (ou les crée si absents)
export const getSettings = async () => {
  let settings = await prisma.settings.findUnique({ where: { id: 'global' } });
  if (!settings) {
    settings = await prisma.settings.create({ data: { id: 'global' } });
    console.log('[SETTINGS] Paramètres globaux initialisés');
  }
  return settings;
};