import { getTodayIsoDate } from '../lib/constants';
import type {
  Booking,
  BookingStatus,
  CarSize,
  Profile,
  ServicePackage,
  ShopSettings,
  SlotAvailability,
  Vehicle,
} from '../types/database';

const STORAGE_KEY = 'carcare_plus_demo_db_v1';

interface DemoUserRecord extends Profile {
  password: string;
}

interface DemoDatabase {
  users: DemoUserRecord[];
  currentUserId: string | null;
  vehicles: Vehicle[];
  services: ServicePackage[];
  shopSettings: ShopSettings;
  bookings: Booking[];
}

function createInitialDb(): DemoDatabase {
  const today = getTodayIsoDate();
  const now = new Date().toISOString();
  const yymmdd = today.replace(/-/g, '').slice(2);

  const services: ServicePackage[] = [
    {
      id: 'srv-wash-std',
      name: 'ล้างสี + ดูดฝุ่นมาตรฐาน',
      description:
        'ล้างทำความสะอาดตัวถังด้วยโฟม pH Neutral เช็ดแห้งด้วยผ้าไมโครไฟเบอร์ ดูดฝุ่นภายใน และเช็ดคอนโซล + เคลือบเงายาง',
      category: 'wash',
      duration_minutes: 45,
      price_s: 200,
      price_m: 250,
      price_l: 300,
      price_xl: 380,
      is_active: true,
      sort_order: 1,
    },
    {
      id: 'srv-wash-wax',
      name: 'ล้างสี + เคลือบเงา Quick Wax',
      description:
        'ล้างสีดูดฝุ่นมาตรฐาน พร้อมลงแวกซ์เคลือบเงาเพิ่มความฉ่ำวาวและกันน้ำเกาะตัวถัง',
      category: 'wash',
      duration_minutes: 60,
      price_s: 350,
      price_m: 420,
      price_l: 500,
      price_xl: 600,
      is_active: true,
      sort_order: 2,
    },
    {
      id: 'srv-interior-spa',
      name: 'สปาภายใน + อบโอโซนฆ่าเชื้อ',
      description:
        'ทำความสะอาดเบาะ พรม แผงประตู คอนโซลอย่างล้ำลึก พร้อมอบโอโซนขจัดกลิ่นอับและแบคทีเรีย',
      category: 'interior',
      duration_minutes: 90,
      price_s: 650,
      price_m: 750,
      price_l: 900,
      price_xl: 1100,
      is_active: true,
      sort_order: 3,
    },
    {
      id: 'srv-detailing',
      name: 'ขัดเคลือบสี Full Detailing',
      description:
        'ลบรอยขนแมวและคราบไคลสะสม พร้อมขัดชักเงา 2 ขั้นตอน คืนความใสเหมือนรถใหม่',
      category: 'detailing',
      duration_minutes: 150,
      price_s: 1500,
      price_m: 1800,
      price_l: 2200,
      price_xl: 2600,
      is_active: true,
      sort_order: 4,
    },
    {
      id: 'srv-engine',
      name: 'ล้างห้องเครื่อง + เคลือบพลาสติก',
      description:
        'ขจัดคราบน้ำมันและฝุ่นในห้องเครื่องอย่างปลอดภัย พร้อมเคลือบฟื้นฟูชิ้นส่วนพลาสติกและท่อยาง',
      category: 'detailing',
      duration_minutes: 60,
      price_s: 450,
      price_m: 500,
      price_l: 600,
      price_xl: 700,
      is_active: true,
      sort_order: 5,
    },
    {
      id: 'srv-ceramic',
      name: 'เคลือบเซรามิก Ceramic Shield',
      description:
        'ปกป้องสีรถระยะยาวด้วยน้ำยาเซรามิกความแข็ง 9H ป้องกัน UV คราบน้ำ และมูลนก',
      category: 'coating',
      duration_minutes: 240,
      price_s: 4900,
      price_m: 5900,
      price_l: 6900,
      price_xl: 7900,
      is_active: true,
      sort_order: 6,
    },
  ];

  const users: DemoUserRecord[] = [
    {
      id: 'demo-customer-1',
      email: 'customer@carcare.test',
      password: 'password123',
      full_name: 'สมชาย ใจดี',
      phone: '089-123-4567',
      role: 'customer',
      created_at: now,
    },
    {
      id: 'demo-admin-1',
      email: 'admin@carcare.test',
      password: 'admin123',
      full_name: 'ผู้จัดการร้าน CarCare+',
      phone: '081-999-8888',
      role: 'admin',
      created_at: now,
    },
  ];

  const vehicles: Vehicle[] = [
    {
      id: 'veh-1',
      user_id: 'demo-customer-1',
      license_plate: '1กข 4589 กทม',
      brand_model: 'Honda Civic FE',
      color: 'ขาวมุก',
      car_size: 'M',
      created_at: now,
    },
    {
      id: 'veh-2',
      user_id: 'demo-customer-1',
      license_plate: 'ขต 7890 กทม',
      brand_model: 'Toyota Fortuner',
      color: 'ดำ',
      car_size: 'L',
      created_at: now,
    },
  ];

  const bookings: Booking[] = [
    {
      id: 'bkg-demo-1',
      queue_code: `CC-${yymmdd}-001`,
      user_id: 'demo-customer-1',
      service_id: 'srv-wash-wax',
      customer_name: 'สมชาย ใจดี',
      customer_phone: '089-123-4567',
      license_plate: '1กข 4589 กทม',
      car_model: 'Honda Civic FE',
      car_size: 'M',
      booking_date: today,
      time_slot: '10:00',
      price: 420,
      status: 'in_progress',
      bay_number: 1,
      notes: 'เน้นเช็ดคราบแมลงด้านหน้ารถ',
      admin_note: 'กำลังลงแวกซ์ Bay 1',
      created_at: now,
    },
    {
      id: 'bkg-demo-2',
      queue_code: `CC-${yymmdd}-002`,
      user_id: 'demo-customer-1',
      service_id: 'srv-interior-spa',
      customer_name: 'สมชาย ใจดี',
      customer_phone: '089-123-4567',
      license_plate: 'ขต 7890 กทม',
      car_model: 'Toyota Fortuner',
      car_size: 'L',
      booking_date: today,
      time_slot: '14:00',
      price: 900,
      status: 'confirmed',
      bay_number: 2,
      notes: '',
      admin_note: 'จัดเตรียมเครื่องอบโอโซนแล้ว',
      created_at: now,
    },
  ];

  return {
    users,
    currentUserId: null,
    vehicles,
    services,
    shopSettings: {
      id: 1,
      shop_name: 'CarCare+ Studio',
      open_time: '09:00',
      close_time: '18:00',
      slot_interval_minutes: 60,
      max_bays_per_slot: 2,
      closed_weekdays: [],
      updated_at: now,
    },
    bookings,
  };
}

function readDb(): DemoDatabase {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) {
    const initial = createInitialDb();
    localStorage.setItem(STORAGE_KEY, JSON.stringify(initial));
    return initial;
  }
  try {
    return JSON.parse(raw) as DemoDatabase;
  } catch {
    const initial = createInitialDb();
    localStorage.setItem(STORAGE_KEY, JSON.stringify(initial));
    return initial;
  }
}

function writeDb(db: DemoDatabase) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
  window.dispatchEvent(new CustomEvent('carcare-demo-db-change'));
}

function stripPassword(u: DemoUserRecord): Profile {
  const { password: _pwd, ...profile } = u;
  return profile;
}

export const demoStore = {
  getCurrentProfile(): Profile | null {
    const db = readDb();
    if (!db.currentUserId) return null;
    const found = db.users.find((u) => u.id === db.currentUserId);
    return found ? stripPassword(found) : null;
  },

  signIn(email: string, password: string): Profile {
    const db = readDb();
    const normalized = email.trim().toLowerCase();
    const user = db.users.find(
      (u) => u.email.toLowerCase() === normalized && u.password === password
    );
    if (!user) {
      throw new Error('อีเมลหรือรหัสผ่านไม่ถูกต้อง');
    }
    db.currentUserId = user.id;
    writeDb(db);
    return stripPassword(user);
  },

  signUp(input: {
    email: string;
    password: string;
    full_name: string;
    phone: string;
  }): Profile {
    const db = readDb();
    const normalized = input.email.trim().toLowerCase();
    if (db.users.some((u) => u.email.toLowerCase() === normalized)) {
      throw new Error('อีเมลนี้ถูกใช้งานแล้ว กรุณาใช้อีเมลอื่นหรือเข้าสู่ระบบ');
    }
    const newUser: DemoUserRecord = {
      id: `demo-user-${crypto.randomUUID().slice(0, 8)}`,
      email: normalized,
      password: input.password,
      full_name: input.full_name.trim(),
      phone: input.phone.trim(),
      role: 'customer',
      created_at: new Date().toISOString(),
    };
    db.users.push(newUser);
    db.currentUserId = newUser.id;
    writeDb(db);
    return stripPassword(newUser);
  },

  signOut() {
    const db = readDb();
    db.currentUserId = null;
    writeDb(db);
  },

  updateProfile(userId: string, updates: { full_name: string; phone: string }): Profile {
    const db = readDb();
    const user = db.users.find((u) => u.id === userId);
    if (!user) throw new Error('ไม่พบข้อมูลผู้ใช้');
    user.full_name = updates.full_name.trim();
    user.phone = updates.phone.trim();
    user.updated_at = new Date().toISOString();
    writeDb(db);
    return stripPassword(user);
  },

  getServices(includeInactive = false): ServicePackage[] {
    const db = readDb();
    return db.services
      .filter((s) => includeInactive || s.is_active)
      .sort((a, b) => a.sort_order - b.sort_order);
  },

  upsertService(service: Partial<ServicePackage> & { id?: string }): ServicePackage {
    const db = readDb();
    if (service.id) {
      const idx = db.services.findIndex((s) => s.id === service.id);
      if (idx === -1) throw new Error('ไม่พบแพ็กเกจบริการ');
      db.services[idx] = { ...db.services[idx], ...service };
      writeDb(db);
      return db.services[idx];
    }
    const created: ServicePackage = {
      id: `srv-${crypto.randomUUID().slice(0, 8)}`,
      name: service.name || 'บริการใหม่',
      description: service.description || '',
      category: service.category || 'wash',
      duration_minutes: service.duration_minutes || 45,
      price_s: Number(service.price_s || 0),
      price_m: Number(service.price_m || 0),
      price_l: Number(service.price_l || 0),
      price_xl: Number(service.price_xl || 0),
      is_active: service.is_active ?? true,
      sort_order: service.sort_order ?? db.services.length + 1,
      created_at: new Date().toISOString(),
    };
    db.services.push(created);
    writeDb(db);
    return created;
  },

  deleteService(id: string) {
    const db = readDb();
    if (db.bookings.some((b) => b.service_id === id)) {
      const srv = db.services.find((s) => s.id === id);
      if (srv) srv.is_active = false;
    } else {
      db.services = db.services.filter((s) => s.id !== id);
    }
    writeDb(db);
  },

  getShopSettings(): ShopSettings {
    return readDb().shopSettings;
  },

  updateShopSettings(updates: Partial<ShopSettings>): ShopSettings {
    const db = readDb();
    db.shopSettings = {
      ...db.shopSettings,
      ...updates,
      id: 1,
      updated_at: new Date().toISOString(),
    };
    writeDb(db);
    return db.shopSettings;
  },

  getVehicles(userId: string): Vehicle[] {
    return readDb().vehicles.filter((v) => v.user_id === userId);
  },

  addVehicle(input: Omit<Vehicle, 'id' | 'created_at'>): Vehicle {
    const db = readDb();
    const created: Vehicle = {
      ...input,
      id: `veh-${crypto.randomUUID().slice(0, 8)}`,
      created_at: new Date().toISOString(),
    };
    db.vehicles.push(created);
    writeDb(db);
    return created;
  },

  deleteVehicle(id: string) {
    const db = readDb();
    db.vehicles = db.vehicles.filter((v) => v.id !== id);
    writeDb(db);
  },

  getSlotAvailability(date: string): SlotAvailability[] {
    const db = readDb();
    const map = new Map<string, number>();
    for (const b of db.bookings) {
      if (b.booking_date === date && b.status !== 'cancelled') {
        map.set(b.time_slot, (map.get(b.time_slot) || 0) + 1);
      }
    }
    return Array.from(map.entries()).map(([time_slot, booked_count]) => ({
      time_slot,
      booked_count,
    }));
  },

  getMyBookings(userId: string): Booking[] {
    const db = readDb();
    const servicesById = new Map(db.services.map((s) => [s.id, s]));
    return db.bookings
      .filter((b) => b.user_id === userId)
      .map((b) => ({ ...b, service: servicesById.get(b.service_id) }))
      .sort((a, b) =>
        `${b.booking_date} ${b.time_slot}`.localeCompare(`${a.booking_date} ${a.time_slot}`)
      );
  },

  getAllBookings(): Booking[] {
    const db = readDb();
    const servicesById = new Map(db.services.map((s) => [s.id, s]));
    return db.bookings
      .map((b) => ({ ...b, service: servicesById.get(b.service_id) }))
      .sort((a, b) =>
        `${b.booking_date} ${b.time_slot}`.localeCompare(`${a.booking_date} ${a.time_slot}`)
      );
  },

  createBooking(input: {
    user_id: string;
    service_id: string;
    customer_name: string;
    customer_phone: string;
    license_plate: string;
    car_model: string;
    car_size: CarSize;
    booking_date: string;
    time_slot: string;
    price: number;
    notes: string;
  }): Booking {
    const db = readDb();
    const activeCount = db.bookings.filter(
      (b) =>
        b.booking_date === input.booking_date &&
        b.time_slot === input.time_slot &&
        b.status !== 'cancelled'
    ).length;

    if (activeCount >= db.shopSettings.max_bays_per_slot) {
      throw new Error(
        `ช่วงเวลา ${input.time_slot} ในวันที่ ${input.booking_date} เต็มแล้ว กรุณาเลือกเวลาอื่น`
      );
    }

    const dailyCount =
      db.bookings.filter((b) => b.booking_date === input.booking_date).length + 1;
    const dateCode = input.booking_date.replace(/-/g, '').slice(2);
    const queue_code = `CC-${dateCode}-${String(dailyCount).padStart(3, '0')}`;

    const booking: Booking = {
      id: `bkg-${crypto.randomUUID().slice(0, 8)}`,
      queue_code,
      user_id: input.user_id,
      service_id: input.service_id,
      customer_name: input.customer_name,
      customer_phone: input.customer_phone,
      license_plate: input.license_plate,
      car_model: input.car_model,
      car_size: input.car_size,
      booking_date: input.booking_date,
      time_slot: input.time_slot,
      price: input.price,
      status: 'pending',
      bay_number: null,
      notes: input.notes,
      admin_note: '',
      created_at: new Date().toISOString(),
    };

    db.bookings.push(booking);
    writeDb(db);
    const service = db.services.find((s) => s.id === booking.service_id);
    return { ...booking, service };
  },

  updateBooking(
    id: string,
    updates: {
      status?: BookingStatus;
      bay_number?: number | null;
      admin_note?: string;
    }
  ): Booking {
    const db = readDb();
    const idx = db.bookings.findIndex((b) => b.id === id);
    if (idx === -1) throw new Error('ไม่พบข้อมูลการจอง');
    db.bookings[idx] = {
      ...db.bookings[idx],
      ...updates,
      updated_at: new Date().toISOString(),
    };
    writeDb(db);
    const service = db.services.find((s) => s.id === db.bookings[idx].service_id);
    return { ...db.bookings[idx], service };
  },
};
