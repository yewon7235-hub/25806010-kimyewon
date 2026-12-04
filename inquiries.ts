import { Router, Request, Response } from 'express';
import { randomUUID } from 'crypto';
import { z } from 'zod';
import prisma from '../lib/prisma';
import { authenticateToken } from '../middleware/auth';

const router = Router();
const inquirySchema = z.object({
  type: z.enum(['refund', 'payment', 'subscription', 'delivery', 'etc']),
  reason: z.string().trim().min(5, '문의 내용을 5자 이상 입력해 주세요.').max(2000),
});

router.post('/', authenticateToken, async (req: Request, res: Response): Promise<void> => {
  try {
    const validation = inquirySchema.safeParse(req.body);
    if (!validation.success) {
      res.status(400).json({ success: false, message: '문의 내용을 확인해 주세요.' });
      return;
    }
    const inquiryNo = `RF-${Date.now()}-${randomUUID().slice(0, 4).toUpperCase()}`;
    const inquiry = await prisma.refundInquiry.create({
      data: { userId: req.userId!, inquiryNo, type: validation.data.type, reason: validation.data.reason, status: '접수완료' },
    });
    res.status(201).json({ success: true, data: inquiry });
  } catch {
    res.status(500).json({ success: false, message: '문의 등록에 실패했습니다.' });
  }
});

router.get('/', authenticateToken, async (req: Request, res: Response): Promise<void> => {
  try {
    const inquiries = await prisma.refundInquiry.findMany({ where: { userId: req.userId! }, orderBy: { createdAt: 'desc' } });
    res.status(200).json({ success: true, data: inquiries });
  } catch {
    res.status(500).json({ success: false, message: '문의 목록을 불러오지 못했습니다.' });
  }
});

export default router;
