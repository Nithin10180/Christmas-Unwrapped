import type { GiftId } from '../config/gifts';
import type { DeviceCategory } from '../utils/device';

export interface SpinPayload {
  requestId: string;
  giftId: GiftId;
  slotIndex: number;
  cycle: number;
  cycleCompleted: boolean;
  selectedAt: string;
}

export interface VisitorProgress {
  currentCycle: number;
  cycleOpenedGifts: GiftId[];
  cycleOpenedCount: number;
  totalGiftsOpened: number;
  cycleSize: number;
  pendingSpin: SpinPayload | null;
}

export interface SessionResponse {
  authenticated: boolean;
  visitor: { name: string; hasEntered: boolean } | null;
  progress: VisitorProgress | null;
}

export interface EnterVisitorResponse {
  flow: 'visitor' | 'verify';
  authenticated?: boolean;
  visitor?: { name: string; hasEntered: boolean } | null;
  progress?: VisitorProgress | null;
}

export interface SpinGiftResponse {
  spin: SpinPayload;
  progress: VisitorProgress;
  idempotentReplay: boolean;
}

export interface AdminStatusResponse {
  authenticated: boolean;
  challengeActive: boolean;
  totpRequired: boolean;
}

export interface AdminStats {
  totalVisits: number;
  uniqueVisitors: number;
  todayVisitors: number;
  activeSessions: number;
  mobileVisitors: number;
  desktopVisitors: number;
  tabletVisitors: number;
  totalGiftsOpened: number;
  mostFrequentlySelectedGift: { giftId: GiftId; count: number } | null;
  giftDistribution: Array<{ giftId: GiftId; count: number }>;
  retentionDays: number;
  generatedAtIst: string;
}

export interface AdminVisitorRow {
  visitorId: string;
  name: string;
  age: number | null;
  email: string | null;
  city: string | null;
  deviceCategory: string;
  entryAt: string;
  entryDateIst: string;
  entryTimeIst: string;
  lastActivityAt: string;
  lastActivityDateIst: string;
  lastActivityTimeIst: string;
  visitCount: number;
  currentCycle: number;
  totalGiftsOpened: number;
  selectedGiftIds: GiftId[];
}

export interface AdminDashboardResponse {
  stats: AdminStats;
  visitors: AdminVisitorRow[];
  pagination: {
    page: number;
    pageSize: number;
    total: number;
    totalPages: number;
  };
  availableCities: string[];
}

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

function getCookie(name: string): string {
  const match = document.cookie
    .split(';')
    .map((part) => part.trim())
    .find((part) => part.startsWith(`${name}=`));
  return match ? decodeURIComponent(match.slice(name.length + 1)) : '';
}

async function requestJson<T>(url: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  if (init.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  const res = await fetch(url, {
    credentials: 'same-origin',
    ...init,
    headers,
  });

  if (!res.ok) {
    let detail = 'Something went wrong. Please try again.';
    try {
      const data = (await res.json()) as { detail?: string | Array<{ msg?: string }> };
      if (typeof data.detail === 'string') {
        detail = data.detail;
      } else if (Array.isArray(data.detail) && data.detail[0]?.msg) {
        detail = data.detail[0].msg.replace(/^Value error,\s*/i, '');
      }
    } catch {
      // Ignore parse error
    }
    throw new ApiError(detail, res.status);
  }
  return (await res.json()) as T;
}

export function fetchSession(): Promise<SessionResponse> {
  return requestJson<SessionResponse>('/api/session');
}

export function submitVisitorEntry(payload: {
  name: string;
  age?: string;
  email?: string;
  city?: string;
  deviceCategory: DeviceCategory;
  minorConsentConfirmed?: boolean;
}): Promise<EnterVisitorResponse> {
  return requestJson<EnterVisitorResponse>('/api/visitor/enter', {
    method: 'POST',
    body: JSON.stringify({
      name: payload.name,
      age: payload.age?.trim() ? payload.age.trim() : null,
      email: payload.email?.trim() ? payload.email.trim() : null,
      city: payload.city?.trim() ? payload.city.trim() : null,
      deviceCategory: payload.deviceCategory,
      minorConsentConfirmed: Boolean(payload.minorConsentConfirmed),
    }),
  });
}

export function spinGift(requestId: string): Promise<SpinGiftResponse> {
  return requestJson<SpinGiftResponse>('/api/gift/spin', {
    method: 'POST',
    body: JSON.stringify({ requestId }),
  });
}

export function completeSpin(requestId?: string): Promise<SessionResponse> {
  return requestJson<SessionResponse>('/api/gift/complete', {
    method: 'POST',
    body: JSON.stringify({ requestId: requestId ?? null }),
  });
}

export function resolveCityFromCoords(latitude: number, longitude: number): Promise<{ city: string | null }> {
  return requestJson<{ city: string | null }>('/api/location/resolve-city', {
    method: 'POST',
    body: JSON.stringify({ latitude, longitude }),
  });
}

export function fetchAdminStatus(): Promise<AdminStatusResponse> {
  return requestJson<AdminStatusResponse>('/api/admin/status');
}

export function verifyAdmin(password: string, otp?: string): Promise<{ authenticated: boolean }> {
  return requestJson<{ authenticated: boolean }>('/api/admin/verify', {
    method: 'POST',
    body: JSON.stringify({ password, otp: otp?.trim() || null }),
  });
}

export function fetchAdminDashboard(params: {
  search?: string;
  date?: string;
  city?: string;
  device?: string;
  gift?: string;
  page?: number;
  pageSize?: number;
  rebuild?: boolean;
}): Promise<AdminDashboardResponse> {
  const qs = new URLSearchParams();
  if (params.search) qs.set('search', params.search);
  if (params.date) qs.set('date', params.date);
  if (params.city) qs.set('city', params.city);
  if (params.device) qs.set('device', params.device);
  if (params.gift) qs.set('gift', params.gift);
  if (params.page) qs.set('page', String(params.page));
  if (params.pageSize) qs.set('pageSize', String(params.pageSize));
  if (params.rebuild) qs.set('rebuild', 'true');
  return requestJson<AdminDashboardResponse>(`/api/admin/dashboard?${qs.toString()}`);
}

export function deleteAdminVisitor(visitorId: string): Promise<{ deleted: boolean }> {
  return requestJson<{ deleted: boolean }>(`/api/admin/visitors/${encodeURIComponent(visitorId)}`, {
    method: 'DELETE',
    headers: {
      'X-CSRF-Token': getCookie('cu_csrf'),
    },
  });
}

export function logoutAdmin(): Promise<{ authenticated: boolean }> {
  return requestJson<{ authenticated: boolean }>('/api/admin/logout', {
    method: 'POST',
    headers: {
      'X-CSRF-Token': getCookie('cu_csrf'),
    },
  });
}

export function getExportUrl(
  fmt: 'csv' | 'xlsx',
  filters: { search?: string; date?: string; city?: string; device?: string; gift?: string }
): string {
  const qs = new URLSearchParams();
  if (filters.search) qs.set('search', filters.search);
  if (filters.date) qs.set('date', filters.date);
  if (filters.city) qs.set('city', filters.city);
  if (filters.device) qs.set('device', filters.device);
  if (filters.gift) qs.set('gift', filters.gift);
  const query = qs.toString();
  return `/api/admin/export/${fmt}${query ? `?${query}` : ''}`;
}
