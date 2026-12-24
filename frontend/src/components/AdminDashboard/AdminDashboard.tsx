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
  Search,
  Smartphone,
  Tablet,
  Trash2,
  Users,
} from 'lucide-react';
import { GIFTS_CONFIG } from '../../config/gifts';
import {
  ApiError,
  deleteAdminVisitor,
  fetchAdminDashboard,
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
  const [page, setPage] = useState(1);

  // OFF by default to conserve Vercel Blob free-tier read quotas
  const [autoRefresh, setAutoRefresh] = useState(false);

  const [expandedCardId, setExpandedCardId] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<AdminVisitorRow | null>(null);
  const [deleting, setDeleting] = useState(false);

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
    [cityFilter, dateFilter, deviceFilter, giftFilter, onUnauthorized, page, search]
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
              Santa&apos;s Secret Dashboard
            </h1>
            <p className="mt-1 text-xs text-[#C9E9FF]/75">
              Private visitor overview · Indian Standard Time (IST) ·{' '}
              {stats ? `Last updated: ${stats.generatedAtIst} · Retention: ${stats.retentionDays} days` : 'Loading…'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <label className="inline-flex min-h-[42px] cursor-pointer items-center gap-2 rounded-full border border-[#F4D58D]/25 bg-[#07152E]/70 px-3 text-xs text-[#C9E9FF]/85">
              <input
                type="checkbox"
                checked={autoRefresh}
                onChange={(e) => setAutoRefresh(e.target.checked)}
                className="accent-[#F4D58D]"
              />
              Auto-refresh (30s)
            </label>

            <button
              type="button"
              onClick={() => void loadDashboard()}
              className="inline-flex min-h-[42px] items-center gap-1.5 rounded-full border border-[#F4D58D]/35 bg-[#124B38]/80 px-3.5 text-xs font-semibold text-[#FFF8EB] transition hover:bg-[#1D754E]"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </button>

            <button
              type="button"
              onClick={() => void loadDashboard({ rebuild: true })}
              className="inline-flex min-h-[42px] items-center gap-1.5 rounded-full border border-[#C9E9FF]/25 bg-[#102D52] px-3 text-xs font-medium text-[#C9E9FF] transition hover:bg-[#173F72]"
              title="Rebuild summary index from individual private visitor records"
            >
              Rebuild Index
            </button>

            <button
              type="button"
              onClick={() => void handleLogout()}
              className="inline-flex min-h-[42px] items-center gap-1.5 rounded-full border border-[#C62838]/60 bg-[#941D2E]/85 px-3.5 text-xs font-semibold text-[#FFF8EB] transition hover:bg-[#C62838]"
            >
              <LogOut className="h-3.5 w-3.5" />
              Logout
            </button>
          </div>
        </header>

        {error && (
          <div role="alert" className="rounded-xl border border-[#C62838]/60 bg-[#941D2E]/45 px-4 py-3 text-sm text-[#FFE5E7]">
            {error}
          </div>
        )}

        {/* KPI Cards */}
        {stats && (
          <section className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            <StatCard label="Total Visits" value={stats.totalVisits} icon={<Users className="h-4 w-4 text-[#F4D58D]" />} />
            <StatCard label="Unique Visitors" value={stats.uniqueVisitors} icon={<Users className="h-4 w-4 text-[#C9E9FF]" />} />
            <StatCard label="Today's Visitors" value={stats.todayVisitors} icon={<Users className="h-4 w-4 text-[#5CE0A0]" />} />
            <StatCard label="Active Sessions" value={stats.activeSessions} icon={<RefreshCw className="h-4 w-4 text-[#F4D58D]" />} />
            <StatCard label="Gifts Opened" value={stats.totalGiftsOpened} icon={<Gift className="h-4 w-4 text-[#F4D58D]" />} />
            <StatCard label="Mobile Visitors" value={stats.mobileVisitors} icon={<Smartphone className="h-4 w-4 text-[#C9E9FF]" />} />
            <StatCard label="Desktop Visitors" value={stats.desktopVisitors} icon={<Monitor className="h-4 w-4 text-[#C9E9FF]" />} />
            <StatCard label="Tablet Visitors" value={stats.tabletVisitors} icon={<Tablet className="h-4 w-4 text-[#C9E9FF]" />} />
            <div className="col-span-2 rounded-2xl border border-[#F4D58D]/25 bg-[#0C2042]/90 p-3.5 sm:col-span-1 lg:col-span-2">
              <p className="text-[11px] font-medium uppercase tracking-wider text-[#C9E9FF]/65">
                Most Selected Gift
              </p>
              <p className="mt-1.5 text-lg font-bold text-[#F4D58D]">
                {stats.mostFrequentlySelectedGift
                  ? `${stats.mostFrequentlySelectedGift.giftId.replace('_', ' ').toUpperCase()} (${stats.mostFrequentlySelectedGift.count})`
                  : 'No spins yet'}
              </p>
            </div>
          </section>
        )}

        {/* Gift Distribution Chart */}
        {stats && (
          <section className="rounded-2xl border border-[#F4D58D]/22 bg-[#0C2042]/90 p-4 sm:p-5">
            <h2 className="font-editorial text-base font-bold text-[#F4D58D]">
              Gift Distribution
            </h2>
            <div className="mt-3.5 grid grid-cols-2 gap-x-5 gap-y-2.5 sm:grid-cols-5">
              {stats.giftDistribution.map((item) => {
                const pct = Math.round((item.count / maxDist) * 100);
                return (
                  <div key={item.giftId} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-[#FFF8EB]/90">
                        {item.giftId.replace('gift_', 'Gift ')}
                      </span>
                      <span className="font-semibold text-[#F4D58D]">{item.count}</span>
                    </div>
                    <div className="h-2.5 overflow-hidden rounded-full bg-[#07152E]">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-[#1D754E] via-[#F4D58D] to-[#C62838] transition-all duration-500"
                        style={{ width: `${item.count > 0 ? Math.max(8, pct) : 0}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* Filters & Exports */}
        <section className="rounded-2xl border border-[#F4D58D]/22 bg-[#0C2042]/90 p-4 sm:p-5">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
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
                className="min-h-[44px] w-full rounded-xl border border-[#F4D58D]/25 bg-[#07152E] pl-9 pr-3 text-sm text-[#FFF8EB] placeholder-[#C9E9FF]/45 focus:border-[#F4D58D] focus:outline-none"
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
              className="min-h-[44px] w-full rounded-xl border border-[#F4D58D]/25 bg-[#07152E] px-3 text-sm text-[#FFF8EB] [color-scheme:dark] focus:border-[#F4D58D] focus:outline-none"
            />

            <select
              aria-label="Filter by city"
              value={cityFilter}
              onChange={(e) => {
                setCityFilter(e.target.value);
                setPage(1);
              }}
              className="min-h-[44px] w-full rounded-xl border border-[#F4D58D]/25 bg-[#07152E] px-3 text-sm text-[#FFF8EB] focus:border-[#F4D58D] focus:outline-none"
            >
              <option value="">All cities</option>
              {(data?.availableCities ?? []).map((city) => (
                <option key={city} value={city}>
                  {city}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by device"
              value={deviceFilter}
              onChange={(e) => {
                setDeviceFilter(e.target.value);
                setPage(1);
              }}
              className="min-h-[44px] w-full rounded-xl border border-[#F4D58D]/25 bg-[#07152E] px-3 text-sm text-[#FFF8EB] focus:border-[#F4D58D] focus:outline-none"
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
              className="min-h-[44px] w-full rounded-xl border border-[#F4D58D]/25 bg-[#07152E] px-3 text-sm text-[#FFF8EB] focus:border-[#F4D58D] focus:outline-none"
            >
              <option value="">All gifts</option>
              {GIFTS_CONFIG.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.id.replace('gift_', 'Gift ')}
                </option>
              ))}
            </select>
          </div>

          <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2.5">
            <p className="text-xs text-[#C9E9FF]/70">
              Showing {data?.visitors.length ?? 0} of {data?.pagination.total ?? 0} visitor records
            </p>
            <div className="flex flex-wrap gap-2">
              <a
                href={getExportUrl('csv', filters)}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-[#F4D58D]/35 bg-[#102D52] px-3.5 text-xs font-semibold text-[#F4D58D] transition hover:bg-[#194070]"
              >
                <Download className="h-3.5 w-3.5" />
                Export CSV
              </a>
              <a
                href={getExportUrl('xlsx', filters)}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-[#1D754E]/70 bg-[#124B38] px-3.5 text-xs font-semibold text-[#FFF8EB] transition hover:bg-[#1D754E]"
              >
                <FileSpreadsheet className="h-3.5 w-3.5 text-[#F4D58D]" />
                Export Excel
              </a>
            </div>
          </div>

          {/* Desktop Table */}
          <div className="festive-scroll mt-4 hidden overflow-x-auto md:block">
            <table className="w-full min-w-[820px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-[#F4D58D]/25 text-[11px] uppercase tracking-wider text-[#F4D58D]">
                  <th className="py-3 pr-3">Visitor Name</th>
                  <th className="py-3 pr-3">Age</th>
                  <th className="py-3 pr-3">Email</th>
                  <th className="py-3 pr-3">City</th>
                  <th className="py-3 pr-3">Device</th>
                  <th className="py-3 pr-3">Entry Date</th>
                  <th className="py-3 pr-3">Entry Time (IST)</th>
                  <th className="py-3 pr-3">Selected Gifts</th>
                  <th className="py-3 pr-3 text-center">Visits</th>
                  <th className="py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10">
                {loading && !data ? (
                  <tr>
                    <td colSpan={10} className="py-8 text-center text-[#C9E9FF]/60">
                      Loading visitor records…
                    </td>
                  </tr>
                ) : (data?.visitors.length ?? 0) === 0 ? (
                  <tr>
                    <td colSpan={10} className="py-8 text-center text-[#C9E9FF]/60">
                      No visitor records match the current filters.
                    </td>
                  </tr>
                ) : (
                  data!.visitors.map((row) => (
                    <tr key={row.visitorId} className="hover:bg-white/[0.03]">
                      <td className="py-3 pr-3 font-semibold text-[#FFF8EB]">{row.name}</td>
                      <td className="py-3 pr-3 text-[#C9E9FF]/80">{row.age ?? '—'}</td>
                      <td className="py-3 pr-3 text-[#C9E9FF]/80">{row.email ?? '—'}</td>
                      <td className="py-3 pr-3 text-[#C9E9FF]/80">{row.city ?? '—'}</td>
                      <td className="py-3 pr-3 capitalize text-[#C9E9FF]/80">{row.deviceCategory}</td>
                      <td className="py-3 pr-3 text-[#C9E9FF]/80">{row.entryDateIst}</td>
                      <td className="py-3 pr-3 text-[#C9E9FF]/80">{row.entryTimeIst}</td>
                      <td className="max-w-[200px] py-3 pr-3">
                        {row.selectedGiftIds.length > 0 ? (
                          <div className="flex flex-wrap gap-1">
                            {row.selectedGiftIds.slice(0, 6).map((gid, idx) => (
                              <span
                                key={`${gid}-${idx}`}
                                className="rounded-md border border-[#F4D58D]/30 bg-[#124B38]/60 px-1.5 py-0.5 text-[10px] font-medium text-[#F4D58D]"
                              >
                                {gid.replace('gift_', '#')}
                              </span>
                            ))}
                            {row.selectedGiftIds.length > 6 && (
                              <span className="text-[10px] text-[#C9E9FF]/70">
                                +{row.selectedGiftIds.length - 6}
                              </span>
                            )}
                          </div>
                        ) : (
                          <span className="text-[#C9E9FF]/45">—</span>
                        )}
                      </td>
                      <td className="py-3 pr-3 text-center font-semibold text-[#F4D58D]">
                        {row.visitCount}
                      </td>
                      <td className="py-3 text-right">
                        <button
                          type="button"
                          onClick={() => setConfirmDelete(row)}
                          aria-label={`Delete ${row.name}`}
                          className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#C62838]/40 bg-[#C62838]/15 text-[#FF9EA6] transition hover:bg-[#C62838] hover:text-white"
                        >
                          <Trash2 className="h-4 w-4" />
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
                    className="rounded-xl border border-[#F4D58D]/20 bg-[#07152E]/80 p-3.5"
                  >
                    <button
                      type="button"
                      onClick={() => setExpandedCardId(isOpen ? null : row.visitorId)}
                      className="flex w-full items-center justify-between gap-3 text-left"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-bold text-[#FFF8EB]">{row.name}</p>
                        <p className="mt-0.5 text-[11px] text-[#C9E9FF]/70">
                          {row.entryDateIst} · {row.entryTimeIst}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="rounded-full bg-[#124B38]/80 px-2.5 py-0.5 text-[11px] font-semibold text-[#F4D58D]">
                          {row.totalGiftsOpened} {row.totalGiftsOpened === 1 ? 'gift' : 'gifts'}
                        </span>
                        {isOpen ? (
                          <ChevronUp className="h-4 w-4 text-[#F4D58D]" />
                        ) : (
                          <ChevronDown className="h-4 w-4 text-[#C9E9FF]/65" />
                        )}
                      </div>
                    </button>

                    {isOpen && (
                      <div className="mt-3 space-y-2 border-t border-white/10 pt-3 text-xs text-[#C9E9FF]/85">
                        <div className="grid grid-cols-2 gap-2">
                          <p><span className="text-[#F4D58D]/80">Age:</span> {row.age ?? '—'}</p>
                          <p><span className="text-[#F4D58D]/80">Device:</span> {row.deviceCategory}</p>
                          <p className="col-span-2"><span className="text-[#F4D58D]/80">Email:</span> {row.email ?? '—'}</p>
                          <p><span className="text-[#F4D58D]/80">City:</span> {row.city ?? '—'}</p>
                          <p><span className="text-[#F4D58D]/80">Visits:</span> {row.visitCount}</p>
                        </div>
                        <p>
                          <span className="text-[#F4D58D]/80">Selected gifts:</span>{' '}
                          {row.selectedGiftIds.length > 0 ? row.selectedGiftIds.join(', ') : '—'}
                        </p>
                        <button
                          type="button"
                          onClick={() => setConfirmDelete(row)}
                          className="mt-1 inline-flex min-h-[42px] w-full items-center justify-center gap-2 rounded-xl border border-[#C62838]/55 bg-[#C62838]/20 text-xs font-semibold text-[#FFB2B8]"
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
                className="inline-flex min-h-[40px] items-center gap-1 rounded-full border border-[#F4D58D]/30 px-3.5 text-xs font-medium text-[#FFF8EB] disabled:opacity-40"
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
                className="inline-flex min-h-[40px] items-center gap-1 rounded-full border border-[#F4D58D]/30 px-3.5 text-xs font-medium text-[#FFF8EB] disabled:opacity-40"
              >
                Next
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          )}
        </section>
      </div>

      {/* Delete Confirmation Modal */}
      {confirmDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 px-4 backdrop-blur-sm">
          <div className="w-full max-w-sm rounded-2xl border border-[#C62838]/55 bg-[#0A1D3B] p-5 text-[#FFF8EB] shadow-2xl">
            <h3 className="font-editorial text-lg font-bold text-[#FFF8EB]">
              Delete Visitor Record?
            </h3>
            <p className="mt-2 text-xs leading-relaxed text-[#C9E9FF]/80">
              This will permanently delete the private record for{' '}
              <span className="font-semibold text-[#F4D58D]">{confirmDelete.name}</span>.
            </p>
            <div className="mt-4 flex gap-2.5">
              <button
                type="button"
                disabled={deleting}
                onClick={() => setConfirmDelete(null)}
                className="min-h-[44px] flex-1 rounded-full border border-white/25 text-xs font-semibold text-[#FFF8EB]"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={() => void handleDelete()}
                className="min-h-[44px] flex-1 rounded-full bg-[#C62838] text-xs font-bold text-white hover:bg-[#D93646] disabled:opacity-60"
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
    <div className="rounded-2xl border border-[#F4D58D]/22 bg-[#0C2042]/90 p-3.5">
      <div className="flex items-center justify-between gap-2">
        <p className="text-[11px] font-medium uppercase tracking-wider text-[#C9E9FF]/65">
          {label}
        </p>
        {icon}
      </div>
      <p className="mt-1.5 text-2xl font-bold text-[#FFF8EB]">{value}</p>
    </div>
  );
}
