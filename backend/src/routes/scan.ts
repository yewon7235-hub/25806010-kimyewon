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
        res.status(status).json({ success: false, message: err.code === 'LIMIT_FILE_SIZE' ? '이미지 용량은 8MB 이하여야 합니다.' : '이미지 업로드에 실패했습니다.' });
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
        res.status(400).json({ success: false, message: '약 봉투 또는 약 상자 사진을 업로드해 주세요.' });
        return;
      }
      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey) {
        res.status(500).json({ success: false, message: 'GEMINI_API_KEY가 설정되지 않았습니다.' });
        return;
      }

      const ai = new GoogleGenAI({ apiKey });
      const model = process.env.GEMINI_MODEL || 'gemini-2.5-flash';
      const prompt = '한국 의약품 봉투/포장 사진에서 실제로 읽을 수 있는 약품명(name), 유효기간(expDate: YYYY-MM-DD 또는 YYYY-MM), 복용법(dosage), 총 수량(qty: 정수)만 JSON으로 추출하고, 확인 불가 시 null로 반환하세요.';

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
              name: { type: Type.STRING, nullable: true },
              expDate: { type: Type.STRING, nullable: true },
              dosage: { type: Type.STRING, nullable: true },
              qty: { type: Type.INTEGER, nullable: true },
            },
            required: ['name', 'expDate', 'dosage', 'qty'],
          },
        },
      });

      const parsed = JSON.parse(response.text || '{}');
      if (!parsed.name) {
        res.status(422).json({ success: false, message: '약품명을 확인하지 못했습니다. 다시 촬영해 주세요.', data: parsed });
        return;
      }
      res.status(200).json({ success: true, data: parsed });
    } catch (error) {
      console.error('[SCAN ERROR]', error);
      res.status(502).json({ success: false, message: 'AI 약품 분석 중 오류가 발생했습니다.' });
    }
  }
);

export default router;
