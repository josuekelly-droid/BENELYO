import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import { connectRedis } from './lib/redis';
import { errorHandler } from './middlewares/error.middleware';
import authRoutes from './routes/auth.routes';
import beneficiaryRoutes from './routes/beneficiary.routes';
import transactionRoutes from './routes/transaction.routes';

const app = express();
const PORT = process.env.PORT || 5000;

app.use(helmet());
app.use(cors({ origin: 'http://localhost:3000', credentials: true }));
app.use(express.json());
app.use(cookieParser());

app.get('/api/health', (_req, res) => res.json({ status: 'OK' }));

app.use('/api/auth', authRoutes);
app.use('/api/beneficiaries', beneficiaryRoutes);
app.use('/api/transactions', transactionRoutes);

app.use(errorHandler);

const start = async () => {
  await connectRedis();
  app.listen(PORT, () => console.log(`[SERVER] Running on http://localhost:${PORT}`));
};

start();