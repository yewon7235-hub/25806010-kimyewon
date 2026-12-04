import type { Medicine, MedForm, PaymentProvider } from '../types';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:4000';
const TOKEN_KEY = 'ml_access_token';

export interface ApiError {
  message: string;
  status: number;
}

export async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = localStorage.getItem(TOKEN_KEY);
  const headers = new Headers(options.headers);
  if (!(options.body instanceof FormData)) headers.set('Content-Type', 'application/json');
  if (token) headers.set('Authorization', `Bearer ${token}`);

  const response = await fetch(`${API_BASE_URL}${path}`, { ...options, headers });
  const contentType = response.headers.get('content-type') || '';
  const rawResult = contentType.includes('application/json') ? await response.json() : await response.text();

  if (!response.ok) {
    if (response.status === 401) {
      localStorage.removeItem(TOKEN_KEY);
    }
    const message = typeof rawResult === 'object' && rawResult !== null ? rawResult.message || '요청 실패' : rawResult || '요청 실패';
    throw { message, status: response.status } satisfies ApiError;
  }
  if (rawResult && typeof rawResult === 'object' && 'data' in rawResult) {
    return rawResult.data as T;
  }
  return rawResult as T;
}

const get = <T>(path: string) => request<T>(path, { method: 'GET' });
const post = <T>(path: string, body: unknown) => request<T>(path, { method: 'POST', body: JSON.stringify(body) });
const patch = <T>(path: string, body?: unknown) =>
  request<T>(path, { method: 'PATCH', body: body === undefined ? undefined : JSON.stringify(body) });
const del = <T>(path: string) => request<T>(path, { method: 'DELETE' });

const VALID_FORMS: MedForm[] = ['tablet', 'syrup', 'powder', 'sealed', 'ointment', 'drops'];

export function toFrontendMedicine(raw: any): Medicine {
  return {
    id: String(raw?.id ?? ''),
    name: String(raw?.name ?? ''),
    qty: Number(raw?.qty ?? 0),
    unit: String(raw?.unit ?? '정'),
    expDate: String(raw?.expDate ?? '').substring(0, 10),
    form: VALID_FORMS.includes(raw?.form) ? raw.form : 'tablet',
    category: String(raw?.category ?? '기타'),
    usage: String(raw?.dosage ?? raw?.usage ?? ''),
    storage: String(raw?.note ?? raw?.storage ?? ''),
    warning: raw?.warning ?? undefined,
  };
}

export function toBackendMedicine(med: Partial<Medicine> & { profileType?: 'me' | 'parent' }) {
  return {
    profileType: med.profileType ?? 'me',
    name: med.name,
    category: med.category ?? '기타',
    qty: med.qty ?? 0,
    unit: med.unit ?? '정',
    expDate: med.expDate || null,
    dosage: med.usage ?? '',
    note: med.storage ?? '',
  };
}

export const authApi = {
  async register(email: string, password: string, nickname: string) {
    const data = await post<{ token: string; user: any }>('/api/auth/register', { email, password, nickname });
    localStorage.setItem(TOKEN_KEY, data.token);
    return data;
  },
  async login(email: string, password: string) {
    const data = await post<{ token: string; user: any }>('/api/auth/login', { email, password });
    localStorage.setItem(TOKEN_KEY, data.token);
    return data;
  },
  async mockLogin() {
    const data = await post<{ token: string; user: any }>('/api/auth/mock', {});
    localStorage.setItem(TOKEN_KEY, data.token);
    return data;
  },
  logout() {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem('ml_logged_in');
  },
  isLoggedIn() {
    return Boolean(localStorage.getItem(TOKEN_KEY));
  },
};

export const medsApi = {
  async list(profileType?: 'me' | 'parent'): Promise<Medicine[]> {
    const q = profileType ? `?profileType=${encodeURIComponent(profileType)}` : '';
    const data = await get<any[]>(`/api/meds${q}`);
    return (Array.isArray(data) ? data : []).map(toFrontendMedicine);
  },
  async create(data: Omit<Medicine, 'id'> & { profileType?: 'me' | 'parent' }): Promise<Medicine> {
    return toFrontendMedicine(await post('/api/meds', toBackendMedicine(data)));
  },
  async update(id: string, data: Partial<Medicine>): Promise<Medicine> {
    return toFrontendMedicine(await patch(`/api/meds/${encodeURIComponent(id)}`, toBackendMedicine(data)));
  },
  dose: (id: string) => patch(`/api/meds/${encodeURIComponent(id)}/dose`),
  delete: (id: string) => del(`/api/meds/${encodeURIComponent(id)}`),
  publicSearch: (name: string) => get<any>(`/api/meds/public-search?name=${encodeURIComponent(name.trim())}`),
};

export const recycleApi = {
  info: () => get<any>('/api/recycle/info'),
  earn: (payload: { spotId: string; latitude: number; longitude: number; accuracy?: number }) =>
    post<any>('/api/recycle/earn', payload),
};

export const shopApi = {
  items: () => get<any[]>('/api/shop/items'),
  purchase: (itemId: string) => post<any>('/api/shop/purchase', { itemId }),
  orders: () => get<any[]>('/api/shop/orders'),
};

export const subscriptionApi = {
  me: () => get<any>('/api/subscriptions/me'),
  preparePayment: (plan: 'monthly' | 'yearly') => post<any>('/api/subscriptions/prepare', { plan }),
  verifyPayment: (paymentId: string) => post<any>('/api/subscriptions/verify', { paymentId }),
  subscribe: (data: { plan: 'monthly' | 'yearly'; paymentProvider: PaymentProvider | 'mock' }) =>
    post<any>('/api/subscriptions/subscribe', {
      plan: data.plan,
      paymentProvider: data.paymentProvider === 'kakaopay' ? 'kakaopay' : data.paymentProvider === 'card' ? 'card' : 'mock',
    }),
  cancel: () => patch<any>('/api/subscriptions/cancel'),
  resume: () => patch<any>('/api/subscriptions/resume'),
};

export const inquiryApi = {
  create: (data: { reason: string; amount?: number; bank?: string; account?: string; holder?: string }) => {
    const detail = [
      data.reason,
      data.amount !== undefined ? `환불 금액: ${data.amount.toLocaleString()}원` : '',
      data.bank ? `은행: ${data.bank}` : '',
      data.account ? `계좌번호: ${data.account}` : '',
      data.holder ? `예금주: ${data.holder}` : '',
    ].filter(Boolean).join('\n');
    return post<any>('/api/inquiries', { type: 'refund', reason: detail });
  },
  list: () => get<any[]>('/api/inquiries'),
};

export interface ScannedMedItem {
  name: string;
  category?: string | null;
  expDate: string | null;
  dosage: string | null;
  qty: number | null;
  unit?: string | null;
}

export const scanApi = {
  analyze: (file: File) => {
    const fd = new FormData();
    fd.append('file', file);
    return request<{ items: ScannedMedItem[] }>('/api/scan', {
      method: 'POST',
      body: fd,
    });
  },
};
