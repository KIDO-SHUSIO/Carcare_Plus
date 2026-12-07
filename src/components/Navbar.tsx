import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  CalendarPlus,
  Car,
  ClipboardList,
  Database,
  LayoutDashboard,
  LogIn,
  LogOut,
  Menu,
  ShieldCheck,
  Sparkles,
  User,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { isSupabaseConfigured } from '../lib/supabase';

export function Navbar() {
  const { profile, isAdmin, signOut } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLogout = async () => {
    await signOut();
    setMobileOpen(false);
    navigate('/');
  };

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-sm font-medium transition ${
      isActive
        ? 'bg-sky-50 text-sky-700'
        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
    }`;

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/90 backdrop-blur-md">
      {!isSupabaseConfigured && (
        <div className="bg-slate-900 px-4 py-1.5 text-center text-xs text-slate-200">
          <span className="inline-flex items-center gap-1.5">
            <Database className="h-3.5 w-3.5 text-sky-400" />
            <span>
              โหมดทดลอง (Demo Mode): ข้อมูลบันทึกในเบราว์เซอร์ — เชื่อมต่อ{' '}
              <strong className="text-sky-300">Supabase</strong> ได้ทันทีโดยเพิ่ม{' '}
              <code className="rounded bg-slate-800 px-1 py-0.5 text-[11px]">.env</code>
            </span>
          </span>
        </div>
      )}

      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6 lg:px-8">
        <Link to="/" className="flex items-center gap-2.5" onClick={() => setMobileOpen(false)}>
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-sky-500 to-blue-700 text-white shadow-sm shadow-sky-500/20">
            <Sparkles className="h-5 w-5" />
          </div>
          <div>
            <span className="block text-lg font-bold tracking-tight text-slate-900">
              CarCare<span className="text-sky-600">+</span>
            </span>
            <span className="block text-[11px] font-medium text-slate-500">
              ระบบจองคิวร้านคาร์แคร์ออนไลน์
            </span>
          </div>
        </Link>

        {/* Desktop navigation */}
        <nav className="hidden items-center gap-1.5 md:flex">
          <NavLink to="/" end className={navLinkClass}>
            <Car className="h-4 w-4" />
            บริการ & หน้าแรก
          </NavLink>
          <NavLink to="/book" className={navLinkClass}>
            <CalendarPlus className="h-4 w-4" />
            จองคิวล้างรถ
          </NavLink>
          {profile && (
            <NavLink to="/my-bookings" className={navLinkClass}>
              <ClipboardList className="h-4 w-4" />
              คิวของฉัน
            </NavLink>
          )}
          {isAdmin && (
            <NavLink to="/admin" className={navLinkClass}>
              <LayoutDashboard className="h-4 w-4" />
              จัดการร้าน (Admin)
            </NavLink>
          )}
        </nav>

        {/* Desktop auth actions */}
        <div className="hidden items-center gap-3 md:flex">
          {profile ? (
            <>
              <Link
                to="/profile"
                className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-sm transition hover:border-sky-300 hover:bg-sky-50/50"
              >
                {isAdmin ? (
                  <ShieldCheck className="h-4 w-4 text-sky-600" />
                ) : (
                  <User className="h-4 w-4 text-slate-600" />
                )}
                <div className="text-left leading-tight">
                  <span className="block font-semibold text-slate-800">{profile.full_name}</span>
                  <span className="block text-[11px] text-slate-500">
                    {isAdmin ? 'ผู้ดูแลระบบ (Admin)' : 'สมาชิกทั่วไป'}
                  </span>
                </div>
              </Link>
              <button
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2 text-sm font-medium text-slate-600 transition hover:bg-rose-50 hover:text-rose-600"
              >
                <LogOut className="h-4 w-4" />
                ออกจากระบบ
              </button>
            </>
          ) : (
            <>
              <Link
                to="/login"
                className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-100"
              >
                <LogIn className="h-4 w-4" />
                เข้าสู่ระบบ
              </Link>
              <Link
                to="/register"
                className="inline-flex items-center gap-1.5 rounded-xl bg-sky-600 px-4 py-2 text-sm font-semibold text-white shadow-sm shadow-sky-600/20 transition hover:bg-sky-700"
              >
                สมัครสมาชิก
              </Link>
            </>
          )}
        </div>

        {/* Mobile menu button */}
        <button
          onClick={() => setMobileOpen((prev) => !prev)}
          className="inline-flex items-center justify-center rounded-xl border border-slate-200 p-2 text-slate-700 md:hidden"
          aria-label="Toggle menu"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="border-t border-slate-200 bg-white px-4 py-4 md:hidden">
          <div className="flex flex-col gap-1.5">
            <NavLink to="/" end className={navLinkClass} onClick={() => setMobileOpen(false)}>
              <Car className="h-4 w-4" />
              บริการ & หน้าแรก
            </NavLink>
            <NavLink to="/book" className={navLinkClass} onClick={() => setMobileOpen(false)}>
              <CalendarPlus className="h-4 w-4" />
              จองคิวล้างรถ
            </NavLink>
            {profile && (
              <NavLink
                to="/my-bookings"
                className={navLinkClass}
                onClick={() => setMobileOpen(false)}
              >
                <ClipboardList className="h-4 w-4" />
                คิวของฉัน
              </NavLink>
            )}
            {profile && (
              <NavLink
                to="/profile"
                className={navLinkClass}
                onClick={() => setMobileOpen(false)}
              >
                <User className="h-4 w-4" />
                โปรไฟล์ & รถของฉัน
              </NavLink>
            )}
            {isAdmin && (
              <NavLink
                to="/admin"
                className={navLinkClass}
                onClick={() => setMobileOpen(false)}
              >
                <LayoutDashboard className="h-4 w-4" />
                จัดการร้าน (Admin)
              </NavLink>
            )}
          </div>

          <div className="mt-4 border-t border-slate-100 pt-4">
            {profile ? (
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-semibold text-slate-900">{profile.full_name}</p>
                  <p className="text-xs text-slate-500">{profile.email}</p>
                </div>
                <button
                  onClick={handleLogout}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-600"
                >
                  <LogOut className="h-4 w-4" />
                  ออกจากระบบ
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                <Link
                  to="/login"
                  onClick={() => setMobileOpen(false)}
                  className="rounded-xl border border-slate-200 py-2.5 text-center text-sm font-semibold text-slate-700"
                >
                  เข้าสู่ระบบ
                </Link>
                <Link
                  to="/register"
                  onClick={() => setMobileOpen(false)}
                  className="rounded-xl bg-sky-600 py-2.5 text-center text-sm font-semibold text-white"
                >
                  สมัครสมาชิก
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
