import { Router, Request, Response } from 'express';
import { randomUUID } from 'crypto';
import jwt from 'jsonwebtoken';
import prisma from '../lib/prisma';
import { authenticateToken, generateToken } from '../middleware/auth';

const router = Router();
const KAKAO_AUTHORIZE_URL = 'https://kauth.kakao.com/oauth/authorize';
const KAKAO_TOKEN_URL = 'https://kauth.kakao.com/oauth/token';
const KAKAO_USER_INFO_URL = 'https://kapi.kakao.com/v2/user/me';

function getFrontendUrl(): string {
  return (process.env.FRONTEND_URL || process.env.CLIENT_URL || 'http://localhost:5173').replace(/\/$/, '');
}

router.post('/mock', async (req: Request, res: Response): Promise<void> => {
  try {
    if (process.env.NODE_ENV === 'production') {
      res.status(403).json({ success: false, message: 'Mock 로그인은 사용할 수 없습니다.' });
      return;
    }
    const { email, nickname } = (req.body || {}) as { email?: string; nickname?: string };
    const normalizedEmail = (email || 'test@medilog.local').trim().toLowerCase();
    const normalizedNickname = (nickname || '테스트 사용자').trim();

    const user = await prisma.user.upsert({
      where: { email: normalizedEmail },
      update: { nickname: normalizedNickname },
      create: { provider: 'mock', email: normalizedEmail, nickname: normalizedNickname, points: 250, isPremium: false },
    });

    const token = generateToken(user);
    res.status(200).json({ success: true, data: { user, token } });
  } catch (error) {
    console.error('[MOCK LOGIN ERROR]', error);
    res.status(500).json({ success: false, message: 'Mock 로그인 중 오류가 발생했습니다.' });
  }
});

router.get('/kakao', (_req: Request, res: Response): void => {
  try {
    const restApiKey = process.env.KAKAO_REST_API_KEY;
    const redirectUri = process.env.KAKAO_REDIRECT_URI;
    const jwtSecret = process.env.JWT_SECRET;
    if (!restApiKey || !redirectUri || !jwtSecret) {
      res.status(500).json({ success: false, message: '카카오 로그인 환경변수가 설정되지 않았습니다.' });
      return;
    }

    const state = jwt.sign({ purpose: 'kakao_oauth_state', nonce: randomUUID() }, jwtSecret, { expiresIn: '10m' });
    const authorizeUrl = new URL(KAKAO_AUTHORIZE_URL);
    authorizeUrl.searchParams.set('response_type', 'code');
    authorizeUrl.searchParams.set('client_id', restApiKey);
    authorizeUrl.searchParams.set('redirect_uri', redirectUri);
    authorizeUrl.searchParams.set('state', state);
    res.redirect(authorizeUrl.toString());
  } catch (error) {
    console.error('[KAKAO START ERROR]', error);
    res.status(500).json({ success: false, message: '카카오 로그인을 시작할 수 없습니다.' });
  }
});

router.get('/kakao/callback', async (req: Request, res: Response): Promise<void> => {
  const frontendUrl = getFrontendUrl();
  try {
    const { code, state, error } = req.query;
    if (error) {
      res.redirect(`${frontendUrl}/auth/kakao/success?error=kakao_login_cancelled`);
      return;
    }
    if (typeof code !== 'string' || typeof state !== 'string') {
      res.redirect(`${frontendUrl}/auth/kakao/success?error=invalid_callback`);
      return;
    }

    const jwtSecret = process.env.JWT_SECRET;
    const restApiKey = process.env.KAKAO_REST_API_KEY;
    const redirectUri = process.env.KAKAO_REDIRECT_URI;
    if (!jwtSecret || !restApiKey || !redirectUri) {
      res.redirect(`${frontendUrl}/auth/kakao/success?error=server_error`);
      return;
    }

    try {
      const verified = jwt.verify(state, jwtSecret);
      if (typeof verified === 'string' || verified.purpose !== 'kakao_oauth_state') {
        throw new Error('Invalid state');
      }
    } catch {
      res.redirect(`${frontendUrl}/auth/kakao/success?error=invalid_state`);
      return;
    }

    const tokenBody = new URLSearchParams({
      grant_type: 'authorization_code',
      client_id: restApiKey,
      redirect_uri: redirectUri,
      code,
    });
    if (process.env.KAKAO_CLIENT_SECRET) {
      tokenBody.set('client_secret', process.env.KAKAO_CLIENT_SECRET);
    }

    const tokenRes = await fetch(KAKAO_TOKEN_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded;charset=utf-8' },
      body: tokenBody,
    });
    const tokenData = (await tokenRes.json()) as { access_token?: string };
    if (!tokenRes.ok || !tokenData.access_token) {
      res.redirect(`${frontendUrl}/auth/kakao/success?error=token_exchange_failed`);
      return;
    }

    const userRes = await fetch(KAKAO_USER_INFO_URL, {
      headers: { Authorization: `Bearer ${tokenData.access_token}` },
    });
    const kakaoUser = (await userRes.json()) as {
      id?: number | string;
      kakao_account?: { email?: string; profile?: { nickname?: string } };
    };
    if (!userRes.ok || kakaoUser.id == null) {
      res.redirect(`${frontendUrl}/auth/kakao/success?error=user_info_failed`);
      return;
    }

    const kakaoId = String(kakaoUser.id);
    const kakaoNickname = kakaoUser.kakao_account?.profile?.nickname || '카카오 사용자';
    const kakaoEmail = kakaoUser.kakao_account?.email?.trim().toLowerCase() || null;

    const emailOwner = kakaoEmail ? await prisma.user.findUnique({ where: { email: kakaoEmail } }) : null;
    const safeEmail = emailOwner && emailOwner.providerId !== kakaoId ? null : kakaoEmail;

    let user = await prisma.user.findUnique({ where: { providerId: kakaoId } });
    if (!user) {
      user = await prisma.user.create({
        data: { provider: 'kakao', providerId: kakaoId, nickname: kakaoNickname, email: safeEmail },
      });
    } else {
      user = await prisma.user.update({
        where: { id: user.id },
        data: { nickname: kakaoNickname, email: safeEmail ?? user.email },
      });
    }

    const serviceToken = generateToken(user);
    const callbackUrl = new URL(`${frontendUrl}/auth/kakao/success`);
    callbackUrl.hash = new URLSearchParams({ token: serviceToken }).toString();
    res.redirect(callbackUrl.toString());
  } catch (error) {
    console.error('[KAKAO CALLBACK ERROR]', error);
    res.redirect(`${frontendUrl}/auth/kakao/success?error=server_error`);
  }
});

router.get('/me', authenticateToken, async (req: Request, res: Response): Promise<void> => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.userId! },
      select: { id: true, provider: true, email: true, nickname: true, points: true, isPremium: true, premiumExpiresAt: true },
    });
    if (!user) {
      res.status(404).json({ success: false, message: '사용자 정보를 찾을 수 없습니다.' });
      return;
    }
    res.status(200).json({ success: true, data: user });
  } catch (error) {
    console.error('[USER INFO ERROR]', error);
    res.status(500).json({ success: false, message: '사용자 정보 조회에 실패했습니다.' });
  }
});

export default router;
