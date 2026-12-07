import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Calendar,
  CalendarPlus,
  Car,
  Clock,
  Info,
  MapPin,
  RefreshCw,
  Ticket,
  XCircle,
} from 'lucide-react';
import { StatusBadge } from '../components/StatusBadge';
import { useAuth } from '../context/AuthContext';
import { BOOKING_STATUS_META, formatCurrency, formatThaiDate } from '../lib/constants';
import { carcareService } from '../services/carcareService';
import type { Booking, BookingStatus } from '../types/database';

const PROGRESS_STEPS: { key: BookingStatus; label: string }[] = [
  { key: 'pending', label: 'รอยืนยัน' },
  { key: 'confirmed', label: 'ยืนยันแล้ว' },
  { key: 'in_progress', label: 'กำลังล้าง' },
  { key: 'completed', label: 'เสร็จสิ้น' },
];

export function MyBookingsPage() {
  const { profile } = useAuth();
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [filter, setFilter] = useState<'active' | 'all'>('active');
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const loadBookings = useCallback(async () => {
    if (!profile) return;
    try {
      const data = await carcareService.getMyBookings(profile.id);
      setBookings(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [profile]);

  useEffect(() => {
    loadBookings();
    const unsub = carcareService.subscribeBookings(() => {
      loadBookings();
    });
    return unsub;
  }, [loadBookings]);

  const handleCancel = async (booking: Booking) => {
    const confirmed = window.confirm(
      `ยืนยันการยกเลิกคิว ${booking.queue_code} (${booking.booking_date} ${booking.time_slot} น.)?`
    );
    if (!confirmed) return;

    setUpdatingId(booking.id);
    try {
      await carcareService.updateBooking(booking.id, { status: 'cancelled' });
      await loadBookings();
    } catch (err) {
      alert(err instanceof Error ? err.message : 'ไม่สามารถยกเลิกคิวได้');
    } finally {
      setUpdatingId(null);
    }
  };

  const visibleBookings =
    filter === 'active'
      ? bookings.filter((b) => ['pending', 'confirmed', 'in_progress'].includes(b.status))
      : bookings;

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-6 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">คิวของฉัน</h1>
          <p className="mt-1 text-sm text-slate-500">
            ติดตามสถานะการล้างรถแบบเรียลไทม์และดูประวัติการใช้บริการ
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={loadBookings}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            รีเฟรช
          </button>
          <Link
            to="/book"
            className="inline-flex items-center gap-1.5 rounded-xl bg-sky-600 px-4 py-2 text-xs font-bold text-white shadow-xs hover:bg-sky-700"
          >
            <CalendarPlus className="h-4 w-4" />
            จองคิวใหม่
          </Link>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="mt-6 flex gap-2">
        <button
          onClick={() => setFilter('active')}
          className={`rounded-full px-4 py-1.5 text-xs font-semibold transition ${
            filter === 'active'
              ? 'bg-slate-900 text-white'
              : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-100'
          }`}
        >
          คิวที่กำลังดำเนินการ (
          {bookings.filter((b) => ['pending', 'confirmed', 'in_progress'].includes(b.status)).length})
        </button>
        <button
          onClick={() => setFilter('all')}
          className={`rounded-full px-4 py-1.5 text-xs font-semibold transition ${
            filter === 'all'
              ? 'bg-slate-900 text-white'
              : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-100'
          }`}
        >
          ประวัติทั้งหมด ({bookings.length})
        </button>
      </div>

      {loading ? (
        <div className="mt-8 space-y-4">
          {[1, 2].map((i) => (
            <div key={i} className="h-48 animate-pulse rounded-3xl bg-white p-6" />
          ))}
        </div>
      ) : visibleBookings.length === 0 ? (
        <div className="mt-10 rounded-3xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <Ticket className="mx-auto h-10 w-10 text-slate-300" />
          <h3 className="mt-3 text-base font-bold text-slate-800">
            {filter === 'active' ? 'ยังไม่มีคิวที่กำลังดำเนินการ' : 'ยังไม่มีประวัติการจอง'}
          </h3>
          <p className="mt-1 text-sm text-slate-500">
            เริ่มต้นจองคิวล้างรถออนไลน์ได้ตลอด 24 ชั่วโมง
          </p>
          <Link
            to="/book"
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-sky-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-sky-700"
          >
            <CalendarPlus className="h-4 w-4" />
            จองคิวล้างรถเลย
          </Link>
        </div>
      ) : (
        <div className="mt-6 space-y-5">
          {visibleBookings.map((booking) => {
            const currentStepIdx = PROGRESS_STEPS.findIndex(
              (s) => s.key === booking.status
            );
            const canCancel = ['pending', 'confirmed'].includes(booking.status);

            return (
              <div
                key={booking.id}
                className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs"
              >
                <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-2.5 py-1 text-xs font-bold text-white">
                        <Ticket className="h-3.5 w-3.5 text-sky-400" />
                        {booking.queue_code}
                      </span>
                      <StatusBadge status={booking.status} />
                      {booking.bay_number && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-700">
                          <MapPin className="h-3 w-3" />
                          ช่องล้าง (Bay) {booking.bay_number}
                        </span>
                      )}
                    </div>
                    <h3 className="mt-2.5 text-lg font-bold text-slate-900">
                      {booking.service?.name || 'บริการคาร์แคร์'}
                    </h3>
                    <p className="text-xs text-slate-500">
                      {BOOKING_STATUS_META[booking.status].description}
                    </p>
                  </div>

                  <div className="text-right">
                    <span className="block text-xs text-slate-400">ค่าบริการ</span>
                    <span className="text-xl font-extrabold text-sky-600">
                      {formatCurrency(booking.price)}
                    </span>
                  </div>
                </div>

                {/* Progress stepper */}
                {booking.status !== 'cancelled' && (
                  <div className="my-5 grid grid-cols-4 gap-2">
                    {PROGRESS_STEPS.map((step, idx) => {
                      const reached = currentStepIdx >= idx;
                      return (
                        <div key={step.key} className="text-center">
                          <div
                            className={`h-2 rounded-full transition ${
                              reached ? 'bg-sky-500' : 'bg-slate-200'
                            }`}
                          />
                          <span
                            className={`mt-1.5 block text-[11px] font-semibold ${
                              reached ? 'text-sky-700' : 'text-slate-400'
                            }`}
                          >
                            {step.label}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}

                <div className="grid gap-3 rounded-2xl bg-slate-50 p-4 text-sm sm:grid-cols-3">
                  <div className="flex items-center gap-2 text-slate-700">
                    <Calendar className="h-4 w-4 text-slate-400" />
                    <span>{formatThaiDate(booking.booking_date)}</span>
                  </div>
                  <div className="flex items-center gap-2 text-slate-700">
                    <Clock className="h-4 w-4 text-slate-400" />
                    <span>เวลา {booking.time_slot} น.</span>
                  </div>
                  <div className="flex items-center gap-2 text-slate-700">
                    <Car className="h-4 w-4 text-slate-400" />
                    <span>
                      {booking.car_model} ({booking.license_plate}) • {booking.car_size}
                    </span>
                  </div>
                </div>

                {booking.admin_note && (
                  <div className="mt-3 flex items-start gap-2 rounded-xl border border-sky-100 bg-sky-50/70 px-3.5 py-2.5 text-xs text-sky-900">
                    <Info className="mt-0.5 h-4 w-4 shrink-0 text-sky-600" />
                    <span>
                      <strong>ข้อความจากร้าน:</strong> {booking.admin_note}
                    </span>
                  </div>
                )}

                {canCancel && (
                  <div className="mt-4 flex justify-end">
                    <button
                      onClick={() => handleCancel(booking)}
                      disabled={updatingId === booking.id}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 px-3.5 py-2 text-xs font-semibold text-rose-600 transition hover:bg-rose-50 disabled:opacity-50"
                    >
                      <XCircle className="h-4 w-4" />
                      {updatingId === booking.id ? 'กำลังยกเลิก...' : 'ยกเลิกการจอง'}
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
