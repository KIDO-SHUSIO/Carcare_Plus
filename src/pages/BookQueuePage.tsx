import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  Calendar,
  Car,
  CheckCircle2,
  Clock,
  LogIn,
  Sparkles,
  Ticket,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import {
  CAR_SIZE_OPTIONS,
  formatCurrency,
  formatThaiDate,
  generateTimeSlots,
  getServicePriceBySize,
  getTodayIsoDate,
} from '../lib/constants';
import { carcareService } from '../services/carcareService';
import type {
  Booking,
  CarSize,
  ServicePackage,
  ShopSettings,
  SlotAvailability,
  Vehicle,
} from '../types/database';

export function BookQueuePage() {
  const { profile } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [services, setServices] = useState<ServicePackage[]>([]);
  const [settings, setSettings] = useState<ShopSettings | null>(null);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [slotCounts, setSlotCounts] = useState<Map<string, number>>(new Map());

  const [selectedServiceId, setSelectedServiceId] = useState(
    searchParams.get('service') || ''
  );
  const [carSize, setCarSize] = useState<CarSize>(
    (searchParams.get('size') as CarSize) || 'M'
  );
  const [licensePlate, setLicensePlate] = useState('');
  const [carModel, setCarModel] = useState('');
  const [saveVehicle, setSaveVehicle] = useState(false);

  const [bookingDate, setBookingDate] = useState(getTodayIsoDate());
  const [timeSlot, setTimeSlot] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [notes, setNotes] = useState('');

  const [loading, setLoading] = useState(true);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [createdBooking, setCreatedBooking] = useState<Booking | null>(null);

  useEffect(() => {
    if (profile) {
      setCustomerName((prev) => prev || profile.full_name);
      setCustomerPhone((prev) => prev || profile.phone);
    }
  }, [profile]);

  useEffect(() => {
    let mounted = true;
    async function loadInitial() {
      try {
        const [srvList, shopCfg] = await Promise.all([
          carcareService.getServices(),
          carcareService.getShopSettings(),
        ]);
        if (!mounted) return;
        setServices(srvList);
        setSettings(shopCfg);

        if (srvList.length > 0) {
          setSelectedServiceId((prev) =>
            prev && srvList.some((s) => s.id === prev) ? prev : srvList[0].id
          );
        }

        if (profile) {
          const myVehicles = await carcareService.getVehicles(profile.id);
          if (mounted) setVehicles(myVehicles);
        }
      } catch (err) {
        console.error(err);
      } finally {
        if (mounted) setLoading(false);
      }
    }
    loadInitial();
    return () => {
      mounted = false;
    };
  }, [profile]);

  const loadSlotAvailability = useCallback(async (date: string) => {
    setLoadingSlots(true);
    try {
      const rows: SlotAvailability[] = await carcareService.getSlotAvailability(date);
      const map = new Map<string, number>();
      for (const r of rows) {
        map.set(r.time_slot, Number(r.booked_count));
      }
      setSlotCounts(map);
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingSlots(false);
    }
  }, []);

  useEffect(() => {
    loadSlotAvailability(bookingDate);
    const unsub = carcareService.subscribeBookings(() => {
      loadSlotAvailability(bookingDate);
    });
    return unsub;
  }, [bookingDate, loadSlotAvailability]);

  const selectedService = useMemo(
    () => services.find((s) => s.id === selectedServiceId) || null,
    [services, selectedServiceId]
  );

  const computedPrice = selectedService
    ? getServicePriceBySize(selectedService, carSize)
    : 0;

  const allSlots = useMemo(
    () => (settings ? generateTimeSlots(settings) : []),
    [settings]
  );

  const isClosedDay = useMemo(() => {
    if (!settings || !bookingDate) return false;
    const [y, m, d] = bookingDate.split('-').map(Number);
    const weekday = new Date(y, m - 1, d).getDay();
    return settings.closed_weekdays.includes(weekday);
  }, [settings, bookingDate]);

  const isSlotPast = (slot: string) => {
    if (bookingDate !== getTodayIsoDate()) return false;
    const now = new Date();
    const [h, m] = slot.split(':').map(Number);
    const slotMins = h * 60 + m;
    const nowMins = now.getHours() * 60 + now.getMinutes();
    return slotMins <= nowMins;
  };

  const applySavedVehicle = (v: Vehicle) => {
    setLicensePlate(v.license_plate);
    setCarModel(v.brand_model);
    setCarSize(v.car_size);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!profile) {
      navigate('/login', { state: { from: '/book' } });
      return;
    }

    if (!selectedService) {
      setError('กรุณาเลือกแพ็กเกจบริการ');
      return;
    }
    if (!timeSlot) {
      setError('กรุณาเลือกรอบเวลาที่ต้องการจอง');
      return;
    }
    if (!licensePlate.trim() || !carModel.trim()) {
      setError('กรุณากรอกทะเบียนรถและรุ่นรถ');
      return;
    }
    if (!customerName.trim() || !customerPhone.trim()) {
      setError('กรุณากรอกชื่อและเบอร์โทรติดต่อ');
      return;
    }

    setSubmitting(true);
    try {
      const booking = await carcareService.createBooking({
        user_id: profile.id,
        service_id: selectedService.id,
        customer_name: customerName.trim(),
        customer_phone: customerPhone.trim(),
        license_plate: licensePlate.trim(),
        car_model: carModel.trim(),
        car_size: carSize,
        booking_date: bookingDate,
        time_slot: timeSlot,
        price: computedPrice,
        notes: notes.trim(),
      });

      if (
        saveVehicle &&
        !vehicles.some(
          (v) => v.license_plate.toLowerCase() === licensePlate.trim().toLowerCase()
        )
      ) {
        await carcareService.addVehicle({
          user_id: profile.id,
          license_plate: licensePlate.trim(),
          brand_model: carModel.trim(),
          color: '',
          car_size: carSize,
        });
      }

      setCreatedBooking(booking);
      await loadSlotAvailability(bookingDate);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'ไม่สามารถจองคิวได้ กรุณาลองใหม่');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="h-9 w-9 animate-spin rounded-full border-4 border-sky-200 border-t-sky-600" />
      </div>
    );
  }

  if (createdBooking) {
    return (
      <div className="mx-auto max-w-xl px-4 py-12">
        <div className="rounded-3xl border border-emerald-200 bg-white p-8 text-center shadow-xl shadow-slate-200/50">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
            <CheckCircle2 className="h-9 w-9" />
          </div>
          <h1 className="text-2xl font-bold text-slate-900">จองคิวสำเร็จแล้ว!</h1>
          <p className="mt-1 text-sm text-slate-500">
            ระบบได้รับคำขอจองของคุณแล้ว กรุณานำรถมาตามวันและเวลาที่นัดหมาย
          </p>

          <div className="mt-6 rounded-2xl border border-dashed border-sky-300 bg-sky-50/70 p-5">
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-sky-700">
              <Ticket className="h-4 w-4" />
              หมายเลขคิวของคุณ
            </div>
            <p className="mt-1 text-3xl font-extrabold tracking-wider text-slate-900">
              {createdBooking.queue_code}
            </p>
          </div>

          <div className="mt-6 space-y-2.5 rounded-2xl bg-slate-50 p-5 text-left text-sm">
            <div className="flex justify-between">
              <span className="text-slate-500">บริการ</span>
              <span className="font-semibold text-slate-900">
                {createdBooking.service?.name || selectedService?.name}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">วันที่ / เวลา</span>
              <span className="font-semibold text-slate-900">
                {formatThaiDate(createdBooking.booking_date)} • {createdBooking.time_slot} น.
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">รถที่นำมาใช้บริการ</span>
              <span className="font-semibold text-slate-900">
                {createdBooking.car_model} ({createdBooking.license_plate}) • Size{' '}
                {createdBooking.car_size}
              </span>
            </div>
            <div className="flex justify-between border-t border-slate-200 pt-2.5">
              <span className="font-semibold text-slate-700">ค่าบริการประเมิน</span>
              <span className="text-base font-extrabold text-sky-600">
                {formatCurrency(createdBooking.price)}
              </span>
            </div>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Link
              to="/my-bookings"
              className="rounded-xl bg-sky-600 py-3 text-sm font-bold text-white transition hover:bg-sky-700"
            >
              ติดตามสถานะคิวของฉัน
            </Link>
            <button
              type="button"
              onClick={() => {
                setCreatedBooking(null);
                setTimeSlot('');
                setNotes('');
              }}
              className="rounded-xl border border-slate-200 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              จองคิวเพิ่มอีกคัน
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">จองคิวล้างรถออนไลน์</h1>
        <p className="mt-1 text-sm text-slate-500">
          เลือกแพ็กเกจ ข้อมูลรถ และรอบเวลาที่สะดวก ระบบตรวจสอบช่องว่างแบบเรียลไทม์
        </p>
      </div>

      {!profile && (
        <div className="mb-6 flex flex-col items-start justify-between gap-3 rounded-2xl border border-sky-200 bg-sky-50 px-5 py-4 sm:flex-row sm:items-center">
          <div className="flex items-center gap-3">
            <LogIn className="h-5 w-5 shrink-0 text-sky-600" />
            <p className="text-sm text-sky-900">
              กรุณา <strong>เข้าสู่ระบบ</strong> หรือ <strong>สมัครสมาชิก</strong>{' '}
              เพื่อยืนยันการจองคิวและติดตามสถานะรถของคุณ
            </p>
          </div>
          <div className="flex gap-2">
            <Link
              to="/login"
              state={{ from: '/book' }}
              className="rounded-xl bg-sky-600 px-4 py-2 text-xs font-bold text-white hover:bg-sky-700"
            >
              เข้าสู่ระบบ
            </Link>
            <Link
              to="/register"
              className="rounded-xl border border-sky-300 bg-white px-4 py-2 text-xs font-bold text-sky-700 hover:bg-sky-100"
            >
              สมัครสมาชิก
            </Link>
          </div>
        </div>
      )}

      {error && (
        <div className="mb-6 flex items-start gap-2.5 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="grid gap-8 lg:grid-cols-12">
        {/* Left column: Form steps */}
        <div className="space-y-6 lg:col-span-8">
          {/* Step 1: Service */}
          <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs">
            <div className="mb-4 flex items-center gap-2.5">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-sky-600 text-xs font-bold text-white">
                1
              </span>
              <h2 className="text-lg font-bold text-slate-900">เลือกแพ็กเกจบริการ</h2>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              {services.map((srv) => {
                const active = srv.id === selectedServiceId;
                return (
                  <button
                    type="button"
                    key={srv.id}
                    onClick={() => setSelectedServiceId(srv.id)}
                    className={`rounded-2xl border p-4 text-left transition ${
                      active
                        ? 'border-sky-500 bg-sky-50/60 ring-2 ring-sky-500/20'
                        : 'border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="font-bold text-slate-900">{srv.name}</span>
                      <span className="shrink-0 text-sm font-extrabold text-sky-600">
                        {formatCurrency(getServicePriceBySize(srv, carSize))}
                      </span>
                    </div>
                    <p className="mt-1 line-clamp-2 text-xs text-slate-500">
                      {srv.description}
                    </p>
                    <span className="mt-2 inline-flex items-center gap-1 text-[11px] font-medium text-slate-400">
                      <Clock className="h-3 w-3" /> ~{srv.duration_minutes} นาที
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Step 2: Car Info */}
          <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs">
            <div className="mb-4 flex items-center gap-2.5">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-sky-600 text-xs font-bold text-white">
                2
              </span>
              <h2 className="text-lg font-bold text-slate-900">ข้อมูลรถและขนาดรถ</h2>
            </div>

            {vehicles.length > 0 && (
              <div className="mb-5">
                <p className="mb-2 text-xs font-semibold text-slate-500">
                  เลือกจากรถที่บันทึกไว้:
                </p>
                <div className="flex flex-wrap gap-2">
                  {vehicles.map((v) => (
                    <button
                      type="button"
                      key={v.id}
                      onClick={() => applySavedVehicle(v)}
                      className={`inline-flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                        licensePlate === v.license_plate
                          ? 'border-sky-500 bg-sky-50 text-sky-700'
                          : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      <Car className="h-3.5 w-3.5" />
                      {v.brand_model} ({v.license_plate}) • Size {v.car_size}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="mb-5 grid gap-2.5 sm:grid-cols-2">
              {CAR_SIZE_OPTIONS.map((opt) => (
                <button
                  type="button"
                  key={opt.value}
                  onClick={() => setCarSize(opt.value)}
                  className={`rounded-2xl border p-3.5 text-left transition ${
                    carSize === opt.value
                      ? 'border-sky-500 bg-sky-50/70 ring-2 ring-sky-500/20'
                      : 'border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <p className="text-sm font-bold text-slate-900">{opt.label}</p>
                  <p className="mt-0.5 text-[11px] text-slate-500">ตัวอย่าง: {opt.examples}</p>
                </button>
              ))}
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-700">
                  ทะเบียนรถ *
                </label>
                <input
                  type="text"
                  required
                  value={licensePlate}
                  onChange={(e) => setLicensePlate(e.target.value)}
                  placeholder="เช่น 1กข 4589 กทม"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-sky-500 focus:bg-white focus:ring-2 focus:ring-sky-500/20"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-700">
                  ยี่ห้อ / รุ่นรถ *
                </label>
                <input
                  type="text"
                  required
                  value={carModel}
                  onChange={(e) => setCarModel(e.target.value)}
                  placeholder="เช่น Honda Civic สีขาว"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-sky-500 focus:bg-white focus:ring-2 focus:ring-sky-500/20"
                />
              </div>
            </div>

            {profile && (
              <label className="mt-3 inline-flex cursor-pointer items-center gap-2 text-xs text-slate-600">
                <input
                  type="checkbox"
                  checked={saveVehicle}
                  onChange={(e) => setSaveVehicle(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-sky-600 focus:ring-sky-500"
                />
                บันทึกรถคันนี้ไว้ในโปรไฟล์สำหรับจองครั้งถัดไป
              </label>
            )}
          </div>

          {/* Step 3: Date & Slot */}
          <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs">
            <div className="mb-4 flex items-center gap-2.5">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-sky-600 text-xs font-bold text-white">
                3
              </span>
              <h2 className="text-lg font-bold text-slate-900">เลือกวันที่และรอบเวลา</h2>
            </div>

            <div className="grid gap-5 sm:grid-cols-12">
              <div className="sm:col-span-5">
                <label className="mb-1.5 block text-sm font-medium text-slate-700">
                  วันที่เข้ารับบริการ
                </label>
                <div className="relative">
                  <Calendar className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="date"
                    min={getTodayIsoDate()}
                    value={bookingDate}
                    onChange={(e) => {
                      setBookingDate(e.target.value);
                      setTimeSlot('');
                    }}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pr-3.5 pl-10 text-sm outline-none focus:border-sky-500 focus:bg-white focus:ring-2 focus:ring-sky-500/20"
                  />
                </div>
                <p className="mt-1.5 text-xs text-slate-500">{formatThaiDate(bookingDate)}</p>
              </div>

              <div className="sm:col-span-7">
                <div className="mb-1.5 flex items-center justify-between">
                  <label className="text-sm font-medium text-slate-700">
                    เลือกรอบเวลา ({settings?.max_bays_per_slot || 2} ช่องต่อรอบ)
                  </label>
                  {loadingSlots && (
                    <span className="text-xs text-slate-400">กำลังอัปเดตคิว...</span>
                  )}
                </div>

                {isClosedDay ? (
                  <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
                    ร้านปิดให้บริการในวันที่เลือก กรุณาเลือกวันอื่น
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                    {allSlots.map((slot) => {
                      const booked = slotCounts.get(slot) || 0;
                      const maxBays = settings?.max_bays_per_slot || 2;
                      const remaining = Math.max(0, maxBays - booked);
                      const past = isSlotPast(slot);
                      const disabled = remaining === 0 || past;
                      const selected = timeSlot === slot;

                      return (
                        <button
                          type="button"
                          key={slot}
                          disabled={disabled}
                          onClick={() => setTimeSlot(slot)}
                          className={`rounded-xl border px-3 py-2.5 text-center transition ${
                            disabled
                              ? 'cursor-not-allowed border-slate-100 bg-slate-100 text-slate-400'
                              : selected
                                ? 'border-sky-600 bg-sky-600 text-white shadow-sm'
                                : 'border-slate-200 bg-white text-slate-800 hover:border-sky-400'
                          }`}
                        >
                          <span className="block text-sm font-bold">{slot} น.</span>
                          <span
                            className={`block text-[11px] ${
                              disabled
                                ? 'text-slate-400'
                                : selected
                                  ? 'text-sky-100'
                                  : 'text-emerald-600'
                            }`}
                          >
                            {past
                              ? 'ผ่านเวลาแล้ว'
                              : remaining === 0
                                ? 'เต็มแล้ว'
                                : `ว่าง ${remaining}/${maxBays}`}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Step 4: Contact & Notes */}
          <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs">
            <div className="mb-4 flex items-center gap-2.5">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-sky-600 text-xs font-bold text-white">
                4
              </span>
              <h2 className="text-lg font-bold text-slate-900">ข้อมูลติดต่อ & หมายเหตุเพิ่มเติม</h2>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-700">
                  ชื่อผู้ติดต่อ *
                </label>
                <input
                  type="text"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="ชื่อ-นามสกุล"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-sky-500 focus:bg-white focus:ring-2 focus:ring-sky-500/20"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-700">
                  เบอร์โทรศัพท์ติดต่อ *
                </label>
                <input
                  type="tel"
                  required
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="08X-XXX-XXXX"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-sky-500 focus:bg-white focus:ring-2 focus:ring-sky-500/20"
                />
              </div>
            </div>

            <div className="mt-4">
              <label className="mb-1.5 block text-sm font-medium text-slate-700">
                หมายเหตุถึงช่าง (ไม่บังคับ)
              </label>
              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="เช่น ระวังฟิล์มกระจกหน้าเพิ่งติดมา หรือเน้นคราบยางมะตอยด้านข้าง"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-sky-500 focus:bg-white focus:ring-2 focus:ring-sky-500/20"
              />
            </div>
          </div>
        </div>

        {/* Right column: Summary sticky card */}
        <div className="lg:col-span-4">
          <div className="sticky top-24 rounded-3xl border border-slate-200 bg-white p-6 shadow-md shadow-slate-200/50">
            <div className="flex items-center gap-2 border-b border-slate-100 pb-4">
              <Sparkles className="h-5 w-5 text-sky-600" />
              <h3 className="text-lg font-bold text-slate-900">สรุปรายการจองคิว</h3>
            </div>

            <div className="mt-4 space-y-3 text-sm">
              <div className="flex justify-between gap-2">
                <span className="text-slate-500">แพ็กเกจ</span>
                <span className="text-right font-semibold text-slate-900">
                  {selectedService?.name || '-'}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-slate-500">ขนาดรถ</span>
                <span className="font-semibold text-slate-900">Size {carSize}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-slate-500">ทะเบียน / รุ่น</span>
                <span className="text-right font-semibold text-slate-900">
                  {licensePlate || '-'} {carModel ? `(${carModel})` : ''}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-slate-500">วันที่นัดหมาย</span>
                <span className="font-semibold text-slate-900">
                  {formatThaiDate(bookingDate)}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-slate-500">เวลา</span>
                <span className="font-semibold text-slate-900">
                  {timeSlot ? `${timeSlot} น.` : 'ยังไม่ได้เลือก'}
                </span>
              </div>
            </div>

            <div className="mt-5 flex items-baseline justify-between border-t border-slate-100 pt-4">
              <span className="text-sm font-semibold text-slate-700">ยอดค่าบริการ</span>
              <span className="text-2xl font-extrabold text-sky-600">
                {formatCurrency(computedPrice)}
              </span>
            </div>
            <p className="mt-1 text-right text-[11px] text-slate-400">
              ชำระเงินที่หน้าร้านหลังบริการเสร็จสิ้น
            </p>

            <button
              type="submit"
              disabled={submitting || isClosedDay}
              className="mt-6 w-full rounded-2xl bg-sky-600 py-3.5 text-sm font-bold text-white shadow-md shadow-sky-600/25 transition hover:bg-sky-700 disabled:opacity-50"
            >
              {!profile
                ? 'เข้าสู่ระบบเพื่อยืนยันการจอง'
                : submitting
                  ? 'กำลังบันทึกการจอง...'
                  : 'ยืนยันการจองคิว'}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
