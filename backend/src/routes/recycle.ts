import { Router, Request, Response } from 'express';
import { Prisma } from '@prisma/client';
import prisma from '../lib/prisma';
import { authenticateToken } from '../middleware/auth';
import { RECYCLE_SPOTS } from '../config/recycleSpots';

const router = Router();
const BASE_POINTS = 100;
const MAX_GPS_ACCURACY = 50;

function getKoreaDateKey(): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Seoul',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date());
  const y = parts.find((p) => p.type === 'year')?.value;
  const m = parts.find((p) => p.type === 'month')?.value;
  const d = parts.find((p) => p.type === 'day')?.value;
  return `${y}-${m}-${d}`;
}

function getDistanceInMeters(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371000;
  const rad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = rad(lat2 - lat1);
  const dLon = rad(lon2 - lon1);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(dLon / 2) ** 2;
  return R * (2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
}

router.get('/info', authenticateToken, async (req: Request, res: Response): Promise<void> => {
  try {
    const user = await prisma.user.findUnique({ where: { id: req.userId! }, select: { points: true, isPremium: true } });
    if (!user) {
      res.status(404).json({ success: false, message: '사용자를 찾을 수 없습니다.' });
      return;
    }
    res.status(200).json({
      success: true,
      data: {
        currentPoints: user.points,
        isPremium: user.isPremium,
        basePoints: BASE_POINTS,
        expectedReward: user.isPremium ? BASE_POINTS * 2 : BASE_POINTS,
        spots: RECYCLE_SPOTS,
      },
    });
  } catch {
    res.status(500).json({ success: false, message: '수거 정보를 불러오지 못했습니다.' });
  }
});

router.post('/earn', authenticateToken, async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.userId!;
    const { spotId, latitude, longitude, accuracy } = req.body;

    if (
      typeof spotId !== 'string' || !spotId.trim() ||
      typeof latitude !== 'number' || typeof longitude !== 'number' ||
      !Number.isFinite(latitude) || !Number.isFinite(longitude)
    ) {
      res.status(400).json({ success: false, message: '수거함 ID 또는 위치 정보가 올바르지 않습니다.' });
      return;
    }

    if (typeof accuracy === 'number' && accuracy > MAX_GPS_ACCURACY) {
      res.status(400).json({ success: false, message: '현재 위치의 정확도가 낮습니다. 위치를 다시 확인해 주세요.' });
      return;
    }

    const selectedSpot = RECYCLE_SPOTS.find((s) => s.spotId === spotId);
    if (!selectedSpot) {
      res.status(404).json({ success: false, message: '등록되지 않은 수거함입니다.' });
      return;
    }

    const distance = getDistanceInMeters(latitude, longitude, selectedSpot.latitude, selectedSpot.longitude);
    if (distance > selectedSpot.radius) {
      res.status(403).json({
        success: false,
        message: '수거함 근처에서만 적립할 수 있습니다.',
        data: { distance: Math.round(distance), allowedDistance: selectedSpot.radius },
      });
      return;
    }

    const earnedDate = getKoreaDateKey();
    const result = await prisma.$transaction(async (tx) => {
      const user = await tx.user.findUnique({ where: { id: userId }, select: { isPremium: true } });
      if (!user) throw new Error('USER_NOT_FOUND');
      const earnedPoints = user.isPremium ? BASE_POINTS * 2 : BASE_POINTS;

      const log = await tx.recycleLog.create({
        data: { userId, spotId, earnedPoints, earnedDate, latitude, longitude, distance: Math.round(distance) },
      });
      const updatedUser = await tx.user.update({
        where: { id: userId },
        data: { points: { increment: earnedPoints } },
        select: { points: true },
      });
      return { log, earnedPoints, totalPoints: updatedUser.points };
    });

    res.status(200).json({
      success: true,
      message: '폐의약품 수거 인증이 완료되었습니다.',
      data: {
        earnedPoints: result.earnedPoints,
        totalPoints: result.totalPoints,
        spotId: result.log.spotId,
        earnedDate: result.log.earnedDate,
        distance: result.log.distance,
      },
    });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
      res.status(409).json({ success: false, message: '오늘은 이미 폐의약품 적립을 완료했습니다.' });
      return;
    }
    console.error('[Recycle Earn Error]', error);
    res.status(500).json({ success: false, message: '폐의약품 적립 처리 중 오류가 발생했습니다.' });
  }
});

export default router;
