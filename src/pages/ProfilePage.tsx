import { useCallback, useEffect, useState } from 'react';
import { Car, CheckCircle2, Plus, Save, Trash2, User } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { CAR_SIZE_OPTIONS } from '../lib/constants';
import { carcareService } from '../services/carcareService';
import type { CarSize, Vehicle } from '../types/database';

export function ProfilePage() {
  const { profile, refreshProfile } = useAuth();
  const [fullName, setFullName] = useState(profile?.full_name || '');
  const [phone, setPhone] = useState(profile?.phone || '');
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileSaved, setProfileSaved] = useState(false);

  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [plate, setPlate] = useState('');
  const [model, setModel] = useState('');
  const [color, setColor] = useState('');
  const [carSize, setCarSize] = useState<CarSize>('M');
  const [addingVehicle, setAddingVehicle] = useState(false);

  const loadVehicles = useCallback(async () => {
    if (!profile) return;
    const list = await carcareService.getVehicles(profile.id);
    setVehicles(list);
  }, [profile]);

  useEffect(() => {
    if (profile) {
      setFullName(profile.full_name);
      setPhone(profile.phone);
      loadVehicles();
    }
  }, [profile, loadVehicles]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) return;
    setSavingProfile(true);
    setProfileSaved(false);
    try {
      await carcareService.updateProfile(profile.id, {
        full_name: fullName,
        phone,
      });
      await refreshProfile();
      setProfileSaved(true);
    } catch (err) {
      alert(err instanceof Error ? err.message : 'บันทึกไม่สำเร็จ');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleAddVehicle = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) return;
    setAddingVehicle(true);
    try {
      await carcareService.addVehicle({
        user_id: profile.id,
        license_plate: plate.trim(),
        brand_model: model.trim(),
        color: color.trim(),
        car_size: carSize,
      });
      setPlate('');
      setModel('');
      setColor('');
      await loadVehicles();
    } catch (err) {
      alert(err instanceof Error ? err.message : 'เพิ่มรถไม่สำเร็จ');
    } finally {
      setAddingVehicle(false);
    }
  };

  const handleDeleteVehicle = async (id: string) => {
    await carcareService.deleteVehicle(id);
    await loadVehicles();
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8">
      <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">โปรไฟล์ & รถของฉัน</h1>
      <p className="mt-1 text-sm text-slate-500">
        จัดการข้อมูลติดต่อและบันทึกรถของคุณเพื่อให้จองคิวครั้งถัดไปได้รวดเร็ว
      </p>

      <div className="mt-8 grid gap-8 md:grid-cols-12">
        {/* Profile Card */}
        <div className="md:col-span-5">
          <form
            onSubmit={handleSaveProfile}
            className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs"
          >
            <div className="mb-4 flex items-center gap-2">
              <User className="h-5 w-5 text-sky-600" />
              <h2 className="text-lg font-bold text-slate-900">ข้อมูลส่วนตัว</h2>
            </div>

            <div className="space-y-4">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-500">
                  อีเมล
                </label>
                <input
                  type="text"
                  disabled
                  value={profile?.email || ''}
                  className="w-full rounded-xl border border-slate-200 bg-slate-100 px-3.5 py-2.5 text-sm text-slate-500"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  ชื่อ-นามสกุล
                </label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-sky-500 focus:bg-white"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  เบอร์โทรศัพท์
                </label>
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-sky-500 focus:bg-white"
                />
              </div>

              {profileSaved && (
                <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-600">
                  <CheckCircle2 className="h-4 w-4" />
                  บันทึกข้อมูลเรียบร้อยแล้ว
                </p>
              )}

              <button
                type="submit"
                disabled={savingProfile}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-sky-600 py-2.5 text-sm font-bold text-white hover:bg-sky-700 disabled:opacity-60"
              >
                <Save className="h-4 w-4" />
                {savingProfile ? 'กำลังบันทึก...' : 'บันทึกโปรไฟล์'}
              </button>
            </div>
          </form>
        </div>

        {/* Vehicles Card */}
        <div className="md:col-span-7">
          <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs">
            <div className="mb-4 flex items-center gap-2">
              <Car className="h-5 w-5 text-sky-600" />
              <h2 className="text-lg font-bold text-slate-900">รถที่บันทึกไว้</h2>
            </div>

            {vehicles.length === 0 ? (
              <p className="rounded-2xl bg-slate-50 p-4 text-center text-sm text-slate-500">
                ยังไม่มีรถที่บันทึกไว้ เพิ่มรถด้านล่างได้เลย
              </p>
            ) : (
              <div className="space-y-2.5">
                {vehicles.map((v) => (
                  <div
                    key={v.id}
                    className="flex items-center justify-between rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3"
                  >
                    <div>
                      <p className="font-bold text-slate-900">
                        {v.brand_model}{' '}
                        <span className="ml-1 rounded-md bg-sky-100 px-2 py-0.5 text-xs font-bold text-sky-700">
                          Size {v.car_size}
                        </span>
                      </p>
                      <p className="text-xs text-slate-500">
                        ทะเบียน: {v.license_plate} {v.color ? `• สี${v.color}` : ''}
                      </p>
                    </div>
                    <button
                      onClick={() => handleDeleteVehicle(v.id)}
                      className="rounded-lg p-2 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
                      title="ลบรถ"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            <form
              onSubmit={handleAddVehicle}
              className="mt-6 border-t border-slate-100 pt-5"
            >
              <h3 className="mb-3 text-sm font-bold text-slate-800">เพิ่มรถคันใหม่</h3>
              <div className="grid gap-3 sm:grid-cols-2">
                <input
                  type="text"
                  required
                  value={plate}
                  onChange={(e) => setPlate(e.target.value)}
                  placeholder="ทะเบียนรถ (เช่น 1กข 4589)"
                  className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none focus:border-sky-500 focus:bg-white"
                />
                <input
                  type="text"
                  required
                  value={model}
                  onChange={(e) => setModel(e.target.value)}
                  placeholder="ยี่ห้อ / รุ่น (เช่น Honda Civic)"
                  className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none focus:border-sky-500 focus:bg-white"
                />
                <input
                  type="text"
                  value={color}
                  onChange={(e) => setColor(e.target.value)}
                  placeholder="สีรถ (ไม่บังคับ)"
                  className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none focus:border-sky-500 focus:bg-white"
                />
                <select
                  value={carSize}
                  onChange={(e) => setCarSize(e.target.value as CarSize)}
                  className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none focus:border-sky-500 focus:bg-white"
                >
                  {CAR_SIZE_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
              <button
                type="submit"
                disabled={addingVehicle}
                className="mt-3 inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-bold text-white hover:bg-slate-800 disabled:opacity-60"
              >
                <Plus className="h-4 w-4" />
                {addingVehicle ? 'กำลังเพิ่ม...' : 'เพิ่มรถ'}
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
