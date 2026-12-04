export type MedForm = 'tablet' | 'syrup' | 'powder' | 'sealed' | 'ointment' | 'drops';

export interface Medicine {
  id: string;
  name: string;
  brandName?: string;
  qty: number;
  unit: string;
  expDate: string;
  form: MedForm;
  category: string;
  usage: string;
  storage: string;
  warning?: string;
  prescribedFor?: string;
  openedDate?: string;
  imageUrl?: string;
  isCustom?: boolean;
}

export interface ShopItem {
  id: string;
  name: string;
  subtitle: string;
  points: number;
  originalPrice: number;
  category: string;
  imageUrl: string;
  description: string;
  badge?: string;
  stock: number;
}

export interface DeliveryOrder {
  id: string;
  orderNo: string;
  itemName: string;
  pointsPaid: number;
  orderDate: string;
  status: '결제완료' | '배송 준비 중' | '배송 중' | '배송 완료';
  trackingNumber?: string;
  courier?: string;
  addressSummary?: string;
}

export type PaymentProvider = 'kakaopay' | 'tosspay' | 'naverpay' | 'card';

export interface SubscriptionInfo {
  isActive: boolean;
  plan: 'monthly' | 'yearly';
  amount: number;
  startDate: string;
  nextBillingDate: string;
  cancelScheduled: boolean;
  paymentProvider: PaymentProvider;
  paymentMethodLabel: string;
  billingKey?: string;
  orderNumber?: string;
}

export interface RefundInquiry {
  id: string;
  inquiryNo: string;
  date: string;
  reason: string;
  amount: number;
  bank: string;
  account: string;
  holder: string;
  status: '접수완료' | '검토중' | '환불완료';
}

export type TabType =
  | 'home'
  | 'search'
  | 'curation'
  | 'cabinet'
  | 'recycle'
  | 'shop'
  | 'premium'
  | 'delivery'
  | 'my';
