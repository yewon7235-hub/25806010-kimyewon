import { Router, Request, Response, NextFunction } from 'express';
import multer from 'multer';
import { GoogleGenAI, Type } from '@google/genai';
import { authenticateToken } from '../middleware/auth';

const router = Router();
const MAX_FILE_SIZE = 8 * 1024 * 1024;
const allowedMimeTypes = ['image/jpeg', 'image/png', 'image/webp'];

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_FILE_SIZE, files: 1 },
  fileFilter: (_req, file, callback) => {
    if (!allowedMimeTypes.includes(file.mimetype)) {
      callback(new Error('JPG, PNG, WEBP 형식의 이미지만 업로드할 수 있습니다.'));
      return;
    }
    callback(null, true);
  },
});

const handleImageUpload = upload.single('file');

router.post(
  '/',
  authenticateToken,
  (req: Request, res: Response, next: NextFunction) => {
    handleImageUpload(req, res, (err) => {
      if (err instanceof multer.MulterError) {
        const status = err.code === 'LIMIT_FILE_SIZE' ? 413 : 400;
        res.status(status).json({
          success: false,
          message: err.code === 'LIMIT_FILE_SIZE' ? '이미지 용량은 8MB 이하여야 합니다.' : '이미지 업로드에 실패했습니다.',
        });
        return;
      }
      if (err) {
        res.status(400).json({ success: false, message: err.message });
        return;
      }
      next();
    });
  },
  async (req: Request, res: Response): Promise<void> => {
    try {
      if (!req.file) {
        res.status(400).json({ success: false, message: '약 봉투 또는 처방전 사진을 업로드해 주세요.' });
        return;
      }
      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey) {
        res.status(500).json({ success: false, message: 'GEMINI_API_KEY가 설정되지 않았습니다.' });
        return;
      }

      const ai = new GoogleGenAI({ apiKey });
      const model = process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite';
      const prompt = `당신은 한국 처방전·약봉투·의약품 포장 OCR 추출기입니다.
사진에 적힌 모든 의약품을 빠짐없이 items 배열로 추출하세요.
규칙:
1. name: 약품명 (코드번호나 (1/정) 같은 괄호 표기는 제외하고 깔끔한 약품명만 추출)
2. category: 약품 효능/분류 (알 수 없으면 '처방약' 또는 '상비약')
3. expDate: 인쇄된 유효기간(YYYY-MM-DD 또는 YYYY-MM). 없으면 null
4. dosage: 1일 투여횟수나 용법 (예: '1일 3회', '1일 1회 식후'). 없으면 null
5. qty: 총 수량 정수. 처방전 표에 1회 투약량 × 1일 투여횟수 × 총 투약일수가 있으면 반드시 곱해서 총 수량을 계산하세요. (예: 1 × 3 × 5 = 15)
6. unit: 단위 ('정', '캡슐', '포', '병' 등). 없으면 '정'`;

      const response = await ai.models.generateContent({
        model,
        contents: [
          { inlineData: { mimeType: req.file.mimetype, data: req.file.buffer.toString('base64') } },
          prompt,
        ],
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              items: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    name: { type: Type.STRING },
                    category: { type: Type.STRING, nullable: true },
                    expDate: { type: Type.STRING, nullable: true },
                    dosage: { type: Type.STRING, nullable: true },
                    qty: { type: Type.INTEGER, nullable: true },
                    unit: { type: Type.STRING, nullable: true },
                  },
                  required: ['name', 'expDate', 'dosage', 'qty'],
                },
              },
            },
            required: ['items'],
          },
        },
      });

      const parsed = JSON.parse(response.text || '{"items":[]}');
      const items = Array.isArray(parsed.items) ? parsed.items.filter((i: any) => i && i.name) : [];
      if (items.length === 0) {
        res.status(422).json({ success: false, message: '약품명을 확인하지 못했습니다. 다시 촬영해 주세요.' });
        return;
      }
      res.status(200).json({ success: true, data: { items } });
    } catch (error) {
      console.error('[SCAN ERROR]', error);
      res.status(502).json({ success: false, message: 'AI 약품 분석 중 오류가 발생했습니다.' });
    }
  }
);

export default router;
