"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const auth_middleware_1 = require("../middlewares/auth.middleware");
const beneficiary_controller_1 = require("../controllers/beneficiary.controller");
const router = (0, express_1.Router)();
router.use(auth_middleware_1.requireAuth);
router.post('/', beneficiary_controller_1.createBeneficiary);
router.get('/', beneficiary_controller_1.listBeneficiaries);
router.patch('/:id', beneficiary_controller_1.updateBeneficiary);
router.delete('/:id', beneficiary_controller_1.deleteBeneficiary);
exports.default = router;
//# sourceMappingURL=beneficiary.routes.js.map