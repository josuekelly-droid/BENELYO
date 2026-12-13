import { Router } from 'express';
import { getPublicSettings } from '../controllers/settings.controller';

const router = Router();

// Publique, sans auth — juste les paramètres affichables
router.get('/public', getPublicSettings);

export default router;