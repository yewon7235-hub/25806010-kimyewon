import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import prisma from '../lib/prisma';

export interface JwtPayload {
  userId: string;
  email?: string;
}

declare global {
  namespace Express {
    interface Request {
      userId?: string;
    }
  }
}

export const authenticateToken = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ success: false, message: '로그인이 필요합니다.' });
    return;
  }

  const token = authHeader.split(' ')[1];
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    res.status(500).json({ success: false, message: 'JWT_SECRET 환경변수가 설정되지 않았습니다.' });
    return;
  }

  try {
    const decoded = jwt.verify(token, secret) as JwtPayload;
    if (typeof decoded !== 'object' || typeof decoded.userId !== 'string' || !decoded.userId) {
      res.status(401).json({ success: false, message: '유효하지 않은 인증 정보입니다.' });
      return;
    }

    const user = await prisma.user.findUnique({ where: { id: decoded.userId }, select: { id: true } });
    if (!user) {
      res.status(401).json({ success: false, message: '세션이 만료되었습니다. 다시 로그인해 주세요.' });
      return;
    }

    req.userId = user.id;
    next();
  } catch {
    res.status(401).json({ success: false, message: '인증 토큰이 만료되었거나 유효하지 않습니다.' });
  }
};

export const generateToken = (user: { id: string; email: string | null }): string => {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error('JWT_SECRET 환경변수가 설정되지 않았습니다.');
  }
  const expiresIn = (process.env.JWT_EXPIRES_IN || '7d') as jwt.SignOptions['expiresIn'];
  return jwt.sign({ userId: user.id, email: user.email || undefined }, secret, { expiresIn });
};
