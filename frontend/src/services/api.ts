import type { GiftId } from '../config/gifts';
import type { DeviceCategory } from '../utils/device';

export interface AssignedGift {
  giftId: GiftId;
  giftNumber: string;
  giftTitle?: string | null;
  slotIndex: number;
  assignedAt: string | null;
  opened: boolean;
  openedAt: string | null;
  deliveryStatus: string;
}

export interface VisitorProfile {
  visitorId: string;
  sessionId?: string;
  name: string;
  hasEntered: boolean;
  hasClaimedGift: boolean;
}

export interface SessionResponse {
  authenticated: boolean;
  eventId?: string;
  visitor: VisitorProfile | null;
  assignedGift: AssignedGift | null;
}

export interface EnterVisitorResponse {
  flow: 'visitor' | 'verify';
  authenticated?: boolean;
  eventId?: string;
  visitor?: VisitorProfile | null;
  assignedGift?: AssignedGift | null;
}

export interface ClaimGiftResponse {
  gift: AssignedGift;
  assignedGift: AssignedGift;
  visitor: VisitorProfile;
  idempotentReplay: boolean;
}

export interface InvitationResponse {
  inviteId: string;
  sharePath: string;
  expiresAt: string;
  senderName: string;
  recipientName: string | null;
  personalMessage: string | null;
}

export interface PublicInvitationData {
  inviteId: string;
  senderName: string;
  recipientName: string | null;
  personalMessage: string | null;
  expiresAt: string;
}

export interface AdminStatusResponse {
  authenticated: boolean;
  challengeActive: boolean;
  totpRequired: boolean;
}

export interface GiftDistributionItem {
  giftId: GiftId;
  giftNumber: string;
  giftTitle?: string;
  count: number;
}

export interface AdminStats {
  totalEntries: number;
  totalRegisteredVisitors: number;
  estimatedUniqueVisitors: number;
  uniqueVisitors: number;
  totalRepeatVisits: number;
  returningVisitors: number;
  totalVisits: number;
  todayVisitors: number;
  totalGiftsReceived: number;
  claimedVisitors: number;
  unclaimedVisitors: number;
  giftsDelivered: number;
  giftsOpened: number;
  mostFrequentlyAwardedGift: GiftDistributionItem | null;
  leastFrequentlyAwardedGift: GiftDistributionItem | null;
  mobileVisitors: number;
  desktopVisitors: number;
  tabletVisitors: number;
  greetingDownloads: number;
  deliveryReplays: number;
  invitationsCreated: number;
  invitationsOpened: number;
  giftsClaimedViaInvites: number;
  giftDistribution: GiftDistributionItem[];
  retentionDays: number;
  eventId: string;
  generatedAtIst: string;
}

export interface AdminVisitorRow {
  visitorId: string;
  sessionId: string;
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
  reloginCount: number;
  assignedGiftId: GiftId | null;
  assignedGiftNumber: string | null;
  giftTitle: string | null;
  claimStatus: 'claimed' | 'unclaimed';
  giftOpened: boolean;
  replayCount: number;
  greetingDownloadCount: number;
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

export interface GiftRecipientsResponse {
  giftId: GiftId;
  recipients: AdminVisitorRow[];
}

export class ApiError extends Error {
  status: number;
  retryAfter?: number;
  errorCode?: string;
  constructor(message: string, status: number, opts?: { retryAfter?: number; errorCode?: string }) {
    super(message);
    this.status = status;
    this.retryAfter = opts?.retryAfter;
    this.errorCode = opts?.errorCode;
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
  let res: Response;
  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), 24000);
  try {
    res = await fetch(url, {
      credentials: 'same-origin',
      ...init,
      headers,
      signal: init.signal ?? controller.signal,
    });
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw new ApiError('The server took too long to respond. Please try again.', 504, {
        errorCode: 'timeout',
      });
    }
    throw new ApiError('Connection error. Please check your network and try again.', 0, {
      errorCode: 'network_error',
    });
  } finally {
    window.clearTimeout(timeoutId);
  }

  if (!res.ok) {
    let detail = 'Something went wrong. Please try again.';
    const retryAfterRaw = res.headers.get('Retry-After');
    const retryAfterParsed = retryAfterRaw ? parseInt(retryAfterRaw, 10) : NaN;
    const retryAfter = Number.isFinite(retryAfterParsed) && retryAfterParsed > 0 ? retryAfterParsed : undefined;
    const errorCode = res.headers.get('X-Auth-Error') || undefined;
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
    throw new ApiError(detail, res.status, { retryAfter, errorCode });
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
  inviteId?: string | null;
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
      inviteId: payload.inviteId || null,
    }),
  });
}

export function updateDisplayName(name: string): Promise<SessionResponse> {
  return requestJson<SessionResponse>('/api/visitor/display-name', {
    method: 'PATCH',
    body: JSON.stringify({ name: name.trim() }),
  });
}

export function logoutVisitor(): Promise<{ authenticated: boolean }> {
  return requestJson<{ authenticated: boolean }>('/api/visitor/logout', {
    method: 'POST',
  });
}

export function claimGift(requestId: string, inviteId?: string | null): Promise<ClaimGiftResponse> {
  return requestJson<ClaimGiftResponse>('/api/gift/claim', {
    method: 'POST',
    body: JSON.stringify({ requestId, inviteId: inviteId || null }),
  });
}

export function markGiftOpened(requestId?: string): Promise<SessionResponse> {
  return requestJson<SessionResponse>('/api/gift/opened', {
    method: 'POST',
    body: JSON.stringify({ requestId: requestId ?? null }),
  });
}

export function recordDeliveryReplay(): Promise<SessionResponse> {
  return requestJson<SessionResponse>('/api/visitor/replay', {
    method: 'POST',
  });
}

export function recordGreetingDownload(): Promise<{ recorded: boolean }> {
  return requestJson<{ recorded: boolean }>('/api/visitor/greeting-download', {
    method: 'POST',
  });
}

export function createInvitation(payload: {
  senderName: string;
  recipientName?: string;
  personalMessage?: string;
}): Promise<InvitationResponse> {
  return requestJson<InvitationResponse>('/api/invitations', {
    method: 'POST',
    body: JSON.stringify({
      senderName: payload.senderName.trim(),
      recipientName: payload.recipientName?.trim() || null,
      personalMessage: payload.personalMessage?.trim() || null,
    }),
  });
}

export function fetchInvitation(inviteId: string, preview = false): Promise<PublicInvitationData> {
  const qs = preview ? '?preview=true' : '';
  return requestJson<PublicInvitationData>(`/api/invitations/${encodeURIComponent(inviteId)}${qs}`);
}

export function resolveCityFromCoords(
  latitude: number,
  longitude: number
): Promise<{ city: string | null }> {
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
  status?: string;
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
  if (params.status) qs.set('status', params.status);
  if (params.page) qs.set('page', String(params.page));
  if (params.pageSize) qs.set('pageSize', String(params.pageSize));
  if (params.rebuild) qs.set('rebuild', 'true');
  return requestJson<AdminDashboardResponse>(`/api/admin/dashboard?${qs.toString()}`);
}

export function fetchGiftRecipients(giftId: GiftId): Promise<GiftRecipientsResponse> {
  return requestJson<GiftRecipientsResponse>(`/api/admin/gifts/${encodeURIComponent(giftId)}/recipients`);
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
  filters: {
    search?: string;
    date?: string;
    city?: string;
    device?: string;
    gift?: string;
    status?: string;
  }
): string {
  const qs = new URLSearchParams();
  if (filters.search) qs.set('search', filters.search);
  if (filters.date) qs.set('date', filters.date);
  if (filters.city) qs.set('city', filters.city);
  if (filters.device) qs.set('device', filters.device);
  if (filters.gift) qs.set('gift', filters.gift);
  if (filters.status) qs.set('status', filters.status);
  const query = qs.toString();
  return `/api/admin/export/${fmt}${query ? `?${query}` : ''}`;
}
