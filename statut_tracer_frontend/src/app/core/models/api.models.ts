export type PlanType = 'FREE' | 'PRO';

export type TicketStatus = 'RECEIVED' | 'IN_PROGRESS' | 'READY' | 'ARCHIVED';

export interface AuthUser {
  id: string;
  email: string;
  role: string;
  tenantId: string;
}

export interface AuthTenant {
  id: string;
  name: string;
  plan: PlanType;
  logoUrl?: string | null;
  whatsappNumber?: string | null;
}

export interface AuthResponse {
  accessToken: string;
  user: AuthUser;
  tenant: AuthTenant;
}

export interface MeResponse {
  user: AuthUser;
  tenant: AuthTenant;
}

export interface RegisterPayload {
  shopName: string;
  email: string;
  password: string;
}

export interface LoginPayload {
  email: string;
  password: string;
}

export interface TenantQuota {
  activeTicketsCount: number;
  maxActiveTickets: number | null;
  canCreateTicket: boolean;
}

export interface TenantProfile {
  id: string;
  name: string;
  logoUrl: string | null;
  whatsappNumber: string | null;
  plan: PlanType;
  quota?: TenantQuota;
}

export interface TicketHistoryItem {
  id?: string;
  status: TicketStatus;
  changedAt: string;
}

export interface TicketNoteItem {
  id?: string;
  content: string;
  createdAt: string;
}

export interface Ticket {
  id: string;
  tenantId: string;
  trackingCode: string;
  clientName: string;
  clientPhone: string;
  deviceType: string;
  issueDescription: string;
  estimatedPrice: string | number;
  status: TicketStatus;
  createdAt: string;
  updatedAt: string;
  history?: TicketHistoryItem[];
  notes?: TicketNoteItem[];
}

export interface TicketListMeta {
  total: number;
  activeCount: number;
  plan: PlanType;
  maxActiveTickets: number | null;
}

export interface TicketListResponse {
  items: Ticket[];
  meta: TicketListMeta;
}

export interface CreateTicketPayload {
  clientName: string;
  clientPhone: string;
  deviceType: string;
  issueDescription: string;
  estimatedPrice: number;
}

export interface PublicTicketShop {
  name: string;
  logoUrl: string | null;
  whatsappNumber: string | null;
}

export interface PublicTicket {
  trackingCode: string;
  status: TicketStatus;
  deviceType: string;
  issueDescription: string;
  estimatedPrice: string | number;
  createdAt: string;
  updatedAt: string;
  shop: PublicTicketShop;
  history: TicketHistoryItem[];
  notes: TicketNoteItem[];
}

export const STATUS_LABELS: Record<TicketStatus, string> = {
  RECEIVED: 'Reçu',
  IN_PROGRESS: 'En cours',
  READY: 'Prêt',
  ARCHIVED: 'Livré',
};

export const NEXT_STATUS: Partial<Record<TicketStatus, { status: TicketStatus; label: string; longLabel: string }>> = {
  RECEIVED: { status: 'IN_PROGRESS', label: 'Démarrer', longLabel: 'Démarrer la réparation' },
  IN_PROGRESS: { status: 'READY', label: 'Marquer Prêt', longLabel: 'Marquer comme Prêt' },
  READY: { status: 'ARCHIVED', label: 'Marquer Livré', longLabel: 'Marquer comme Livré' },
};

export function formatWhatsAppUrl(phone: string | null | undefined, message?: string): string | null {
  if (!phone) return null;
  const digits = phone.replace(/[^\d]/g, '');
  if (!digits) return null;
  const base = `https://wa.me/${digits}`;
  return message ? `${base}?text=${encodeURIComponent(message)}` : base;
}

export function resolveAssetUrl(path: string | null | undefined, apiUrl: string): string | null {
  if (!path) return null;
  if (path.startsWith('http://') || path.startsWith('https://') || path.startsWith('data:')) {
    return path;
  }
  const cleanApi = apiUrl.replace(/\/$/, '');
  const cleanPath = path.startsWith('/') ? path : `/${path}`;
  return `${cleanApi}${cleanPath}`;
}
