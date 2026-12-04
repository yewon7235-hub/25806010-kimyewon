import { Medicine } from '../types';

const offsetDate = (days: number) => new Date(Date.now() + days * 86400000).toISOString().substring(0, 10);

export const DEFAULT_MEDS: Medicine[] = [
  {
    id: 'med-1',
    name: '타이레놀정 500mg',
    qty: 8,
    unit: '정',
    expDate: offsetDate(210),
    form: 'tablet',
    category: '두통, 발열, 치통',
    usage: '1회 1~2정, 1일 3~4회',
    storage: '실온 보관 (음주 시 복용 금지)',
  },
  {
    id: 'med-2',
    name: '판피린티정',
    qty: 4,
    unit: '정',
    expDate: offsetDate(14),
    form: 'tablet',
    category: '콧물, 기침, 몸살',
    usage: '1회 1정, 식후 30분',
    storage: '실온 보관 (졸음 주의)',
  },
  {
    id: 'med-3',
    name: '베아제정',
    qty: 6,
    unit: '정',
    expDate: offsetDate(-15),
    form: 'tablet',
    category: '소화불량, 과식',
    usage: '1회 1정, 식후 복용',
    storage: '유효기간 경과 — 폐의약품 수거함 배출 권장',
  },
];

export const DEFAULT_PARENT_MEDS: Medicine[] = [
  {
    id: 'pmed-1',
    name: '아스피린프로텍트 100mg',
    qty: 18,
    unit: '정',
    expDate: offsetDate(160),
    form: 'tablet',
    category: '혈압, 혈행개선',
    usage: '1일 1회 1정 아침 식후',
    storage: '습기를 피해 실온 보관',
  },
  {
    id: 'pmed-2',
    name: '오래된 인공눈물',
    qty: 3,
    unit: '개',
    expDate: offsetDate(-7),
    form: 'drops',
    category: '안구건조',
    usage: '1회 1~2방울',
    storage: '유효기간 만료 — 폐기 필요',
  },
];
