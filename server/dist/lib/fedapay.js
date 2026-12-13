"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.OPERATOR_TO_FEDAPAY_MODE = exports.Payout = exports.FedaTransaction = exports.FedaPay = void 0;
const fedapay_1 = require("fedapay");
Object.defineProperty(exports, "FedaPay", { enumerable: true, get: function () { return fedapay_1.FedaPay; } });
Object.defineProperty(exports, "FedaTransaction", { enumerable: true, get: function () { return fedapay_1.Transaction; } });
Object.defineProperty(exports, "Payout", { enumerable: true, get: function () { return fedapay_1.Payout; } });
if (!process.env.FEDAPAY_SECRET_KEY) {
    throw new Error('FEDAPAY_SECRET_KEY manquante dans .env');
}
fedapay_1.FedaPay.setApiKey(process.env.FEDAPAY_SECRET_KEY);
fedapay_1.FedaPay.setEnvironment(process.env.FEDAPAY_ENVIRONMENT || 'live');
console.log(`[FEDAPAY] Mode: ${process.env.FEDAPAY_ENVIRONMENT || 'live'}`);
// Mapping opérateur → mode FedaPay (à vérifier dans ton dashboard FedaPay !)
exports.OPERATOR_TO_FEDAPAY_MODE = {
    MTN: 'mtn_open',
    MOOV: 'moov_bj',
};
//# sourceMappingURL=fedapay.js.map