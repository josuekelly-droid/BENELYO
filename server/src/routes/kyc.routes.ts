import { Router, Request, Response, NextFunction } from 'express';
import multer from 'multer';
import { requireAuth, requireRole } from '../middlewares/auth.middleware';
import { saveKycDocument, getKycDocumentFile } from '../services/kyc.service';
import {
  getKycStatus,
  submitKyc,
  listPendingKyc,
  approveKyc,
  rejectKyc,
} from '../controllers/kyc.controller';
import { AppError } from '../utils/errors';

const router = Router();

// ✅ Configuration Multer : 10 Mo max, stockage en mémoire pour chiffrement
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 },
});

// ✅ Middleware pour intercepter les erreurs Multer proprement
const uploadSingle = (req: Request, res: Response, next: NextFunction) => {
  upload.single('document')(req, res, (err) => {
    if (err instanceof multer.MulterError) {
      if (err.code === 'LIMIT_FILE_SIZE') {
        return res.status(400).json({
          success: false,
          message: 'Fichier trop volumineux (maximum 10 Mo)',
        });
      }
      return res.status(400).json({
        success: false,
        message: `Erreur upload : ${err.message}`,
      });
    }
    if (err) {
      return res.status(500).json({
        success: false,
        message: err.message || 'Erreur lors de l’upload',
      });
    }
    next();
  });
};

// ===== ROUTES UTILISATEUR =====
router.use(requireAuth);

// Statut KYC
router.get('/status', getKycStatus);

// Upload d'un document
router.post('/upload', uploadSingle, async (req: any, res, next) => {
  try {
    const { type } = req.body;
    if (!type) throw new AppError('Type de document requis', 400);

    const validTypes = ['ID_FRONT', 'ID_BACK', 'SELFIE', 'PROOF_ADDRESS'];
    if (!validTypes.includes(type)) {
      throw new AppError('Type de document invalide', 400);
    }

    const doc = await saveKycDocument(req.user!.userId, type, req.file);
    res.status(201).json({ success: true, data: doc });
  } catch (err) {
    next(err);
  }
});

// Soumission finale du dossier
router.post('/submit', submitKyc);

// ===== ROUTES ADMIN =====
router.get(
  '/admin/pending',
  requireRole('ADMIN', 'SUPER_ADMIN'),
  listPendingKyc
);

router.get(
  '/admin/:documentId/file',
  requireRole('ADMIN', 'SUPER_ADMIN'),
  async (req, res, next) => {
    try {
      const file = await getKycDocumentFile(req.params.documentId);
      res.setHeader('Content-Type', file.mimeType);
      res.setHeader(
        'Content-Disposition',
        `inline; filename="${file.originalName}"`
      );
      res.send(file.buffer);
    } catch (err) {
      next(err);
    }
  }
);

router.post(
  '/admin/:userId/approve',
  requireRole('ADMIN', 'SUPER_ADMIN'),
  approveKyc
);

router.post(
  '/admin/:userId/reject',
  requireRole('ADMIN', 'SUPER_ADMIN'),
  rejectKyc
);

export default router;