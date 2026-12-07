export type UserRole = 'customer' | 'admin';

export type CarSize = 'S' | 'M' | 'L' | 'XL';

export type BookingStatus =
  | 'pending'
  | 'confirmed'
  | 'in_progress'
  | 'completed'
  | 'cancelled';

export type ServiceCategory = 'wash' | 'detailing' | 'coating' | 'interior';

export interface Profile {
  id: string;
  full_name: string;
  phone: string;
  email: string;
  role: UserRole;
  created_at: string;
  updated_at?: string;
}

export interface Vehicle {
  id: string;
  user_id: string;
  license_plate: string;
  brand_model: string;
  color: string;
  car_size: CarSize;
  created_at: string;
}

export interface ServicePackage {
  id: string;
  name: string;
  description: string;
  category: ServiceCategory;
  duration_minutes: number;
  price_s: number;
  price_m: number;
  price_l: number;
  price_xl: number;
  is_active: boolean;
  sort_order: number;
  created_at?: string;
}

export interface ShopSettings {
  id: number;
  shop_name: string;
  open_time: string;
  close_time: string;
  slot_interval_minutes: number;
  max_bays_per_slot: number;
  closed_weekdays: number[];
  updated_at?: string;
}

export interface Booking {
  id: string;
  queue_code: string;
  user_id: string;
  service_id: string;
  customer_name: string;
  customer_phone: string;
  license_plate: string;
  car_model: string;
  car_size: CarSize;
  booking_date: string; // YYYY-MM-DD
  time_slot: string; // HH:mm
  price: number;
  status: BookingStatus;
  bay_number: number | null;
  notes: string;
  admin_note: string;
  created_at: string;
  updated_at?: string;
  service?: ServicePackage;
}

export interface SlotAvailability {
  time_slot: string;
  booked_count: number;
}
