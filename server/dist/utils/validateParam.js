"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.validateId = exports.idParamSchema = void 0;
const zod_1 = require("zod");
exports.idParamSchema = zod_1.z.object({
    id: zod_1.z.string().uuid('Identifiant invalide'),
});
// Helper : retourne un string validé, ou jette une ZodError
const validateId = (params) => {
    return exports.idParamSchema.parse(params).id;
};
exports.validateId = validateId;
//# sourceMappingURL=validateParam.js.map