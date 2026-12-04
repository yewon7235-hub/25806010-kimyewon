import { Router, Request, Response } from 'express';
import { randomUUID } from 'crypto';
import { z } from 'zod';
import prisma from '../lib/prisma';
import { authenticateToken } from '../middleware/auth';

const router = Router();

const SHOP_ITEMS = [
  { id: 'vitamin-c', name: '유한양행 고함량 비타민 C 1000mg', description: '일상적인 건강 관리를 위한 비타민 C', points: 300, category: 'vitamin' },
  { id: 'vitamin-b', name: '고함량 비타민 B군', description: '비타민 B군 복합 제품', points: 500, category: 'vitamin' },
  { id: 'omega-3', name: '오메가3', description: '오메가3 함유 건강기능식품', points: 800, category: 'health' },
];

router.get('/items', authenticateToken, (_req: Request, res: Response): void => {
  res.status(200).json({ success: true, data: SHOP_ITEMS });
});

const purchaseSchema = z.object({ itemId: z.string().min(1) });

router.post('/purchase', authenticateToken, async (req: Request, res: Response): Promise<void> => {
  try {
    const validation = purchaseSchema.safeParse(req.body);
    if (!validation.success) {
      res.status(400).json({ success: false, message: '상품 정보가 올바르지 않습니다.' });
      return;
    }
    const item = SHOP_ITEMS.find((p) => p.id === validation.data.itemId);
    if (!item) {
      res.status(404).json({ success: false, message: '존재하지 않는 상품입니다.' });
      return;
    }

    const orderNo = `ML${Date.now()}${randomUUID().slice(0, 6).toUpperCase()}`;
    const result = await prisma.$transaction(async (tx) => {
      const deduction = await tx.user.updateMany({
        where: { id: req.userId!, points: { gte: item.points } },
        data: { points: { decrement: item.points } },
      });
      if (deduction.count === 0) throw new Error('INSUFFICIENT_POINTS');

      const order = await tx.deliveryOrder.create({
        data: { userId: req.userId!, orderNo, itemName: item.name, pointsPaid: item.points, status: '주문접수' },
      });
      const user = await tx.user.findUnique({ where: { id: req.userId! }, select: { points: true } });
      return { order, remainingPoints: user!.points };
    });

    res.status(201).json({ success: true, data: result });
  } catch (error) {
    if (error instanceof Error && error.message === 'INSUFFICIENT_POINTS') {
      res.status(400).json({ success: false, message: '보유 포인트가 부족합니다.' });
      return;
    }
    res.status(500).json({ success: false, message: '상품 교환에 실패했습니다.' });
  }
});

router.get('/orders', authenticateToken, async (req: Request, res: Response): Promise<void> => {
  try {
    const orders = await prisma.deliveryOrder.findMany({ where: { userId: req.userId! }, orderBy: { createdAt: 'desc' } });
    res.status(200).json({ success: true, data: orders });
  } catch {
    res.status(500).json({ success: false, message: '주문 목록을 불러오지 못했습니다.' });
  }
});

export default router;
