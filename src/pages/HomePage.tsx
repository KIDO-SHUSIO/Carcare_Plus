import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CalendarCheck,
  Car,
  CheckCircle2,
  Clock,
  Shield,
  Sparkles,
  Wrench,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import {
  CAR_SIZE_OPTIONS,
  SERVICE_CATEGORY_LABELS,
  formatCurrency,
  getServicePriceBySize,
} from '../lib/constants';
import { carcareService } from '../services/carcareService';
import type { CarSize, ServiceCategory, ServicePackage, ShopSettings } from '../types/database';

export function HomePage() {
  const { profile, isAdmin } = useAuth();
  const [services, setServices] = useState<ServicePackage[]>([]);
  const [settings, setSettings] = useState<ShopSettings | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<'all' | ServiceCategory>('all');
  const [previewSize, setPreviewSize] = useState<CarSize>('M');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    async function load() {
      try {
        const [srvList, shopCfg] = await Promise.all([
          carcareService.getServices(),
          carcareService.getShopSettings(),
        ]);
        if (mounted) {
          setServices(srvList);
          setSettings(shopCfg);
        }
      } catch (err) {
        console.error(err);
      } finally {
        if (mounted) setLoading(false);
      }
    }
    load();
    return () => {
      mounted = false;
    };
  }, []);

  const filteredServices =
    selectedCategory === 'all'
      ? services
      : services.filter((s) => s.category === selectedCategory);

  return (
    <div className="pb-16">
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-br from-slate-900 via-slate-900 to-sky-950 text-white">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(14,165,233,0.22),transparent_55%)]" />
        <div className="relative mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
          <div className="grid items-center gap-10 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-sky-400/30 bg-sky-500/10 px-3.5 py-1.5 text-xs font-semibold text-sky-300">
                <Sparkles className="h-3.5 w-3.5" />
                {settings?.shop_name || 'CarCare+ Studio'} • จองคิวออนไลน์ 24 ชม.
              </div>
              <h1 className="text-3xl leading-tight font-extrabold tracking-tight sm:text-5xl">
                ดูแลรถคันโปรดของคุณ
                <span className="mt-1 block text-sky-400">จองคิวออนไลน์ ไม่ต้องรอหน้าร้าน</span>
              </h1>
              <p className="mt-4 max-w-2xl text-base leading-relaxed text-slate-300 sm:text-lg">
                เลือกแพ็กเกจบริการที่ต้องการ ตรวจสอบรอบเวลาว่างแบบเรียลไทม์
                และติดตามสถานะการล้างรถได้ทันทีจากมือถือหรือคอมพิวเตอร์
              </p>

              <div className="mt-8 flex flex-wrap gap-3">
                <Link
                  to="/book"
                  className="inline-flex items-center gap-2 rounded-2xl bg-sky-500 px-6 py-3.5 text-sm font-bold text-white shadow-lg shadow-sky-500/25 transition hover:bg-sky-400"
                >
                  <CalendarCheck className="h-4 w-4" />
                  จองคิวล้างรถเลย
                  <ArrowRight className="h-4 w-4" />
                </Link>
                {profile ? (
                  <Link
                    to={isAdmin ? '/admin' : '/my-bookings'}
                    className="inline-flex items-center gap-2 rounded-2xl border border-white/20 bg-white/10 px-6 py-3.5 text-sm font-semibold text-white backdrop-blur transition hover:bg-white/20"
                  >
                    {isAdmin ? 'ไปหน้าจัดการร้าน (Admin)' : 'เช็กสถานะคิวของฉัน'}
                  </Link>
                ) : (
                  <Link
                    to="/register"
                    className="inline-flex items-center gap-2 rounded-2xl border border-white/20 bg-white/10 px-6 py-3.5 text-sm font-semibold text-white backdrop-blur transition hover:bg-white/20"
                  >
                    สมัครสมาชิกฟรี
                  </Link>
                )}
              </div>
            </div>

            <div className="lg:col-span-5">
              <div className="rounded-3xl border border-white/10 bg-white/5 p-6 backdrop-blur-md">
                <h2 className="text-sm font-semibold tracking-wide text-sky-300 uppercase">
                  ข้อมูลบริการร้านวันนี้
                </h2>
                <div className="mt-4 space-y-3.5">
                  <div className="flex items-center gap-3 rounded-2xl bg-white/5 p-3.5">
                    <Clock className="h-5 w-5 shrink-0 text-sky-400" />
                    <div>
                      <p className="text-xs text-slate-400">เวลาเปิดให้บริการ</p>
                      <p className="text-sm font-semibold text-white">
                        ทุกวัน {settings?.open_time || '09:00'} – {settings?.close_time || '18:00'} น.
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 rounded-2xl bg-white/5 p-3.5">
                    <Car className="h-5 w-5 shrink-0 text-emerald-400" />
                    <div>
                      <p className="text-xs text-slate-400">ช่องบริการ (Bays)</p>
                      <p className="text-sm font-semibold text-white">
                        รองรับพร้อมกัน {settings?.max_bays_per_slot || 2} คัน / รอบเวลา
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 rounded-2xl bg-white/5 p-3.5">
                    <Shield className="h-5 w-5 shrink-0 text-amber-400" />
                    <div>
                      <p className="text-xs text-slate-400">มาตรฐานน้ำยา & อุปกรณ์</p>
                      <p className="text-sm font-semibold text-white">
                        โฟม pH Neutral + ผ้าไมโครไฟเบอร์แยกคัน
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Services Section */}
      <section className="mx-auto max-w-7xl px-4 pt-12 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-6 md:flex-row md:items-end">
          <div>
            <span className="inline-flex items-center gap-1.5 text-xs font-bold tracking-wider text-sky-600 uppercase">
              <Wrench className="h-3.5 w-3.5" />
              แพ็กเกจบริการ
            </span>
            <h2 className="mt-1 text-2xl font-bold text-slate-900 sm:text-3xl">
              เลือกแพ็กเกจและเช็กราคาตามขนาดรถ
            </h2>
          </div>

          {/* Car Size Selector */}
          <div className="flex flex-wrap items-center gap-1.5 rounded-2xl border border-slate-200 bg-white p-1.5 shadow-xs">
            <span className="px-2.5 text-xs font-semibold text-slate-500">ขนาดรถ:</span>
            {CAR_SIZE_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                onClick={() => setPreviewSize(opt.value)}
                className={`rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                  previewSize === opt.value
                    ? 'bg-sky-600 text-white shadow-xs'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                {opt.shortLabel}
              </button>
            ))}
          </div>
        </div>

        {/* Category filter */}
        <div className="mt-6 flex flex-wrap gap-2">
          <button
            onClick={() => setSelectedCategory('all')}
            className={`rounded-full px-4 py-1.5 text-xs font-semibold transition ${
              selectedCategory === 'all'
                ? 'bg-slate-900 text-white'
                : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-100'
            }`}
          >
            ทั้งหมด ({services.length})
          </button>
          {(Object.keys(SERVICE_CATEGORY_LABELS) as ServiceCategory[]).map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`rounded-full px-4 py-1.5 text-xs font-semibold transition ${
                selectedCategory === cat
                  ? 'bg-slate-900 text-white'
                  : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-100'
              }`}
            >
              {SERVICE_CATEGORY_LABELS[cat]}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="h-64 animate-pulse rounded-3xl border border-slate-200 bg-white p-6"
              />
            ))}
          </div>
        ) : (
          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {filteredServices.map((srv) => {
              const price = getServicePriceBySize(srv, previewSize);
              return (
                <div
                  key={srv.id}
                  className="flex flex-col justify-between rounded-3xl border border-slate-200 bg-white p-6 shadow-xs transition hover:-translate-y-0.5 hover:border-sky-300 hover:shadow-md"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="rounded-full bg-sky-50 px-3 py-1 text-[11px] font-semibold text-sky-700">
                        {SERVICE_CATEGORY_LABELS[srv.category]}
                      </span>
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-500">
                        <Clock className="h-3.5 w-3.5" />
                        ~{srv.duration_minutes} นาที
                      </span>
                    </div>

                    <h3 className="mt-4 text-lg font-bold text-slate-900">{srv.name}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-slate-600">
                      {srv.description}
                    </p>
                  </div>

                  <div className="mt-6 border-t border-slate-100 pt-4">
                    <div className="flex items-end justify-between">
                      <div>
                        <span className="block text-[11px] font-medium text-slate-400">
                          ราคาสำหรับ Size {previewSize}
                        </span>
                        <span className="text-2xl font-extrabold text-slate-900">
                          {formatCurrency(price)}
                        </span>
                      </div>

                      <Link
                        to={`/book?service=${srv.id}&size=${previewSize}`}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-sky-600 px-4 py-2.5 text-xs font-bold text-white shadow-xs transition hover:bg-sky-700"
                      >
                        จองแพ็กเกจนี้
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* How it works */}
        <div className="mt-16 rounded-3xl border border-slate-200 bg-white p-8">
          <h3 className="text-center text-xl font-bold text-slate-900">
            ขั้นตอนการจองคิวออนไลน์ง่ายๆ ใน 3 ขั้นตอน
          </h3>
          <div className="mt-8 grid gap-6 md:grid-cols-3">
            {[
              {
                step: '1',
                title: 'เลือกบริการและขนาดรถ',
                desc: 'เลือกแพ็กเกจที่ต้องการ ระบบคำนวณราคาตามขนาดรถ S / M / L / XL ให้อัตโนมัติ',
              },
              {
                step: '2',
                title: 'เลือกวันและรอบเวลาว่าง',
                desc: 'เช็กจำนวนช่องว่างของแต่ละรอบเวลาแบบเรียลไทม์ จองแล้วได้รหัสคิวทันที',
              },
              {
                step: '3',
                title: 'นำรถเข้าบริการ & ติดตามสถานะ',
                desc: 'เช็กสถานะสดๆ จากหน้า "คิวของฉัน" ตั้งแต่รอยืนยัน กำลังล้าง จนเสร็จพร้อมรับรถ',
              },
            ].map((item) => (
              <div key={item.step} className="flex gap-4 rounded-2xl bg-slate-50 p-5">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-sky-600 text-sm font-bold text-white">
                  {item.step}
                </div>
                <div>
                  <h4 className="font-bold text-slate-900">{item.title}</h4>
                  <p className="mt-1 text-sm text-slate-600">{item.desc}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-center gap-4 text-xs text-slate-500">
            <span className="inline-flex items-center gap-1">
              <CheckCircle2 className="h-4 w-4 text-emerald-500" />
              ยกเลิกหรือเปลี่ยนคิวได้ฟรีล่วงหน้า
            </span>
            <span className="inline-flex items-center gap-1">
              <CheckCircle2 className="h-4 w-4 text-emerald-500" />
              บันทึกรถหลายคันในบัญชีเดียว
            </span>
            <span className="inline-flex items-center gap-1">
              <CheckCircle2 className="h-4 w-4 text-emerald-500" />
              รองรับทั้งบนเว็บและแอปมือถือ
            </span>
          </div>
        </div>
      </section>
    </div>
  );
}
