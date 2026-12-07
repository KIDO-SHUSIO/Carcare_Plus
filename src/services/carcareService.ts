import { isSupabaseConfigured, supabase } from '../lib/supabase';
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
import { demoStore } from './demoStore';

export interface AuthSignUpResult {
  profile: Profile | null;
  requiresEmailConfirmation: boolean;
}

export const carcareService = {
  async getCurrentProfile(): Promise<Profile | null> {
    if (!isSupabaseConfigured || !supabase) {
      return demoStore.getCurrentProfile();
    }

    const {
      data: { session },
      error: sessionError,
    } = await supabase.auth.getSession();

    if (sessionError) throw sessionError;
    if (!session?.user) return null;

    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', session.user.id)
      .single();

    if (error) {
      // Fallback if profile trigger didn't run yet
      return {
        id: session.user.id,
        email: session.user.email || '',
        full_name:
          (session.user.user_metadata?.full_name as string) ||
          session.user.email?.split('@')[0] ||
          'ผู้ใช้งาน',
        phone: (session.user.user_metadata?.phone as string) || '',
        role: 'customer',
        created_at: session.user.created_at,
      };
    }

    return data as Profile;
  },

  async signIn(email: string, password: string): Promise<Profile> {
    if (!isSupabaseConfigured || !supabase) {
      return demoStore.signIn(email, password);
    }

    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    if (error) {
      if (error.message.includes('Invalid login credentials')) {
        throw new Error('อีเมลหรือรหัสผ่านไม่ถูกต้อง');
      }
      if (error.message.includes('Email not confirmed')) {
        throw new Error('กรุณายืนยันอีเมลก่อนเข้าสู่ระบบ');
      }
      throw new Error(error.message);
    }

    if (!data.user) throw new Error('ไม่สามารถเข้าสู่ระบบได้');
    const profile = await this.getCurrentProfile();
    if (!profile) throw new Error('ไม่พบข้อมูลโปรไฟล์ผู้ใช้');
    return profile;
  },

  async signUp(input: {
    email: string;
    password: string;
    full_name: string;
    phone: string;
  }): Promise<AuthSignUpResult> {
    if (!isSupabaseConfigured || !supabase) {
      const profile = demoStore.signUp(input);
      return { profile, requiresEmailConfirmation: false };
    }

    const { data, error } = await supabase.auth.signUp({
      email: input.email.trim(),
      password: input.password,
      options: {
        data: {
          full_name: input.full_name.trim(),
          phone: input.phone.trim(),
        },
      },
    });

    if (error) {
      if (error.message.includes('already registered')) {
        throw new Error('อีเมลนี้ถูกสมัครสมาชิกแล้ว กรุณาเข้าสู่ระบบ');
      }
      throw new Error(error.message);
    }

    if (!data.session) {
      return { profile: null, requiresEmailConfirmation: true };
    }

    const profile = await this.getCurrentProfile();
    return { profile, requiresEmailConfirmation: false };
  },

  async signOut(): Promise<void> {
    if (!isSupabaseConfigured || !supabase) {
      demoStore.signOut();
      return;
    }
    const { error } = await supabase.auth.signOut();
    if (error) throw new Error(error.message);
  },

  async updateProfile(
    userId: string,
    updates: { full_name: string; phone: string }
  ): Promise<Profile> {
    if (!isSupabaseConfigured || !supabase) {
      return demoStore.updateProfile(userId, updates);
    }

    const { data, error } = await supabase
      .from('profiles')
      .update({
        full_name: updates.full_name.trim(),
        phone: updates.phone.trim(),
      })
      .eq('id', userId)
      .select()
      .single();

    if (error) throw new Error(error.message);
    return data as Profile;
  },

  async getServices(includeInactive = false): Promise<ServicePackage[]> {
    if (!isSupabaseConfigured || !supabase) {
      return demoStore.getServices(includeInactive);
    }

    let query = supabase
      .from('services')
      .select('*')
      .order('sort_order', { ascending: true });

    if (!includeInactive) {
      query = query.eq('is_active', true);
    }

    const { data, error } = await query;
    if (error) throw new Error(error.message);
    return (data || []) as ServicePackage[];
  },

  async upsertService(
    service: Partial<ServicePackage> & { id?: string }
  ): Promise<ServicePackage> {
    if (!isSupabaseConfigured || !supabase) {
      return demoStore.upsertService(service);
    }

    if (service.id) {
      const { id, ...rest } = service;
      const { data, error } = await supabase
        .from('services')
        .update(rest)
        .eq('id', id)
        .select()
        .single();
      if (error) throw new Error(error.message);
      return data as ServicePackage;
    }

    const { data, error } = await supabase
      .from('services')
      .insert(service)
      .select()
      .single();
    if (error) throw new Error(error.message);
    return data as ServicePackage;
  },

  async deleteService(id: string): Promise<void> {
    if (!isSupabaseConfigured || !supabase) {
      demoStore.deleteService(id);
      return;
    }

    const { error } = await supabase.from('services').delete().eq('id', id);
    if (error) {
      // Soft-disable if referenced by bookings
      if (error.code === '23503') {
        const { error: updateErr } = await supabase
          .from('services')
          .update({ is_active: false })
          .eq('id', id);
        if (updateErr) throw new Error(updateErr.message);
        return;
      }
      throw new Error(error.message);
    }
  },

  async getShopSettings(): Promise<ShopSettings> {
    if (!isSupabaseConfigured || !supabase) {
      return demoStore.getShopSettings();
    }

    const { data, error } = await supabase
      .from('shop_settings')
      .select('*')
      .eq('id', 1)
      .single();

    if (error) throw new Error(error.message);
    return data as ShopSettings;
  },

  async updateShopSettings(updates: Partial<ShopSettings>): Promise<ShopSettings> {
    if (!isSupabaseConfigured || !supabase) {
      return demoStore.updateShopSettings(updates);
    }

    const { data, error } = await supabase
      .from('shop_settings')
      .update(updates)
      .eq('id', 1)
      .select()
      .single();

    if (error) throw new Error(error.message);
    return data as ShopSettings;
  },

  async getVehicles(userId: string): Promise<Vehicle[]> {
    if (!isSupabaseConfigured || !supabase) {
      return demoStore.getVehicles(userId);
    }

    const { data, error } = await supabase
      .from('vehicles')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });

    if (error) throw new Error(error.message);
    return (data || []) as Vehicle[];
  },

  async addVehicle(input: Omit<Vehicle, 'id' | 'created_at'>): Promise<Vehicle> {
    if (!isSupabaseConfigured || !supabase) {
      return demoStore.addVehicle(input);
    }

    const { data, error } = await supabase
      .from('vehicles')
      .insert(input)
      .select()
      .single();

    if (error) throw new Error(error.message);
    return data as Vehicle;
  },

  async deleteVehicle(id: string): Promise<void> {
    if (!isSupabaseConfigured || !supabase) {
      demoStore.deleteVehicle(id);
      return;
    }

    const { error } = await supabase.from('vehicles').delete().eq('id', id);
    if (error) throw new Error(error.message);
  },

  async getSlotAvailability(date: string): Promise<SlotAvailability[]> {
    if (!isSupabaseConfigured || !supabase) {
      return demoStore.getSlotAvailability(date);
    }

    const { data, error } = await supabase.rpc('get_slot_availability', {
      p_date: date,
    });

    if (error) throw new Error(error.message);
    return (data || []) as SlotAvailability[];
  },

  async getMyBookings(userId: string): Promise<Booking[]> {
    if (!isSupabaseConfigured || !supabase) {
      return demoStore.getMyBookings(userId);
    }

    const { data, error } = await supabase
      .from('bookings')
      .select('*, service:services(*)')
      .eq('user_id', userId)
      .order('booking_date', { ascending: false })
      .order('time_slot', { ascending: true });

    if (error) throw new Error(error.message);
    return (data || []) as Booking[];
  },

  async getAllBookings(): Promise<Booking[]> {
    if (!isSupabaseConfigured || !supabase) {
      return demoStore.getAllBookings();
    }

    const { data, error } = await supabase
      .from('bookings')
      .select('*, service:services(*)')
      .order('booking_date', { ascending: false })
      .order('time_slot', { ascending: true });

    if (error) throw new Error(error.message);
    return (data || []) as Booking[];
  },

  async createBooking(input: {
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
  }): Promise<Booking> {
    if (!isSupabaseConfigured || !supabase) {
      return demoStore.createBooking(input);
    }

    const { data, error } = await supabase
      .from('bookings')
      .insert({
        ...input,
        queue_code: '',
        status: 'pending',
      })
      .select('*, service:services(*)')
      .single();

    if (error) throw new Error(error.message);
    return data as Booking;
  },

  async updateBooking(
    id: string,
    updates: {
      status?: BookingStatus;
      bay_number?: number | null;
      admin_note?: string;
    }
  ): Promise<Booking> {
    if (!isSupabaseConfigured || !supabase) {
      return demoStore.updateBooking(id, updates);
    }

    const { data, error } = await supabase
      .from('bookings')
      .update(updates)
      .eq('id', id)
      .select('*, service:services(*)')
      .single();

    if (error) throw new Error(error.message);
    return data as Booking;
  },

  subscribeBookings(onChange: () => void): () => void {
    const client = supabase;
    if (!isSupabaseConfigured || !client) {
      const handler = () => onChange();
      window.addEventListener('carcare-demo-db-change', handler);
      return () => window.removeEventListener('carcare-demo-db-change', handler);
    }

    const channel = client
      .channel('bookings-realtime')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'bookings' },
        () => onChange()
      )
      .subscribe();

    return () => {
      client.removeChannel(channel);
    };
  },
};
