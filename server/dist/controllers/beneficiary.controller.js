"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.deleteBeneficiary = exports.updateBeneficiary = exports.listBeneficiaries = exports.createBeneficiary = void 0;
const prisma_1 = require("../lib/prisma");
const errors_1 = require("../utils/errors");
const beneficiary_validator_1 = require("../validators/beneficiary.validator");
const createBeneficiary = async (req, res, next) => {
    try {
        const data = beneficiary_validator_1.beneficiarySchema.parse(req.body);
        const beneficiary = await prisma_1.prisma.beneficiary.create({
            data: { ...data, userId: req.user.userId },
        });
        res.status(201).json({ success: true, data: beneficiary });
    }
    catch (err) {
        next(err);
    }
};
exports.createBeneficiary = createBeneficiary;
const listBeneficiaries = async (req, res, next) => {
    try {
        const beneficiaries = await prisma_1.prisma.beneficiary.findMany({
            where: { userId: req.user.userId, isDeleted: false },
            orderBy: { createdAt: 'desc' },
        });
        res.json({ success: true, data: beneficiaries });
    }
    catch (err) {
        next(err);
    }
};
exports.listBeneficiaries = listBeneficiaries;
const updateBeneficiary = async (req, res, next) => {
    try {
        // ✅ Validation du param d'URL
        const { id } = beneficiary_validator_1.idParamSchema.parse(req.params);
        const data = beneficiary_validator_1.updateBeneficiarySchema.parse(req.body);
        const existing = await prisma_1.prisma.beneficiary.findFirst({
            where: { id, userId: req.user.userId, isDeleted: false },
        });
        if (!existing)
            throw new errors_1.AppError('Bénéficiaire introuvable', 404);
        const updated = await prisma_1.prisma.beneficiary.update({
            where: { id },
            data,
        });
        res.json({ success: true, data: updated });
    }
    catch (err) {
        next(err);
    }
};
exports.updateBeneficiary = updateBeneficiary;
const deleteBeneficiary = async (req, res, next) => {
    try {
        // ✅ Validation du param d'URL
        const { id } = beneficiary_validator_1.idParamSchema.parse(req.params);
        const existing = await prisma_1.prisma.beneficiary.findFirst({
            where: { id, userId: req.user.userId, isDeleted: false },
        });
        if (!existing)
            throw new errors_1.AppError('Bénéficiaire introuvable', 404);
        // Soft delete (on garde l'historique des transactions)
        await prisma_1.prisma.beneficiary.update({
            where: { id },
            data: { isDeleted: true },
        });
        res.json({ success: true, message: 'Bénéficiaire supprimé' });
    }
    catch (err) {
        next(err);
    }
};
exports.deleteBeneficiary = deleteBeneficiary;
//# sourceMappingURL=beneficiary.controller.js.map