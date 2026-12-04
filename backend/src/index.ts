import 'dotenv/config';
import express, { Request, Response, NextFunction } from 'express';
import cors from 'cors';
import prisma from './lib/prisma';

import authRouter from './routes/auth';
import medsRouter from './routes/meds';
import recycleRouter from './routes/recycle';
import shopRouter from './routes/shop';
import subscriptionsRouter from './routes/subscriptions';
import inquiriesRouter from './routes/inquiries';
import scanRouter from './routes/scan';

const app = express();
const PORT = Number(process.env.PORT) || 4000;

const allowedOrigins = [
  'http://localhost:5173',
  'http://127.0.0.1:5173',
  process.env.CLIENT_URL,
  process.env.FRONTEND_URL,
].filter((origin): origin is string => Boolean(origin));

app.use(
  cors({
    origin(origin, callback) {
      if (!origin || allowedOrigins.includes(origin)) callback(null, true);
      else callback(new Error(`CORS blocked: ${origin}`));
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  })
);

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

app.get('/api/health', (_req: Request, res: Response) => {
  res.status(200).json({ success: true, message: 'MediLog AI API Server is running.' });
});

app.use('/api/auth', authRouter);
app.use('/api/meds', medsRouter);
app.use('/api/recycle', recycleRouter);
app.use('/api/shop', shopRouter);
app.use('/api/subscriptions', subscriptionsRouter);
app.use('/api/inquiries', inquiriesRouter);
app.use('/api/scan', scanRouter);

app.use((req: Request, res: Response) => {
  res.status(404).json({ success: false, message: '요청한 API를 찾을 수 없습니다.', path: req.originalUrl });
});

app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
  console.error('[SERVER ERROR]', err);
  res.status(500).json({ success: false, message: err.message || '서버 내부 오류가 발생했습니다.' });
});

prisma.$connect().then(() => {
  app.listen(PORT, () => {
    console.log(`MediLog AI Backend running at http://localhost:${PORT}`);
  });
});

export default app;
