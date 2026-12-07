export interface Physio {
  id: string;
  name: string;
  specialization: string;
  phone: string;
  working_days: string[];
  working_hours: {
    start: string;
    end: string;
  };
  is_active: boolean;
}

export interface Slot {
  id: string;
  date: string; // YYYY-MM-DD
  start_time: string; // HH:MM
  end_time: string; // HH:MM
  slot_capacity: number;
  available_capacity: number;
  is_blocked: boolean;
}

export interface Booking {
  id: string;
  patient_name: string;
  patient_phone: string;
  ailment: string;
  notes?: string;
  physio_id: string; // ID or 'any'
  slot_id: string;
  date: string; // YYYY-MM-DD
  start_time: string; // HH:MM
  end_time: string; // HH:MM
  /** pending = waiting for admin approval */
  status: 'pending' | 'confirmed' | 'completed' | 'cancelled';
  created_at: string;
  /** When the admin last opened WhatsApp to send each message, ISO time. */
  confirmation_sent_at?: string;
  cancellation_sent_at?: string;
  /** Set by the Cloud Function if the automatic WhatsApp alert to the clinic failed. */
  clinic_alert_error?: string;
}

export interface ClinicSettings {
  working_hours: {
    start: string;
    end: string;
  };
  slot_duration: number; // in minutes
}
