import { Router, Request, Response } from 'express';
import { z } from 'zod';
import prisma from '../lib/prisma';
import { authenticateToken } from '../middleware/auth';

const router = Router();

interface PublicDrugApiItem {
  itemSeq?: string;
  itemName?: string;
  entpName?: string;
  efcyQesitm?: string;
  useMethodQesitm?: string;
  atpnWarnQesitm?: string;
  atpnQesitm?: string;
  depositMethodQesitm?: string;
}

function cleanDrugText(value?: string): string {
  if (!value) return '';
  return value
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(p|div|li)>/gi, '\n')
    .replace(/<[^>]*>/g, '')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

const medicineSchema = z.object({
  profileType: z.enum(['me', 'parent']).default('me'),
  name: z.string().trim().min(1, '약품명을 입력해 주세요.').max(100),
  category: z.string().trim().max(100).nullable().optional(),
  symptomsJson: z.union([z.string(), z.array(z.string())]).optional(),
  qty: z.number().int().min(0).default(0),
  unit: z.string().trim().min(1).max(30).default('정'),
  expDate: z.string().nullable().optional(),
  dosage: z.string().nullable().optional(),
  note: z.string().nullable().optional(),
});

const updateMedicineSchema = medicineSchema.omit({ profileType: true }).partial();

const convertMedicineData = (data: Record<string, unknown>) => {
  const result: Record<string, unknown> = { ...data };
  if (Array.isArray(result.symptomsJson)) {
    result.symptomsJson = JSON.stringify(result.symptomsJson);
  }
  if (typeof result.expDate === 'string' && result.expDate.trim()) {
    const date = new Date(result.expDate);
    if (Number.isNaN(date.getTime())) throw new Error('유효하지 않은 유통기한입니다.');
    result.expDate = date;
  } else if (result.expDate === '') {
    result.expDate = null;
  }
  return result;
};

router.get('/public-search', async (req: Request, res: Response): Promise<void> => {
  try {
    const name = typeof req.query.name === 'string' ? req.query.name.trim() : '';
    if (!name) {
      res.status(400).json({ success: false, message: '검색할 의약품명을 입력해 주세요.' });
      return;
    }
    const serviceKey = process.env.DATA_GO_KR_SERVICE_KEY;
    if (!serviceKey) {
      res.status(500).json({ success: false, message: '의약품 정보 서비스 설정이 완료되지 않았습니다.' });
      return;
    }

    const apiUrl = new URL('https://apis.data.go.kr/1471000/DrbEasyDrugInfoService/getDrbEasyDrugList');
    apiUrl.searchParams.set('serviceKey', serviceKey);
    apiUrl.searchParams.set('itemName', name);
    apiUrl.searchParams.set('pageNo', '1');
    apiUrl.searchParams.set('numOfRows', '10');
    apiUrl.searchParams.set('type', 'json');

    const apiResponse = await fetch(apiUrl.toString(), {
      headers: { Accept: 'application/json' },
      signal: AbortSignal.timeout(10000),
    });
    if (!apiResponse.ok) {
      res.status(502).json({ success: false, message: '공공 의약품 정보 서버에 연결할 수 없습니다.' });
      return;
    }

    const apiData = (await apiResponse.json()) as any;
    const rawItems = Array.isArray(apiData?.body?.items)
      ? apiData.body.items
      : apiData?.body?.items?.item;
    const items: PublicDrugApiItem[] =
      rawItems == null ? [] : Array.isArray(rawItems) ? rawItems : [rawItems];

    const medicines = items.map((item) => ({
      itemSeq: item.itemSeq || '',
      itemName: item.itemName || '',
      entpName: item.entpName || '',
      efcyQesitm: cleanDrugText(item.efcyQesitm),
      useMethodQesitm: cleanDrugText(item.useMethodQesitm),
      atpnQesitm: cleanDrugText(item.atpnQesitm),
      depositMethodQesitm: cleanDrugText(item.depositMethodQesitm),
      atpnWarnQesitm: cleanDrugText(item.atpnWarnQesitm),
    }));

    res.status(200).json({
      success: true,
      data: { keyword: name, totalCount: apiData?.body?.totalCount ?? medicines.length, items: medicines },
    });
  } catch (error) {
    console.error('[e약은요 Search Error]', error);
    res.status(500).json({ success: false, message: '의약품 정보 검색 중 오류가 발생했습니다.' });
  }
});

router.get('/', authenticateToken, async (req: Request, res: Response): Promise<void> => {
  try {
    const profileType = req.query.profileType;
    if (profileType !== undefined && profileType !== 'me' && profileType !== 'parent') {
      res.status(400).json({ success: false, message: 'profileType은 me 또는 parent만 가능합니다.' });
      return;
    }
    const medicines = await prisma.medicine.findMany({
      where: { userId: req.userId!, ...(profileType ? { profileType: String(profileType) } : {}) },
      orderBy: { createdAt: 'desc' },
    });
    res.status(200).json({ success: true, count: medicines.length, data: medicines });
  } catch (error) {
    console.error('[MEDICINE LIST ERROR]', error);
    res.status(500).json({ success: false, message: '약품 목록을 불러오지 못했습니다.' });
  }
});

router.get('/:id', authenticateToken, async (req: Request, res: Response): Promise<void> => {
  try {
    const medicine = await prisma.medicine.findFirst({ where: { id: req.params.id, userId: req.userId! } });
    if (!medicine) {
      res.status(404).json({ success: false, message: '약품을 찾을 수 없습니다.' });
      return;
    }
    res.status(200).json({ success: true, data: medicine });
  } catch (error) {
    console.error('[MEDICINE DETAIL ERROR]', error);
    res.status(500).json({ success: false, message: '약품 상세 조회에 실패했습니다.' });
  }
});

router.post('/', authenticateToken, async (req: Request, res: Response): Promise<void> => {
  try {
    const validation = medicineSchema.safeParse(req.body);
    if (!validation.success) {
      res.status(400).json({ success: false, message: '입력 데이터가 올바르지 않습니다.', errors: validation.error.flatten() });
      return;
    }
    const data = convertMedicineData(validation.data);
    const medicine = await prisma.medicine.create({ data: { ...data, userId: req.userId! } as any });
    res.status(201).json({ success: true, data: medicine });
  } catch (error) {
    res.status(400).json({ success: false, message: error instanceof Error ? error.message : '약품 등록에 실패했습니다.' });
  }
});

router.patch('/:id', authenticateToken, async (req: Request, res: Response): Promise<void> => {
  try {
    const validation = updateMedicineSchema.safeParse(req.body);
    if (!validation.success) {
      res.status(400).json({ success: false, message: '수정 데이터가 올바르지 않습니다.' });
      return;
    }
    const existing = await prisma.medicine.findFirst({ where: { id: req.params.id, userId: req.userId! } });
    if (!existing) {
      res.status(404).json({ success: false, message: '수정할 약품을 찾을 수 없습니다.' });
      return;
    }
    const data = convertMedicineData(validation.data);
    const updated = await prisma.medicine.update({ where: { id: existing.id }, data: data as any });
    res.status(200).json({ success: true, data: updated });
  } catch (error) {
    res.status(400).json({ success: false, message: error instanceof Error ? error.message : '약품 수정에 실패했습니다.' });
  }
});

router.patch('/:id/dose', authenticateToken, async (req: Request, res: Response): Promise<void> => {
  try {
    const result = await prisma.medicine.updateMany({
      where: { id: req.params.id, userId: req.userId!, qty: { gt: 0 } },
      data: { qty: { decrement: 1 } },
    });
    if (result.count === 0) {
      res.status(409).json({ success: false, message: '남은 약품 수량이 없거나 약품을 찾을 수 없습니다.' });
      return;
    }
    const updated = await prisma.medicine.findFirst({ where: { id: req.params.id, userId: req.userId! } });
    res.status(200).json({ success: true, data: updated });
  } catch (error) {
    res.status(500).json({ success: false, message: '복용 처리에 실패했습니다.' });
  }
});

router.delete('/:id', authenticateToken, async (req: Request, res: Response): Promise<void> => {
  try {
    const existing = await prisma.medicine.findFirst({ where: { id: req.params.id, userId: req.userId! } });
    if (!existing) {
      res.status(404).json({ success: false, message: '삭제할 약품을 찾을 수 없습니다.' });
      return;
    }
    await prisma.medicine.delete({ where: { id: existing.id } });
    res.status(200).json({ success: true, data: { id: existing.id } });
  } catch (error) {
    res.status(500).json({ success: false, message: '약품 삭제에 실패했습니다.' });
  }
});

export default router;
