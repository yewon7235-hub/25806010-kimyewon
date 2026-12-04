import { Router, Request, Response } from 'express';
import { randomUUID } from 'crypto';
import { z } from 'zod';
import prisma from '../lib/prisma';
import { authenticateToken } from '../middleware/auth';

const router = Router();

const PREMIUM_PLANS = {
  monthly: { amount: 3900, name: '우리집 약상자 프리미엄 월간 이용권', months: 1 },
  yearly: { amount: 39000, name: '우리집 약상자 프리미엄 연간 이용권', months: 12 },
} as const;

type PremiumPlan = keyof typeof PREMIUM_PLANS;

function isPremiumPlan(v: unknown): v is PremiumPlan {
  return v === 'monthly' || v === 'yearly';
}

function addMonths(date: Date, months: number): Date {
  const result = new Date(date);
  const day = result.getDate();
  result.setDate(1);
  result.setMonth(result.getMonth() + months);
  const lastDay = new Date(result.getFullYear(), result.getMonth() + 1, 0).getDate();
  result.setDate(Math.min(day, lastDay));
  return result;
}

router.get('/me', authenticateToken, async (req: Request, res: Response): Promise<void> => {
  try {
    const user = await prisma.user.findUnique({ where: { id: req.userId! }, select: { isPremium: true, premiumExpiresAt: true } });
    if (!user) {
      res.status(404).json({ success: false, message: '사용자를 찾을 수 없습니다.' });
      return;
    }
    const now = new Date();
    const isExpired = Boolean(user.isPremium && user.premiumExpiresAt && user.premiumExpiresAt <= now);
    if (isExpired) {
      await prisma.user.update({ where: { id: req.userId! }, data: { isPremium: false } });
    }
    const subscription = await prisma.subscription.findFirst({
      where: { userId: req.userId!, isActive: true },
      orderBy: { createdAt: 'desc' },
    });
    res.status(200).json({ success: true, data: { isPremium: isExpired ? false : user.isPremium, subscription } });
  } catch {
    res.status(500).json({ success: false, message: '구독 정보를 불러오지 못했습니다.' });
  }
});

router.post('/prepare', authenticateToken, async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.userId!;
    const { plan } = req.body;
    if (!isPremiumPlan(plan)) {
      res.status(400).json({ success: false, message: '올바른 구독 상품을 선택해 주세요.' });
      return;
    }
    const product = PREMIUM_PLANS[plan];
    const paymentId = `medilog_${randomUUID().replace(/-/g, '')}`;
    const order = await prisma.paymentReceipt.create({
      data: { paymentId, userId, plan, amount: product.amount, currency: 'KRW', status: 'PENDING' },
    });
    res.status(201).json({
      success: true,
      data: {
        paymentId: order.paymentId,
        plan,
        orderName: product.name,
        amount: product.amount,
        currency: 'KRW',
        customData: { userId, plan },
      },
    });
  } catch {
    res.status(500).json({ success: false, message: '결제 준비 중 오류가 발생했습니다.' });
  }
});

router.post('/verify', authenticateToken, async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.userId!;
    const { paymentId } = req.body;
    if (typeof paymentId !== 'string' || paymentId.length < 6) {
      res.status(400).json({ success: false, message: '올바른 결제 ID가 아닙니다.' });
      return;
    }
    const apiSecret = process.env.PORTONE_API_SECRET;
    const storeId = process.env.PORTONE_STORE_ID;
    if (!apiSecret || !storeId) {
      res.status(500).json({ success: false, message: '결제 서버 설정이 완료되지 않았습니다.' });
      return;
    }

    const order = await prisma.paymentReceipt.findUnique({ where: { paymentId } });
    if (!order || order.userId !== userId) {
      res.status(404).json({ success: false, message: '결제 주문을 찾을 수 없습니다.' });
      return;
    }
    if (order.status === 'PAID') {
      res.status(200).json({ success: true, data: { isPremium: true, plan: order.plan, expiresAt: order.expiresAt, alreadyVerified: true } });
      return;
    }

    const portoneRes = await fetch(`https://api.portone.io/payments/${encodeURIComponent(paymentId)}`, {
      headers: { Authorization: `PortOne ${apiSecret}` },
    });
    if (!portoneRes.ok) {
      res.status(502).json({ success: false, message: 'PG사 결제 내역을 조회하지 못했습니다.' });
      return;
    }
    const payment = (await portoneRes.json()) as any;
    if (
      payment.id !== paymentId ||
      (payment.storeId && payment.storeId !== storeId) ||
      payment.status !== 'PAID' ||
      payment.amount?.total !== order.amount ||
      payment.currency !== 'KRW' ||
      payment.customData?.userId !== userId ||
      payment.customData?.plan !== order.plan
    ) {
      res.status(400).json({ success: false, message: '결제 검증 정보가 일치하지 않습니다.' });
      return;
    }

    const plan = order.plan as PremiumPlan;
    const result = await prisma.$transaction(async (tx) => {
      const user = await tx.user.findUnique({ where: { id: userId } });
      const now = new Date();
      const base = user?.premiumExpiresAt && user.premiumExpiresAt > now ? user.premiumExpiresAt : now;
      const expiresAt = addMonths(base, PREMIUM_PLANS[plan].months);

      await tx.paymentReceipt.update({ where: { paymentId }, data: { status: 'PAID', paidAt: now, expiresAt } });
      await tx.subscription.updateMany({ where: { userId, isActive: true }, data: { isActive: false } });
      await tx.subscription.create({
        data: { userId, isActive: true, plan, amount: order.amount, startDate: now, nextBillingDate: expiresAt, paymentProvider: 'portone', orderNumber: paymentId },
      });
      await tx.user.update({ where: { id: userId }, data: { isPremium: true, premiumExpiresAt: expiresAt } });
      return expiresAt;
    });

    res.status(200).json({ success: true, data: { isPremium: true, plan, expiresAt: result, alreadyVerified: false } });
  } catch (error) {
    console.error('[PAYMENT VERIFY ERROR]', error);
    res.status(500).json({ success: false, message: '결제 검증 중 오류가 발생했습니다.' });
  }
});

const subscribeSchema = z.object({
  plan: z.enum(['monthly', 'yearly']),
  paymentProvider: z.enum(['kakaopay', 'card', 'mock']).default('mock'),
});

router.post('/subscribe', authenticateToken, async (req: Request, res: Response): Promise<void> => {
  try {
    if (process.env.NODE_ENV === 'production') {
      res.status(403).json({ success: false, message: '운영 환경에서는 /prepare 및 /verify를 사용해 주세요.' });
      return;
    }
    const validation = subscribeSchema.safeParse(req.body);
    if (!validation.success) {
      res.status(400).json({ success: false, message: '구독 정보가 올바르지 않습니다.' });
      return;
    }
    const { plan, paymentProvider } = validation.data;
    const amount = PREMIUM_PLANS[plan].amount;
    const now = new Date();
    const nextBillingDate = addMonths(now, PREMIUM_PLANS[plan].months);
    const orderNumber = `SUB-${Date.now()}-${randomUUID().slice(0, 6).toUpperCase()}`;

    const result = await prisma.$transaction(async (tx) => {
      await tx.subscription.updateMany({ where: { userId: req.userId!, isActive: true }, data: { isActive: false } });
      const subscription = await tx.subscription.create({
        data: { userId: req.userId!, isActive: true, plan, amount, startDate: now, nextBillingDate, cancelScheduled: false, paymentProvider, orderNumber },
      });
      const user = await tx.user.update({
        where: { id: req.userId! },
        data: { isPremium: true, premiumExpiresAt: nextBillingDate },
        select: { id: true, points: true, isPremium: true },
      });
      return { subscription, user };
    });

    res.status(201).json({ success: true, data: result });
  } catch {
    res.status(500).json({ success: false, message: '구독 신청에 실패했습니다.' });
  }
});

router.patch('/cancel', authenticateToken, async (req: Request, res: Response): Promise<void> => {
  try {
    const subscription = await prisma.subscription.findFirst({ where: { userId: req.userId!, isActive: true }, orderBy: { createdAt: 'desc' } });
    if (!subscription) {
      res.status(404).json({ success: false, message: '활성화된 구독이 없습니다.' });
      return;
    }
    const updated = await prisma.subscription.update({ where: { id: subscription.id }, data: { cancelScheduled: true } });
    res.status(200).json({ success: true, data: { subscription: updated } });
  } catch {
    res.status(500).json({ success: false, message: '구독 해지 예약에 실패했습니다.' });
  }
});

router.patch('/resume', authenticateToken, async (req: Request, res: Response): Promise<void> => {
  try {
    const subscription = await prisma.subscription.findFirst({ where: { userId: req.userId!, isActive: true }, orderBy: { createdAt: 'desc' } });
    if (!subscription) {
      res.status(404).json({ success: false, message: '활성화된 구독이 없습니다.' });
      return;
    }
    const updated = await prisma.subscription.update({ where: { id: subscription.id }, data: { cancelScheduled: false } });
    res.status(200).json({ success: true, data: updated });
  } catch {
    res.status(500).json({ success: false, message: '구독 해지 취소에 실패했습니다.' });
  }
});

export default router;
