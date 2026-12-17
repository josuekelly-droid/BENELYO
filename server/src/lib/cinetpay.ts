// Client CinetPay — payin (carte) + payout (Mobile Money) + vérification

const API_KEY = process.env.CINETPAY_API_KEY!;
const SITE_ID = process.env.CINETPAY_SITE_ID!;
const PASSWORD = process.env.CINETPAY_PASSWORD!;  // requis pour payout
const MODE = process.env.CINETPAY_MODE || 'sandbox';

const BASE_URL =
  MODE === 'live'
    ? 'https://api-checkout.cinetpay.com/v2'
    : 'https://api-checkout.cinetpay.com/v2'; // même URL, sandbox via site_id
const PAYOUT_URL = 'https://client.cinetpay.com/v1';

if (!API_KEY || !SITE_ID) {
  console.error('[CINETPAY] Variables manquantes (API_KEY, SITE_ID)');
}

// ===== PAYIN — création de la session de paiement =====
export interface CreatePaymentParams {
  transactionId: string;   // notre référence unique (ex: tx.reference)
  amountXof: number;       // montant brut envoyé à CinetPay (gross)
  description: string;
  customerName: string;
  customerSurname: string;
  customerEmail: string;
  customerPhone: string;
  notifyUrl: string;
  returnUrl: string;
}

export const createCinetPayPayment = async (params: CreatePaymentParams) => {
  const payload = {
    apikey: API_KEY,
    site_id: SITE_ID,
    transaction_id: params.transactionId,
    amount: params.amountXof,
    currency: 'XOF',
    description: params.description,
    customer_name: params.customerName,
    customer_surname: params.customerSurname,
    customer_email: params.customerEmail,
    customer_phone_number: params.customerPhone,
    customer_country: 'FR',
    notify_url: params.notifyUrl,
    return_url: params.returnUrl,
    channels: 'CREDIT_CARD',
    lang: 'fr',
  };

  const res = await fetch(`${BASE_URL}/payment`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });

  const json: any = await res.json();

  if (json.code !== '201' || !json.data?.payment_url) {
    console.error('[CINETPAY PAYIN ERROR]', json);
    throw new Error(
      `CinetPay payin failed (${json.code}): ${json.message || 'unknown'}`
    );
  }

  return {
    paymentUrl: json.data.payment_url as string,
    paymentToken: json.data.payment_token as string,
    providerId: params.transactionId,
  };
};

// ===== CHECK — vérifier le statut d'un paiement =====
export const checkCinetPayPayment = async (transactionId: string) => {
  const res = await fetch(`${BASE_URL}/payment/check`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      apikey: API_KEY,
      site_id: SITE_ID,
      transaction_id: transactionId,
    }),
  });
  const json: any = await res.json();
  return {
    status: json.data?.status as string | undefined, // ACCEPTED, REFUSED, WAITING
    raw: json,
  };
};

// ===== PAYOUT — envoi vers Mobile Money =====
interface PayoutAuth {
  token: string;
  expiresAt: number;
}

let payoutAuth: PayoutAuth | null = null;

const getPayoutToken = async (): Promise<string> => {
  if (payoutAuth && payoutAuth.expiresAt > Date.now() + 60_000) {
    return payoutAuth.token;
  }

  const res = await fetch(`${PAYOUT_URL}/auth/login?lang=fr`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ apikey: API_KEY, password: PASSWORD }),
  });
  const json: any = await res.json();
  if (json.code !== 0 || !json.token) {
    console.error('[CINETPAY AUTH ERROR]', json);
    throw new Error(`CinetPay auth failed: ${json.message}`);
  }
  payoutAuth = { token: json.token, expiresAt: Date.now() + 24 * 60 * 60 * 1000 };
  return json.token;
};

export interface CreatePayoutParams {
  transactionId: string;   // notre référence (unique par payout)
  amountXof: number;       // montant net reçu par le bénéficiaire
  phone: string;           // format international sans + (ex: "2290151827718")
  prefix: string;          // ex: "229"
  name: string;            // nom du bénéficiaire
  surname: string;
  notifyUrl: string;
}

export const createCinetPayPayout = async (params: CreatePayoutParams) => {
  const token = await getPayoutToken();

  const res = await fetch(`${PAYOUT_URL}/transfer/money/send/contact?lang=fr&token=${token}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      data: [
        {
          prefix: params.prefix,
          phone: params.phone,
          amount: params.amountXof,
          name: params.name,
          surname: params.surname,
          merchant_transaction_id: params.transactionId,
          notify_url: params.notifyUrl,
        },
      ],
    }),
  });

  const json: any = await res.json();

  if (json.code !== 0) {
    console.error('[CINETPAY PAYOUT ERROR]', json);
    throw new Error(
      `CinetPay payout failed (${json.code}): ${json.message}`
    );
  }

  const first = json.data?.[0];
  return {
    providerId: first?.transaction_id ?? params.transactionId,
    status: first?.status ?? 'PENDING',
    raw: first,
  };
};