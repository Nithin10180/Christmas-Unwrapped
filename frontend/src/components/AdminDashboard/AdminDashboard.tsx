import { useCallback, useEffect, useState } from 'react';
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Download,
  FileSpreadsheet,
  Gift,
  LogOut,
  Monitor,
  RefreshCw,
  RotateCw,
  Search,
  Send,
  Smartphone,
  Tablet,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { GIFTS_CONFIG, GIFT_TITLE_BY_ID, type GiftId } from '../../config/gifts';
import {
  ApiError,
  deleteAdminVisitor,
  fetchAdminDashboard,
  fetchGiftRecipients,
  getExportUrl,
  logoutAdmin,
  type AdminDashboardResponse,
  type AdminVisitorRow,
} from '../../services/api';

interface AdminDashboardProps {
  onLogout: () => void;
  onUnauthorized: () => void;
}

export function AdminDashboard({ onLogout, onUnauthorized }: AdminDashboardProps) {
  const [data, setData] = useState<AdminDashboardResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [search, setSearch] = useState('');
  const [dateFilter, setDateFilter] = useState('');
  const [cityFilter, setCityFilter] = useState('');
  const [deviceFilter, setDeviceFilter] = useState('');
  const [giftFilter, setGiftFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);

  const [autoRefresh, setAutoRefresh] = useState(false);

  const [expandedCardId, setExpandedCardId] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<AdminVisitorRow | null>(null);
  const [deleting, setDeleting] = useState(false);

  // Selected gift recipient drill-down modal
  const [selectedGiftModal, setSelectedGiftModal] = useState<{
    giftId: GiftId;
    giftNumber: string;
    loading: boolean;
    recipients: AdminVisitorRow[];
  } | null>(null);

  const loadDashboard = useCallback(
    async (opts?: { rebuild?: boolean; silent?: boolean }) => {
      if (!opts?.silent) setLoading(true);
      setError(null);
      try {
        const res = await fetchAdminDashboard({
          search: search.trim() || undefined,
          date: dateFilter || undefined,
          city: cityFilter || undefined,
          device: deviceFilter || undefined,
          gift: giftFilter || undefined,
          status: statusFilter || undefined,
          page,
          pageSize: 20,
          rebuild: opts?.rebuild,
        });
        setData(res);
      } catch (err) {
        if (err instanceof ApiError && err.status === 401) {
          onUnauthorized();
          return;
        }
        setError(err instanceof Error ? err.message : 'Unable to load dashboard.');
      } finally {
        if (!opts?.silent) setLoading(false);
      }
    },
    [cityFilter, dateFilter, deviceFilter, giftFilter, onUnauthorized, page, search, statusFilter]
  );

  useEffect(() => {
    void loadDashboard();
  }, [loadDashboard]);

  useEffect(() => {
    if (!autoRefresh) return;
    const id = window.setInterval(() => {
      void loadDashboard({ silent: true });
    }, 30000);
    return () => window.clearInterval(id);
  }, [autoRefresh, loadDashboard]);

  const handleOpenGiftRecipients = async (giftId: GiftId, giftNumber: string) => {
    setSelectedGiftModal({ giftId, giftNumber, loading: true, recipients: [] });
    try {
      const res = await fetchGiftRecipients(giftId);
      setSelectedGiftModal({
        giftId,
        giftNumber,
        loading: false,
        recipients: res.recipients,
      });
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        onUnauthorized();
        return;
      }
      setSelectedGiftModal(null);
      setError('Could not load recipients for this gift.');
    }
  };

  const handleDelete = async () => {
    if (!confirmDelete || deleting) return;
    setDeleting(true);
    try {
      await deleteAdminVisitor(confirmDelete.visitorId);
      setConfirmDelete(null);
      await loadDashboard({ silent: true });
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        onUnauthorized();
        return;
      }
      setError(err instanceof Error ? err.message : 'Could not delete visitor record.');
    } finally {
      setDeleting(false);
    }
  };

  const handleLogout = async () => {
    try {
      await logoutAdmin();
    } catch {
      // Clear local state regardless
    }
    onLogout();
  };

  const filters = {
    search: search.trim() || undefined,
    date: dateFilter || undefined,
    city: cityFilter || undefined,
    device: deviceFilter || undefined,
    gift: giftFilter || undefined,
    status: statusFilter || undefined,
  };

  const stats = data?.stats;
  const maxDist = Math.max(1, ...(stats?.giftDistribution.map((d) => d.count) ?? [1]));

  return (
    <div
      data-snow-ignore="true"
      className="relative z-50 min-h-[100dvh] w-full bg-[#050A12] px-3.5 pb-16 pt-5 text-[#F4F7FA] sm:px-6 lg:px-10 safe-pt safe-pb"
    >
      <div className="mx-auto max-w-7xl space-y-5">
        {/* Top Bar */}
        <header className="flex flex-col gap-3 rounded-[20px] border border-[#D4AF75]/28 bg-[#0B1628]/95 p-4 shadow-xl sm:flex-row sm:items-center sm:justify-between sm:p-5">
          <div>
            <h1 className="font-display text-[clamp(1.75rem,4.5vw,2.35rem)] font-medium leading-tight tracking-[-0.01em] text-[#E8D3AA]">
              Santa&apos;s Private Dashboard
            </h1>
            <p className="mt-1 text-xs text-[#C9E9FF]/75">
              Private visitor &amp; invitation analytics · IST ·{' '}
              {stats
                ? `Event: ${stats.eventId} · Updated: ${stats.generatedAtIst} · Retention: ${stats.retentionDays}d`
                : 'Loading…'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <label className="inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-full border border-[#D4AF75]/25 bg-[#050A12]/60 px-3 text-xs text-[#E8D3AA]/85">
              <input
                type="checkbox"
                checked={autoRefresh}
                onChange={(e) => setAutoRefresh(e.target.checked)}
                className="accent-[#D4AF75]"
              />
              Auto-refresh
            </label>

            <button
              type="button"
              onClick={() => void loadDashboard()}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-[#D4AF75]/35 bg-[#12372A]/85 px-3.5 text-xs font-semibold text-[#F5EFE5] transition hover:bg-[#194A38]"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </button>

            <button
              type="button"
              onClick={() => void loadDashboard({ rebuild: true })}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-[#C9E9FF]/25 bg-[#10213A] px-3 text-xs font-medium text-[#C9E9FF] transition hover:bg-[#173055]"
            >
              Rebuild Index
            </button>

            <button
              type="button"
              onClick={() => void handleLogout()}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-[#9E3548]/60 bg-[#781C2D]/85 px-3.5 text-xs font-semibold text-[#F5EFE5] transition hover:bg-[#912438]"
            >
              <LogOut className="h-3.5 w-3.5" />
              Logout
            </button>
          </div>
        </header>

        {error && (
          <div role="alert" className="rounded-xl border border-[#9E3548]/60 bg-[#591522]/55 px-4 py-3 text-sm text-[#FFE5E7]">
            {error}
          </div>
        )}

        {/* Primary KPI Grid */}
        {stats && (
          <section className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-5">
            <StatCard label="Total Website Entries" value={stats.totalEntries ?? stats.totalRegisteredVisitors} icon={<Users className="h-4 w-4 text-[#D4AF75]" />} />
            <StatCard label="Est. Unique Visitors" value={stats.estimatedUniqueVisitors ?? stats.uniqueVisitors} icon={<Users className="h-4 w-4 text-[#C9E9FF]" />} />
            <StatCard label="Total Repeat Visits" value={stats.totalRepeatVisits ?? stats.returningVisitors} icon={<RotateCw className="h-4 w-4 text-[#E8D3AA]" />} />
            <StatCard label="Today's Visitors" value={stats.todayVisitors} icon={<Users className="h-4 w-4 text-[#5CE0A0]" />} />
            <StatCard label="Total Gifts Received" value={stats.totalGiftsReceived ?? stats.claimedVisitors} icon={<Gift className="h-4 w-4 text-[#D4AF75]" />} />
            <StatCard label="Total Gifts Opened" value={stats.giftsOpened} icon={<Gift className="h-4 w-4 text-[#E8D3AA]" />} />
            <StatCard label="Unclaimed Sessions" value={stats.unclaimedVisitors} icon={<Users className="h-4 w-4 text-[#F4F7FA]/60" />} />
            <StatCard label="Greeting Downloads" value={stats.greetingDownloads} icon={<Download className="h-4 w-4 text-[#C9E9FF]" />} />
            <StatCard label="Delivery Replays" value={stats.deliveryReplays} icon={<RotateCw className="h-4 w-4 text-[#D4AF75]" />} />
            <StatCard label="Mobile" value={stats.mobileVisitors} icon={<Smartphone className="h-4 w-4 text-[#C9E9FF]" />} />
            <StatCard label="Desktop" value={stats.desktopVisitors} icon={<Monitor className="h-4 w-4 text-[#C9E9FF]" />} />
            <StatCard label="Tablet" value={stats.tabletVisitors} icon={<Tablet className="h-4 w-4 text-[#C9E9FF]" />} />
            <StatCard label="Invitations Created" value={stats.invitationsCreated} icon={<Send className="h-4 w-4 text-[#D4AF75]" />} />
            <StatCard label="Invites Opened" value={stats.invitationsOpened} icon={<Send className="h-4 w-4 text-[#5CE0A0]" />} />
            <StatCard label="Claimed via Invites" value={stats.giftsClaimedViaInvites} icon={<Gift className="h-4 w-4 text-[#5CE0A0]" />} />
          </section>
        )}

        {/* Most / Least Frequent & Invite Conversion Highlights */}
        {stats && (
          <section className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="rounded-2xl border border-[#D4AF75]/25 bg-[#0B1628]/90 p-3.5">
              <p className="text-[10.5px] font-medium uppercase tracking-wider text-[#C9E9FF]/65">
                Most Awarded Gift
              </p>
              <p className="mt-1 text-lg font-semibold text-[#E8D3AA]">
                {stats.mostFrequentlyAwardedGift
                  ? `Gift ${stats.mostFrequentlyAwardedGift.giftNumber} (${stats.mostFrequentlyAwardedGift.count})`
                  : 'No claims yet'}
              </p>
            </div>
            <div className="rounded-2xl border border-[#D4AF75]/25 bg-[#0B1628]/90 p-3.5">
              <p className="text-[10.5px] font-medium uppercase tracking-wider text-[#C9E9FF]/65">
                Least Awarded Gift
              </p>
              <p className="mt-1 text-lg font-semibold text-[#C9E9FF]">
                {stats.leastFrequentlyAwardedGift
                  ? `Gift ${stats.leastFrequentlyAwardedGift.giftNumber} (${stats.leastFrequentlyAwardedGift.count})`
                  : 'No claims yet'}
              </p>
            </div>
            <div className="rounded-2xl border border-[#D4AF75]/25 bg-[#0B1628]/90 p-3.5">
              <p className="text-[10.5px] font-medium uppercase tracking-wider text-[#C9E9FF]/65">
                Gifts Claimed via Invites
              </p>
              <p className="mt-1 text-lg font-semibold text-[#5CE0A0]">
                {stats.giftsClaimedViaInvites}
              </p>
            </div>
          </section>
        )}

        {/* Clickable Gift Distribution (01..10) */}
        {stats && (
          <section className="rounded-2xl border border-[#D4AF75]/24 bg-[#0B1628]/90 p-4 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-lg font-medium text-[#E8D3AA]">
                Gift Distribution (Gift 01 – 10)
              </h2>
              <p className="text-[11px] text-[#C9E9FF]/60">Tap any gift to view recipients</p>
            </div>
            <div className="mt-3.5 grid grid-cols-2 gap-3 sm:grid-cols-5">
              {stats.giftDistribution.map((item) => {
                const pct = Math.round((item.count / maxDist) * 100);
                return (
                  <button
                    key={item.giftId}
                    type="button"
                    onClick={() => void handleOpenGiftRecipients(item.giftId, item.giftNumber)}
                    className="space-y-1.5 rounded-xl border border-[#D4AF75]/18 bg-[#050A12]/55 p-2.5 text-left transition hover:border-[#D4AF75]/60 hover:bg-[#10213A]/75"
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-[#F5EFE5]">Gift {item.giftNumber}</span>
                      <span className="font-semibold text-[#D4AF75]">
                        {item.count} {item.count === 1 ? 'recipient' : 'recipients'}
                      </span>
                    </div>
                    <p className="truncate text-[10px] text-[#C9E9FF]/65">
                      {GIFT_TITLE_BY_ID[item.giftId]}
                    </p>
                    <div className="h-2 overflow-hidden rounded-full bg-[#0B1628]">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-[#12372A] via-[#D4AF75] to-[#781C2D] transition-all duration-500"
                        style={{ width: `${item.count > 0 ? Math.max(8, pct) : 0}%` }}
                      />
                    </div>
                  </button>
                );
              })}
            </div>
          </section>
        )}

        {/* Filters, Exports & 13-column Visitor Management Table */}
        <section className="rounded-2xl border border-[#D4AF75]/24 bg-[#0B1628]/90 p-4 sm:p-5">
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-6">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#C9E9FF]/50" />
              <input
                type="text"
                placeholder="Search by name…"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                className="min-h-[42px] w-full rounded-xl border border-[#D4AF75]/25 bg-[#050A12] pl-9 pr-3 text-xs text-[#F5EFE5] placeholder-[#C9E9FF]/45 focus:border-[#D4AF75] focus:outline-none"
              />
            </div>

            <input
              type="date"
              aria-label="Filter by date"
              value={dateFilter}
              onChange={(e) => {
                setDateFilter(e.target.value);
                setPage(1);
              }}
              className="min-h-[42px] w-full rounded-xl border border-[#D4AF75]/25 bg-[#050A12] px-3 text-xs text-[#F5EFE5] [color-scheme:dark] focus:border-[#D4AF75] focus:outline-none"
            />

            <select
              aria-label="Filter by city"
              value={cityFilter}
              onChange={(e) => {
                setCityFilter(e.target.value);
                setPage(1);
              }}
              className="min-h-[42px] w-full rounded-xl border border-[#D4AF75]/25 bg-[#050A12] px-3 text-xs text-[#F5EFE5] focus:border-[#D4AF75] focus:outline-none"
            >
              <option value="">All cities</option>
              {(data?.availableCities ?? []).map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>

            <select
              aria-label="Filter by device"
              value={deviceFilter}
              onChange={(e) => {
                setDeviceFilter(e.target.value);
                setPage(1);
              }}
              className="min-h-[42px] w-full rounded-xl border border-[#D4AF75]/25 bg-[#050A12] px-3 text-xs text-[#F5EFE5] focus:border-[#D4AF75] focus:outline-none"
            >
              <option value="">All devices</option>
              <option value="mobile">Mobile</option>
              <option value="desktop">Desktop</option>
              <option value="tablet">Tablet</option>
            </select>

            <select
              aria-label="Filter by gift"
              value={giftFilter}
              onChange={(e) => {
                setGiftFilter(e.target.value);
                setPage(1);
              }}
              className="min-h-[42px] w-full rounded-xl border border-[#D4AF75]/25 bg-[#050A12] px-3 text-xs text-[#F5EFE5] focus:border-[#D4AF75] focus:outline-none"
            >
              <option value="">All gifts</option>
              {GIFTS_CONFIG.map((g) => (
                <option key={g.id} value={g.id}>{g.number} — {g.title}</option>
              ))}
            </select>

            <select
              aria-label="Filter by gift status"
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
              className="min-h-[42px] w-full rounded-xl border border-[#D4AF75]/25 bg-[#050A12] px-3 text-xs text-[#F5EFE5] focus:border-[#D4AF75] focus:outline-none"
            >
              <option value="">All statuses</option>
              <option value="claimed">Claimed</option>
              <option value="unclaimed">Unclaimed</option>
              <option value="opened">Opened</option>
            </select>
          </div>

          <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2.5">
            <p className="text-xs text-[#C9E9FF]/70">
              Showing {data?.visitors.length ?? 0} of {data?.pagination.total ?? 0} records
            </p>
            <div className="flex flex-wrap gap-2">
              <a
                href={getExportUrl('csv', filters)}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-[#D4AF75]/35 bg-[#10213A] px-3.5 text-xs font-semibold text-[#E8D3AA] transition hover:bg-[#19335A]"
              >
                <Download className="h-3.5 w-3.5" />
                Export CSV
              </a>
              <a
                href={getExportUrl('xlsx', filters)}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-[#1D754E]/70 bg-[#12372A] px-3.5 text-xs font-semibold text-[#F5EFE5] transition hover:bg-[#194A38]"
              >
                <FileSpreadsheet className="h-3.5 w-3.5 text-[#D4AF75]" />
                Export Excel
              </a>
            </div>
          </div>

          {/* Desktop 13-Column Table */}
          <div className="festive-scroll mt-4 hidden overflow-x-auto md:block">
            <table className="w-full min-w-[1160px] border-collapse text-left text-[11.5px]">
              <thead>
                <tr className="border-b border-[#D4AF75]/25 text-[10px] uppercase tracking-wider text-[#D4AF75]">
                  <th className="py-2.5 pr-2.5">Session ID</th>
                  <th className="py-2.5 pr-2.5">Name</th>
                  <th className="py-2.5 pr-2.5">Age</th>
                  <th className="py-2.5 pr-2.5">Email</th>
                  <th className="py-2.5 pr-2.5">City</th>
                  <th className="py-2.5 pr-2.5">Device</th>
                  <th className="py-2.5 pr-2.5">Entry Date</th>
                  <th className="py-2.5 pr-2.5">Entry Time (IST)</th>
                  <th className="py-2.5 pr-2.5">Gift No. &amp; Title</th>
                  <th className="py-2.5 pr-2.5">Claim Status</th>
                  <th className="py-2.5 pr-2.5">Open Status</th>
                  <th className="py-2.5 pr-2.5">Last Visit (IST)</th>
                  <th className="py-2.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10">
                {loading && !data ? (
                  <tr>
                    <td colSpan={13} className="py-8 text-center text-[#C9E9FF]/60">
                      Loading visitor records…
                    </td>
                  </tr>
                ) : (data?.visitors.length ?? 0) === 0 ? (
                  <tr>
                    <td colSpan={13} className="py-8 text-center text-[#C9E9FF]/60">
                      No visitor records match the current filters.
                    </td>
                  </tr>
                ) : (
                  data!.visitors.map((row) => (
                    <tr key={row.visitorId} className="hover:bg-white/[0.03]">
                      <td className="py-2.5 pr-2.5 font-mono text-[10px] text-[#C9E9FF]/60" title={row.sessionId || row.visitorId}>
                        {(row.sessionId || row.visitorId).slice(0, 10)}…
                      </td>
                      <td className="py-2.5 pr-2.5 font-semibold text-[#F5EFE5]">{row.name}</td>
                      <td className="py-2.5 pr-2.5 text-[#C9E9FF]/80">{row.age ?? '—'}</td>
                      <td className="py-2.5 pr-2.5 text-[#C9E9FF]/80">{row.email ?? '—'}</td>
                      <td className="py-2.5 pr-2.5 text-[#C9E9FF]/80">{row.city ?? '—'}</td>
                      <td className="py-2.5 pr-2.5 capitalize text-[#C9E9FF]/80">{row.deviceCategory}</td>
                      <td className="py-2.5 pr-2.5 text-[#C9E9FF]/80">{row.entryDateIst}</td>
                      <td className="py-2.5 pr-2.5 text-[#C9E9FF]/80">{row.entryTimeIst}</td>
                      <td className="py-2.5 pr-2.5">
                        {row.assignedGiftNumber && row.assignedGiftId ? (
                          <div className="space-y-0.5">
                            <span className="inline-block rounded-md border border-[#D4AF75]/35 bg-[#12372A]/75 px-1.5 py-0.5 text-[10px] font-semibold text-[#E8D3AA]">
                              No. {row.assignedGiftNumber}
                            </span>
                            <p className="max-w-[165px] truncate text-[10px] text-[#C9E9FF]/75">
                              {row.giftTitle || GIFT_TITLE_BY_ID[row.assignedGiftId]}
                            </p>
                          </div>
                        ) : (
                          '—'
                        )}
                      </td>
                      <td className="py-2.5 pr-2.5 capitalize text-[#C9E9FF]/85">{row.claimStatus}</td>
                      <td className="py-2.5 pr-2.5 text-[#C9E9FF]/85">
                        {row.giftOpened ? 'Opened' : row.claimStatus === 'claimed' ? 'Delivered' : 'Pending'}
                      </td>
                      <td className="py-2.5 pr-2.5 text-[#C9E9FF]/70">
                        {row.lastActivityDateIst} {row.lastActivityTimeIst}
                      </td>
                      <td className="py-2.5 text-right">
                        <button
                          type="button"
                          onClick={() => setConfirmDelete(row)}
                          aria-label={`Delete ${row.name}`}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#9E3548]/45 bg-[#781C2D]/20 text-[#FFAEB6] transition hover:bg-[#781C2D] hover:text-white"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Mobile Expandable Visitor Cards */}
          <div className="mt-4 space-y-2.5 md:hidden">
            {loading && !data ? (
              <p className="py-6 text-center text-sm text-[#C9E9FF]/60">Loading visitor records…</p>
            ) : (data?.visitors.length ?? 0) === 0 ? (
              <p className="py-6 text-center text-sm text-[#C9E9FF]/60">
                No visitor records match the current filters.
              </p>
            ) : (
              data!.visitors.map((row) => {
                const isOpen = expandedCardId === row.visitorId;
                return (
                  <div
                    key={row.visitorId}
                    className="rounded-xl border border-[#D4AF75]/20 bg-[#050A12]/80 p-3.5"
                  >
                    <button
                      type="button"
                      onClick={() => setExpandedCardId(isOpen ? null : row.visitorId)}
                      className="flex w-full items-center justify-between gap-3 text-left"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-[#F5EFE5]">{row.name}</p>
                        <p className="mt-0.5 text-[11px] text-[#C9E9FF]/70">
                          {row.entryDateIst} · {row.entryTimeIst}
                        </p>
                      </div>
                      <div className="flex shrink-0 items-center gap-2">
                        <span className="rounded-full bg-[#12372A]/85 px-2.5 py-0.5 text-[11px] font-semibold text-[#E8D3AA]">
                          {row.assignedGiftNumber ? `No. ${row.assignedGiftNumber}` : 'Unclaimed'}
                        </span>
                        {isOpen ? (
                          <ChevronUp className="h-4 w-4 text-[#D4AF75]" />
                        ) : (
                          <ChevronDown className="h-4 w-4 text-[#C9E9FF]/65" />
                        )}
                      </div>
                    </button>

                    {isOpen && (
                      <div className="mt-3 space-y-2 border-t border-white/10 pt-3 text-xs text-[#C9E9FF]/85">
                        <p className="font-mono text-[10px] text-[#C9E9FF]/55">ID: {row.visitorId}</p>
                        <div className="grid grid-cols-2 gap-2">
                          <p><span className="text-[#D4AF75]/80">Age:</span> {row.age ?? '—'}</p>
                          <p><span className="text-[#D4AF75]/80">Device:</span> {row.deviceCategory}</p>
                          <p className="col-span-2"><span className="text-[#D4AF75]/80">Email:</span> {row.email ?? '—'}</p>
                          <p><span className="text-[#D4AF75]/80">City:</span> {row.city ?? '—'}</p>
                          <p><span className="text-[#D4AF75]/80">Re-logins:</span> {row.reloginCount}</p>
                          {row.assignedGiftId && (
                            <p className="col-span-2">
                              <span className="text-[#D4AF75]/80">Gift:</span> {row.assignedGiftNumber} — {GIFT_TITLE_BY_ID[row.assignedGiftId]}
                            </p>
                          )}
                          <p><span className="text-[#D4AF75]/80">Claim:</span> {row.claimStatus}</p>
                          <p><span className="text-[#D4AF75]/80">Status:</span> {row.giftOpened ? 'Opened' : 'Pending'}</p>
                          <p className="col-span-2">
                            <span className="text-[#D4AF75]/80">Last Visit:</span> {row.lastActivityDateIst} {row.lastActivityTimeIst}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => setConfirmDelete(row)}
                          className="mt-1 inline-flex min-h-[42px] w-full items-center justify-center gap-2 rounded-xl border border-[#9E3548]/55 bg-[#781C2D]/25 text-xs font-semibold text-[#FFB2B8]"
                        >
                          <Trash2 className="h-4 w-4" />
                          Delete Record
                        </button>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>

          {/* Pagination */}
          {data && data.pagination.totalPages > 1 && (
            <div className="mt-4 flex items-center justify-center gap-3">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="inline-flex min-h-[40px] items-center gap-1 rounded-full border border-[#D4AF75]/30 px-3.5 text-xs font-medium text-[#F5EFE5] disabled:opacity-40"
              >
                <ChevronLeft className="h-4 w-4" />
                Prev
              </button>
              <span className="text-xs text-[#C9E9FF]/80">
                Page {data.pagination.page} of {data.pagination.totalPages}
              </span>
              <button
                type="button"
                disabled={page >= data.pagination.totalPages}
                onClick={() => setPage((p) => Math.min(data.pagination.totalPages, p + 1))}
                className="inline-flex min-h-[40px] items-center gap-1 rounded-full border border-[#D4AF75]/30 px-3.5 text-xs font-medium text-[#F5EFE5] disabled:opacity-40"
              >
                Next
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          )}
        </section>
      </div>

      {/* Gift Recipients Drill-Down Modal */}
      {selectedGiftModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 px-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-[#D4AF75]/45 bg-[#0B1628] p-5 text-[#F5EFE5] shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-2xl text-[#E8D3AA]">
                Gift No. {selectedGiftModal.giftNumber} Recipients
              </h3>
              <button
                type="button"
                onClick={() => setSelectedGiftModal(null)}
                className="rounded-full p-1 text-[#C9E9FF]/75 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="festive-scroll mt-3 max-h-[60vh] space-y-2 overflow-y-auto">
              {selectedGiftModal.loading ? (
                <p className="py-6 text-center text-xs text-[#C9E9FF]/65">Loading recipients…</p>
              ) : selectedGiftModal.recipients.length === 0 ? (
                <p className="py-6 text-center text-xs text-[#C9E9FF]/65">
                  No visitors have received Gift {selectedGiftModal.giftNumber} yet.
                </p>
              ) : (
                selectedGiftModal.recipients.map((r) => (
                  <div
                    key={r.visitorId}
                    className="rounded-xl border border-[#D4AF75]/20 bg-[#050A12]/70 px-3.5 py-2.5 text-xs"
                  >
                    <p className="font-semibold text-[#F5EFE5]">{r.name}</p>
                    <p className="mt-0.5 text-[11px] text-[#C9E9FF]/70">
                      {r.city ?? 'City not shared'} · {r.deviceCategory} · {r.entryDateIst}
                    </p>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {confirmDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 px-4 backdrop-blur-sm">
          <div className="w-full max-w-sm rounded-2xl border border-[#9E3548]/55 bg-[#0B1628] p-5 text-[#F5EFE5] shadow-2xl">
            <h3 className="font-display text-xl text-[#F5EFE5]">Delete Visitor Record?</h3>
            <p className="mt-2 text-xs leading-relaxed text-[#C9E9FF]/80">
              This will permanently delete the private record for{' '}
              <span className="font-semibold text-[#E8D3AA]">{confirmDelete.name}</span>.
            </p>
            <div className="mt-4 flex gap-2.5">
              <button
                type="button"
                disabled={deleting}
                onClick={() => setConfirmDelete(null)}
                className="min-h-[42px] flex-1 rounded-full border border-white/25 text-xs font-semibold text-[#F5EFE5]"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={() => void handleDelete()}
                className="min-h-[42px] flex-1 rounded-full bg-[#781C2D] text-xs font-bold text-white hover:bg-[#912438] disabled:opacity-60"
              >
                {deleting ? 'Deleting…' : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function StatCard({
  label,
  value,
  icon,
}: {
  label: string;
  value: number;
  icon: React.ReactNode;
}) {
  return (
    <div className="rounded-2xl border border-[#D4AF75]/20 bg-[#0B1628]/90 p-3">
      <div className="flex items-center justify-between gap-2">
        <p className="text-[10px] font-medium uppercase tracking-wider text-[#C9E9FF]/65">
          {label}
        </p>
        {icon}
      </div>
      <p className="mt-1 text-xl font-semibold text-[#F5EFE5]">{value}</p>
    </div>
  );
}
