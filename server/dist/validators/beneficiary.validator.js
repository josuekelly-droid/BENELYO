"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.updateBeneficiarySchema = exports.idParamSchema = exports.beneficiarySchema = void 0;
const zod_1 = require("zod");
exports.beneficiarySchema = zod_1.z.object({
    firstName: zod_1.z.string().min(2).max(50),
    lastName: zod_1.z.string().min(2).max(50),
    phone: zod_1.z.string().regex(/^\+229[0-9]{8,10}$/, 'Numéro béninois invalide (+229...)'),
    operator: zod_1.z.enum(['MTN', 'MOOV']),
});
exports.idParamSchema = zod_1.z.object({
    id: zod_1.z.string().uuid('Identifiant invalide'),
});
exports.updateBeneficiarySchema = exports.beneficiarySchema.partial();
//# sourceMappingURL=beneficiary.validator.js.map