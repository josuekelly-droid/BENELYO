"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.transactionIdParamSchema = exports.createTransferSchema = void 0;
const zod_1 = require("zod");
exports.createTransferSchema = zod_1.z.object({
    beneficiaryId: zod_1.z.string().uuid(),
    amountEur: zod_1.z.number().positive(),
});
exports.transactionIdParamSchema = zod_1.z.object({
    id: zod_1.z.string().uuid('Identifiant de transaction invalide'),
});
//# sourceMappingURL=transaction.validator.js.map