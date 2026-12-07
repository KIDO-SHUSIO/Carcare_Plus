import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Calendar,
  Car,
  CheckCircle2,
  ClipboardList,
  Clock,
  DollarSign,
  Edit3,
  Phone,
  Plus,
  RefreshCw,
  Save,
  Search,
  Settings,
  Ticket,
  Trash2,
  Wrench,
} from 'lucide-react';
import { StatusBadge } from '../components/StatusBadge';
import {
  BOOKING_STATUS_META,
  SERVICE_CATEGORY_LABELS,
  formatCurrency,
  formatThaiDate,
  getTodayIsoDate,
} from '../lib/constants';
import { carcareService } from '../services/carcareService';
import type {
  Booking,
  BookingStatus,
  ServiceCategory,
  ServicePackage,
  ShopSettings,
} from '../types/database';

type AdminTab = 'bookings' | 'services' | 'settings';

const WEEKDAY_LABELS = ['อา.', 'จ.', 'อ.', 'พ.', 'พฤ.', 'ศ.', 'ส.'];

export function AdminDashboardPage() {
  const [activeTab, setActiveTab] = useState<AdminTab>('bookings');
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [services, setServices] = useState<ServicePackage[]>([]);
  const [settings, setSettings] = useState<ShopSettings | null>(null);
  const [loading, setLoading] = useState(true);

  // Bookings filters
  const [dateFilter, setDateFilter] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<'all' | BookingStatus>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [noteDrafts, setNoteDrafts] = useState<Record<string, string>>({});
  const [savingBookingId, setSavingBookingId] = useState<string | null>(null);

  // Service form state
  const [editingService, setEditingService] = useState<Partial<ServicePackage> | null>(null);
  const [savingService, setSavingService] = useState(false);

  // Settings form state
  const [savingSettings, setSavingSettings] = useState(false);
  const [settingsSavedMsg, setSettingsSavedMsg] = useState('');

  const loadAll = useCallback(async () => {
    try {
      const [allBookings, allServices, shopCfg] = await Promise.all([
        carcareService.getAllBookings(),
        carcareService.getServices(true),
        carcareService.getShopSettings(),
      ]);
      setBookings(allBookings);
      setServices(allServices);
      setSettings(shopCfg);
      setNoteDrafts((prev) => {
        const next = { ...prev };
        for (const b of allBookings) {
          if (next[b.id] === undefined) {
            next[b.id] = b.admin_note || '';
          }
        }
        return next;
      });
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
    const unsub = carcareService.subscribeBookings(() => {
      loadAll();
    });
    return unsub;
  }, [loadAll]);

  const today = getTodayIsoDate();

  const stats = useMemo(() => {
    const todayBookings = bookings.filter((b) => b.booking_date === today);
    const activeQueue = bookings.filter((b) =>
      ['pending', 'confirmed', 'in_progress'].includes(b.status)
    );
    const completedToday = todayBookings.filter((b) => b.status === 'completed');
    const revenueToday = todayBookings
      .filter((b) => b.status !== 'cancelled')
      .reduce((sum, b) => sum + Number(b.price), 0);
    const totalRevenue = bookings
      .filter((b) => b.status === 'completed')
      .reduce((sum, b) => sum + Number(b.price), 0);

    return {
      todayCount: todayBookings.length,
      activeCount: activeQueue.length,
      completedTodayCount: completedToday.length,
      revenueToday,
      totalRevenue,
    };
  }, [bookings, today]);

  const filteredBookings = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return bookings.filter((b) => {
      if (dateFilter && b.booking_date !== dateFilter) return false;
      if (statusFilter !== 'all' && b.status !== statusFilter) return false;
      if (q) {
        const haystack = [
          b.queue_code,
          b.customer_name,
          b.customer_phone,
          b.license_plate,
          b.car_model,
          b.service?.name || '',
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [bookings, dateFilter, statusFilter, searchQuery]);

  const handleUpdateBooking = async (
    id: string,
    updates: {
      status?: BookingStatus;
      bay_number?: number | null;
      admin_note?: string;
    }
  ) => {
    setSavingBookingId(id);
    try {
      await carcareService.updateBooking(id, updates);
      await loadAll();
    } catch (err) {
      alert(err instanceof Error ? err.message : 'อัปเดตคิวไม่สำเร็จ');
    } finally {
      setSavingBookingId(null);
    }
  };

  const handleSaveService = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingService) return;
    setSavingService(true);
    try {
      await carcareService.upsertService({
        id: editingService.id,
        name: editingService.name || '',
        description: editingService.description || '',
        category: editingService.category || 'wash',
        duration_minutes: Number(editingService.duration_minutes || 45),
        price_s: Number(editingService.price_s || 0),
        price_m: Number(editingService.price_m || 0),
        price_l: Number(editingService.price_l || 0),
        price_xl: Number(editingService.price_xl || 0),
        is_active: editingService.is_active ?? true,
        sort_order: Number(editingService.sort_order || services.length + 1),
      });
      setEditingService(null);
      await loadAll();
    } catch (err) {
      alert(err instanceof Error ? err.message : 'บันทึกแพ็กเกจไม่สำเร็จ');
    } finally {
      setSavingService(false);
    }
  };

  const handleDeleteService = async (srv: ServicePackage) => {
    if (!window.confirm(`ต้องการลบหรือปิดใช้งานแพ็กเกจ "${srv.name}"?`)) return;
    try {
      await carcareService.deleteService(srv.id);
      await loadAll();
    } catch (err) {
      alert(err instanceof Error ? err.message : 'ลบแพ็กเกจไม่สำเร็จ');
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!settings) return;
    setSavingSettings(true);
    setSettingsSavedMsg('');
    try {
      const updated = await carcareService.updateShopSettings({
        shop_name: settings.shop_name,
        open_time: settings.open_time,
        close_time: settings.close_time,
        slot_interval_minutes: Number(settings.slot_interval_minutes),
        max_bays_per_slot: Number(settings.max_bays_per_slot),
        closed_weekdays: settings.closed_weekdays,
      });
      setSettings(updated);
      setSettingsSavedMsg('บันทึกการตั้งค่าร้านเรียบร้อยแล้ว');
    } catch (err) {
      alert(err instanceof Error ? err.message : 'บันทึกการตั้งค่าไม่สำเร็จ');
    } finally {
      setSavingSettings(false);
    }
  };

  const toggleClosedWeekday = (dayIndex: number) => {
    if (!settings) return;
    const exists = settings.closed_weekdays.includes(dayIndex);
    setSettings({
      ...settings,
      closed_weekdays: exists
        ? settings.closed_weekdays.filter((d) => d !== dayIndex)
        : [...settings.closed_weekdays, dayIndex].sort(),
    });
  };

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="h-9 w-9 animate-spin rounded-full border-4 border-sky-200 border-t-sky-600" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">
            ศูนย์จัดการร้าน (Admin Dashboard)
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            จัดการคิวลูกค้า อัปเดตสถานะการล้าง จัดช่องบริการ และแก้ไขแพ็กเกจราคา
          </p>
        </div>

        <button
          onClick={loadAll}
          className="inline-flex items-center gap-2 self-start rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          รีเฟรชข้อมูล
        </button>
      </div>

      {/* KPI Cards */}
      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">คิวจองวันนี้</span>
            <Calendar className="h-4 w-4 text-sky-600" />
          </div>
          <p className="mt-2 text-2xl font-extrabold text-slate-900">{stats.todayCount} คัน</p>
          <p className="mt-1 text-xs text-slate-400">{formatThaiDate(today)}</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">คิวรอดำเนินการทั้งหมด</span>
            <Clock className="h-4 w-4 text-amber-500" />
          </div>
          <p className="mt-2 text-2xl font-extrabold text-slate-900">{stats.activeCount} คิว</p>
          <p className="mt-1 text-xs text-slate-400">รอยืนยัน / ยืนยันแล้ว / กำลังล้าง</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">ล้างเสร็จวันนี้</span>
            <CheckCircle2 className="h-4 w-4 text-emerald-500" />
          </div>
          <p className="mt-2 text-2xl font-extrabold text-slate-900">
            {stats.completedTodayCount} คัน
          </p>
          <p className="mt-1 text-xs text-slate-400">พร้อมส่งมอบให้ลูกค้า</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">ยอดประมาณการวันนี้</span>
            <DollarSign className="h-4 w-4 text-indigo-500" />
          </div>
          <p className="mt-2 text-2xl font-extrabold text-sky-600">
            {formatCurrency(stats.revenueToday)}
          </p>
          <p className="mt-1 text-xs text-slate-400">
            รวมปิดงานแล้วทั้งหมด {formatCurrency(stats.totalRevenue)}
          </p>
        </div>
      </div>

      {/* Tabs */}
      <div className="mt-8 flex flex-wrap gap-2 border-b border-slate-200 pb-3">
        <button
          onClick={() => setActiveTab('bookings')}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition ${
            activeTab === 'bookings'
              ? 'bg-slate-900 text-white'
              : 'bg-white text-slate-600 hover:bg-slate-100'
          }`}
        >
          <ClipboardList className="h-4 w-4" />
          จัดการคิวลูกค้า ({bookings.length})
        </button>
        <button
          onClick={() => setActiveTab('services')}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition ${
            activeTab === 'services'
              ? 'bg-slate-900 text-white'
              : 'bg-white text-slate-600 hover:bg-slate-100'
          }`}
        >
          <Wrench className="h-4 w-4" />
          แพ็กเกจบริการ ({services.length})
        </button>
        <button
          onClick={() => setActiveTab('settings')}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition ${
            activeTab === 'settings'
              ? 'bg-slate-900 text-white'
              : 'bg-white text-slate-600 hover:bg-slate-100'
          }`}
        >
          <Settings className="h-4 w-4" />
          ตั้งค่าร้าน & รอบเวลา
        </button>
      </div>

      {/* TAB 1: BOOKINGS */}
      {activeTab === 'bookings' && (
        <div className="mt-6">
          <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4">
            <div className="relative min-w-[220px] flex-1">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="ค้นหารหัสคิว, ทะเบียนรถ, ชื่อลูกค้า, เบอร์โทร..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pr-3 pl-9 text-sm outline-none focus:border-sky-500 focus:bg-white"
              />
            </div>

            <div className="flex items-center gap-2">
              <input
                type="date"
                value={dateFilter}
                onChange={(e) => setDateFilter(e.target.value)}
                className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none focus:border-sky-500"
              />
              {dateFilter && (
                <button
                  onClick={() => setDateFilter('')}
                  className="text-xs font-semibold text-sky-600 hover:underline"
                >
                  ทุกวัน
                </button>
              )}
              <button
                onClick={() => setDateFilter(today)}
                className={`rounded-xl px-3 py-2 text-xs font-semibold ${
                  dateFilter === today
                    ? 'bg-sky-600 text-white'
                    : 'border border-slate-200 bg-slate-50 text-slate-700'
                }`}
              >
                เฉพาะวันนี้
              </button>
            </div>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as 'all' | BookingStatus)}
              className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none focus:border-sky-500"
            >
              <option value="all">ทุกสถานะ</option>
              {(Object.keys(BOOKING_STATUS_META) as BookingStatus[]).map((st) => (
                <option key={st} value={st}>
                  {BOOKING_STATUS_META[st].label}
                </option>
              ))}
            </select>
          </div>

          {filteredBookings.length === 0 ? (
            <div className="mt-6 rounded-3xl border border-dashed border-slate-300 bg-white p-12 text-center text-sm text-slate-500">
              ไม่พบรายการจองที่ตรงกับเงื่อนไข
            </div>
          ) : (
            <div className="mt-5 space-y-4">
              {filteredBookings.map((b) => {
                const maxBays = settings?.max_bays_per_slot || 2;
                const bayOptions = Array.from({ length: maxBays }, (_, i) => i + 1);
                const isSaving = savingBookingId === b.id;

                return (
                  <div
                    key={b.id}
                    className="rounded-3xl border border-slate-200 bg-white p-5 shadow-xs"
                  >
                    <div className="flex flex-col justify-between gap-4 border-b border-slate-100 pb-4 lg:flex-row lg:items-center">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-2.5 py-1 text-xs font-bold text-white">
                            <Ticket className="h-3.5 w-3.5 text-sky-400" />
                            {b.queue_code}
                          </span>
                          <StatusBadge status={b.status} />
                          <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700">
                            {formatThaiDate(b.booking_date)} • {b.time_slot} น.
                          </span>
                        </div>
                        <h3 className="mt-2 text-base font-bold text-slate-900">
                          {b.service?.name || 'บริการคาร์แคร์'}{' '}
                          <span className="text-sky-600">({formatCurrency(b.price)})</span>
                        </h3>
                      </div>

                      {/* Quick Action Buttons */}
                      <div className="flex flex-wrap items-center gap-2">
                        {b.status === 'pending' && (
                          <button
                            disabled={isSaving}
                            onClick={() =>
                              handleUpdateBooking(b.id, {
                                status: 'confirmed',
                                bay_number: b.bay_number || 1,
                              })
                            }
                            className="rounded-xl bg-sky-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-sky-700 disabled:opacity-50"
                          >
                            ยืนยันคิว
                          </button>
                        )}
                        {(b.status === 'pending' || b.status === 'confirmed') && (
                          <button
                            disabled={isSaving}
                            onClick={() =>
                              handleUpdateBooking(b.id, {
                                status: 'in_progress',
                                bay_number: b.bay_number || 1,
                              })
                            }
                            className="rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-indigo-700 disabled:opacity-50"
                          >
                            เริ่มล้างรถ
                          </button>
                        )}
                        {b.status === 'in_progress' && (
                          <button
                            disabled={isSaving}
                            onClick={() =>
                              handleUpdateBooking(b.id, { status: 'completed' })
                            }
                            className="rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-50"
                          >
                            ล้างเสร็จสิ้น
                          </button>
                        )}

                        <select
                          disabled={isSaving}
                          value={b.status}
                          onChange={(e) =>
                            handleUpdateBooking(b.id, {
                              status: e.target.value as BookingStatus,
                            })
                          }
                          className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 outline-none"
                        >
                          {(Object.keys(BOOKING_STATUS_META) as BookingStatus[]).map((st) => (
                            <option key={st} value={st}>
                              สถานะ: {BOOKING_STATUS_META[st].label}
                            </option>
                          ))}
                        </select>

                        <select
                          disabled={isSaving}
                          value={b.bay_number ?? ''}
                          onChange={(e) =>
                            handleUpdateBooking(b.id, {
                              bay_number: e.target.value ? Number(e.target.value) : null,
                            })
                          }
                          className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 outline-none"
                        >
                          <option value="">ยังไม่ระบุ Bay</option>
                          {bayOptions.map((num) => (
                            <option key={num} value={num}>
                              Bay {num}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div className="mt-4 grid gap-3 text-sm sm:grid-cols-3">
                      <div className="flex items-center gap-2 text-slate-700">
                        <Car className="h-4 w-4 text-slate-400" />
                        <span>
                          <strong>{b.license_plate}</strong> • {b.car_model} (Size {b.car_size})
                        </span>
                      </div>
                      <div className="flex items-center gap-2 text-slate-700">
                        <Phone className="h-4 w-4 text-slate-400" />
                        <span>
                          {b.customer_name} • {b.customer_phone}
                        </span>
                      </div>
                      <div className="text-xs text-slate-500">
                        {b.notes ? `หมายเหตุลูกค้า: "${b.notes}"` : 'ไม่มีหมายเหตุจากลูกค้า'}
                      </div>
                    </div>

                    {/* Admin note editor */}
                    <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                      <input
                        type="text"
                        value={noteDrafts[b.id] ?? ''}
                        onChange={(e) =>
                          setNoteDrafts((prev) => ({ ...prev, [b.id]: e.target.value }))
                        }
                        placeholder="เพิ่มข้อความถึงลูกค้า เช่น กำลังเช็ดแห้ง / รอรับรถได้เลย..."
                        className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs outline-none focus:border-sky-500 focus:bg-white"
                      />
                      <button
                        disabled={isSaving}
                        onClick={() =>
                          handleUpdateBooking(b.id, { admin_note: noteDrafts[b.id] ?? '' })
                        }
                        className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                      >
                        <Save className="h-3.5 w-3.5" />
                        บันทึกโน้ต
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: SERVICES CRUD */}
      {activeTab === 'services' && (
        <div className="mt-6 space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-slate-900">รายการแพ็กเกจบริการ</h2>
            <button
              onClick={() =>
                setEditingService({
                  name: '',
                  description: '',
                  category: 'wash',
                  duration_minutes: 45,
                  price_s: 200,
                  price_m: 250,
                  price_l: 300,
                  price_xl: 380,
                  is_active: true,
                  sort_order: services.length + 1,
                })
              }
              className="inline-flex items-center gap-1.5 rounded-xl bg-sky-600 px-4 py-2 text-xs font-bold text-white hover:bg-sky-700"
            >
              <Plus className="h-4 w-4" />
              เพิ่มแพ็กเกจใหม่
            </button>
          </div>

          {editingService && (
            <form
              onSubmit={handleSaveService}
              className="rounded-3xl border border-sky-200 bg-white p-6 shadow-sm"
            >
              <h3 className="mb-4 text-base font-bold text-slate-900">
                {editingService.id ? 'แก้ไขแพ็กเกจบริการ' : 'สร้างแพ็กเกจบริการใหม่'}
              </h3>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    ชื่อแพ็กเกจ *
                  </label>
                  <input
                    type="text"
                    required
                    value={editingService.name || ''}
                    onChange={(e) =>
                      setEditingService({ ...editingService, name: e.target.value })
                    }
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none focus:border-sky-500"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      หมวดหมู่
                    </label>
                    <select
                      value={editingService.category || 'wash'}
                      onChange={(e) =>
                        setEditingService({
                          ...editingService,
                          category: e.target.value as ServiceCategory,
                        })
                      }
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none"
                    >
                      {(Object.keys(SERVICE_CATEGORY_LABELS) as ServiceCategory[]).map(
                        (cat) => (
                          <option key={cat} value={cat}>
                            {SERVICE_CATEGORY_LABELS[cat]}
                          </option>
                        )
                      )}
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      ระยะเวลา (นาที)
                    </label>
                    <input
                      type="number"
                      min={10}
                      required
                      value={editingService.duration_minutes || 45}
                      onChange={(e) =>
                        setEditingService({
                          ...editingService,
                          duration_minutes: Number(e.target.value),
                        })
                      }
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none"
                    />
                  </div>
                </div>
              </div>

              <div className="mt-4">
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  รายละเอียดบริการ
                </label>
                <textarea
                  rows={2}
                  value={editingService.description || ''}
                  onChange={(e) =>
                    setEditingService({ ...editingService, description: e.target.value })
                  }
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none focus:border-sky-500"
                />
              </div>

              <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    ราคา Size S (บาท)
                  </label>
                  <input
                    type="number"
                    min={0}
                    required
                    value={editingService.price_s ?? 0}
                    onChange={(e) =>
                      setEditingService({ ...editingService, price_s: Number(e.target.value) })
                    }
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    ราคา Size M (บาท)
                  </label>
                  <input
                    type="number"
                    min={0}
                    required
                    value={editingService.price_m ?? 0}
                    onChange={(e) =>
                      setEditingService({ ...editingService, price_m: Number(e.target.value) })
                    }
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    ราคา Size L (บาท)
                  </label>
                  <input
                    type="number"
                    min={0}
                    required
                    value={editingService.price_l ?? 0}
                    onChange={(e) =>
                      setEditingService({ ...editingService, price_l: Number(e.target.value) })
                    }
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    ราคา Size XL (บาท)
                  </label>
                  <input
                    type="number"
                    min={0}
                    required
                    value={editingService.price_xl ?? 0}
                    onChange={(e) =>
                      setEditingService({ ...editingService, price_xl: Number(e.target.value) })
                    }
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                <label className="inline-flex cursor-pointer items-center gap-2 text-sm font-medium text-slate-700">
                  <input
                    type="checkbox"
                    checked={editingService.is_active ?? true}
                    onChange={(e) =>
                      setEditingService({ ...editingService, is_active: e.target.checked })
                    }
                    className="h-4 w-4 rounded border-slate-300 text-sky-600"
                  />
                  เปิดให้บริการ (แสดงให้ลูกค้าเลือกจอง)
                </label>

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setEditingService(null)}
                    className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600"
                  >
                    ยกเลิก
                  </button>
                  <button
                    type="submit"
                    disabled={savingService}
                    className="rounded-xl bg-sky-600 px-5 py-2 text-xs font-bold text-white hover:bg-sky-700 disabled:opacity-50"
                  >
                    {savingService ? 'กำลังบันทึก...' : 'บันทึกแพ็กเกจ'}
                  </button>
                </div>
              </div>
            </form>
          )}

          <div className="grid gap-4 md:grid-cols-2">
            {services.map((srv) => (
              <div
                key={srv.id}
                className={`rounded-3xl border bg-white p-5 shadow-xs ${
                  srv.is_active ? 'border-slate-200' : 'border-slate-200 opacity-60'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <span className="rounded-full bg-sky-50 px-2.5 py-0.5 text-[11px] font-semibold text-sky-700">
                      {SERVICE_CATEGORY_LABELS[srv.category]}
                    </span>
                    {!srv.is_active && (
                      <span className="ml-2 rounded-full bg-slate-200 px-2.5 py-0.5 text-[11px] font-semibold text-slate-600">
                        ปิดใช้งานชั่วคราว
                      </span>
                    )}
                    <h3 className="mt-2 font-bold text-slate-900">{srv.name}</h3>
                    <p className="mt-1 text-xs text-slate-500">{srv.description}</p>
                  </div>
                  <div className="flex gap-1">
                    <button
                      onClick={() => setEditingService(srv)}
                      className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-sky-600"
                      title="แก้ไข"
                    >
                      <Edit3 className="h-4 w-4" />
                    </button>
                    <button
                      onClick={() => handleDeleteService(srv)}
                      className="rounded-lg p-2 text-slate-500 hover:bg-rose-50 hover:text-rose-600"
                      title="ลบ"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                <div className="mt-4 grid grid-cols-4 gap-2 rounded-2xl bg-slate-50 p-3 text-center text-xs">
                  <div>
                    <span className="block text-slate-400">Size S</span>
                    <span className="font-bold text-slate-900">{formatCurrency(srv.price_s)}</span>
                  </div>
                  <div>
                    <span className="block text-slate-400">Size M</span>
                    <span className="font-bold text-slate-900">{formatCurrency(srv.price_m)}</span>
                  </div>
                  <div>
                    <span className="block text-slate-400">Size L</span>
                    <span className="font-bold text-slate-900">{formatCurrency(srv.price_l)}</span>
                  </div>
                  <div>
                    <span className="block text-slate-400">Size XL</span>
                    <span className="font-bold text-slate-900">{formatCurrency(srv.price_xl)}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 3: SHOP SETTINGS */}
      {activeTab === 'settings' && settings && (
        <form
          onSubmit={handleSaveSettings}
          className="mt-6 max-w-2xl rounded-3xl border border-slate-200 bg-white p-6 shadow-xs"
        >
          <h2 className="text-lg font-bold text-slate-900">ตั้งค่าเวลาเปิด-ปิดและจำนวนช่องล้าง</h2>
          <p className="mt-1 text-xs text-slate-500">
            การปรับตั้งค่านี้จะมีผลต่อรอบเวลาว่างที่แสดงให้ลูกค้าในหน้าจองคิวทันที
          </p>

          <div className="mt-6 space-y-4">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">ชื่อร้าน</label>
              <input
                type="text"
                required
                value={settings.shop_name}
                onChange={(e) => setSettings({ ...settings, shop_name: e.target.value })}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-sky-500"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-700">
                  เวลาเปิดร้าน
                </label>
                <input
                  type="time"
                  required
                  value={settings.open_time}
                  onChange={(e) => setSettings({ ...settings, open_time: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-700">
                  เวลาปิดรับคิวสุดท้าย
                </label>
                <input
                  type="time"
                  required
                  value={settings.close_time}
                  onChange={(e) => setSettings({ ...settings, close_time: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none"
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-700">
                  ระยะห่างแต่ละรอบเวลา (นาที)
                </label>
                <select
                  value={settings.slot_interval_minutes}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      slot_interval_minutes: Number(e.target.value),
                    })
                  }
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none"
                >
                  <option value={30}>ทุก 30 นาที</option>
                  <option value={60}>ทุก 60 นาที (1 ชั่วโมง)</option>
                  <option value={90}>ทุก 90 นาที</option>
                  <option value={120}>ทุก 120 นาที (2 ชั่วโมง)</option>
                </select>
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-700">
                  จำนวนช่องบริการ (Bays) ต่อรอบ
                </label>
                <input
                  type="number"
                  min={1}
                  max={20}
                  required
                  value={settings.max_bays_per_slot}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      max_bays_per_slot: Number(e.target.value),
                    })
                  }
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none"
                />
              </div>
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700">
                วันหยุดประจำสัปดาห์ (กดเลือกวันที่ร้านปิด)
              </label>
              <div className="flex flex-wrap gap-2">
                {WEEKDAY_LABELS.map((label, idx) => {
                  const closed = settings.closed_weekdays.includes(idx);
                  return (
                    <button
                      type="button"
                      key={label}
                      onClick={() => toggleClosedWeekday(idx)}
                      className={`rounded-xl border px-3.5 py-2 text-xs font-bold transition ${
                        closed
                          ? 'border-rose-300 bg-rose-50 text-rose-700'
                          : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      {label} {closed ? '(ปิด)' : ''}
                    </button>
                  );
                })}
              </div>
            </div>

            {settingsSavedMsg && (
              <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-600">
                <CheckCircle2 className="h-4 w-4" />
                {settingsSavedMsg}
              </p>
            )}

            <button
              type="submit"
              disabled={savingSettings}
              className="inline-flex items-center gap-2 rounded-xl bg-sky-600 px-6 py-2.5 text-sm font-bold text-white hover:bg-sky-700 disabled:opacity-50"
            >
              <Save className="h-4 w-4" />
              {savingSettings ? 'กำลังบันทึก...' : 'บันทึกการตั้งค่าร้าน'}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
