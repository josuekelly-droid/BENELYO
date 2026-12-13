import { Router } from 'express';
import { requireAuth } from '../middlewares/auth.middleware';
import {
  createBeneficiary, listBeneficiaries, updateBeneficiary, deleteBeneficiary,
} from '../controllers/beneficiary.controller';

const router = Router();
router.use(requireAuth);

router.post('/', createBeneficiary);
router.get('/', listBeneficiaries);
router.patch('/:id', updateBeneficiary);
router.delete('/:id', deleteBeneficiary);

export default router;