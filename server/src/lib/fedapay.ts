import { FedaPay, Transaction as FedaTransaction, Payout } from 'fedapay';

if (!process.env.FEDAPAY_SECRET_KEY) {
  throw new Error('FEDAPAY_SECRET_KEY manquante dans .env');
}

FedaPay.setApiKey(process.env.FEDAPAY_SECRET_KEY);
FedaPay.setEnvironment((process.env.FEDAPAY_ENVIRONMENT as 'live' | 'sandbox') || 'live');

console.log(`[FEDAPAY] Mode: ${process.env.FEDAPAY_ENVIRONMENT || 'live'}`);

export { FedaPay, FedaTransaction, Payout };

// Mapping opérateur → mode FedaPay (à vérifier dans ton dashboard FedaPay !)
export const OPERATOR_TO_FEDAPAY_MODE: Record<'MTN' | 'MOOV', string> = {
  MTN: 'mtn_open',
  MOOV: 'moov_bj',
};