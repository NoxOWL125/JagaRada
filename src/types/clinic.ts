export interface SeatItem {
  seatNumber: number;
  estimatedTime: string;
  isBooked: boolean;
}

export interface DoctorData {
  id: number;
  name: string;
  specialization: string;
  photoUrl: string | null;
  slotDurationMinutes: number;
  schedule: { id: number; startTime: string; endTime: string; quota: number } | null;
  remainingQuota: number;
  seats: SeatItem[];
}

export interface PolyclinicData {
  id: number;
  name: string;
  description: string | null;
  iconName: string;
  isEmergency: boolean;
  doctors: DoctorData[];
}

export interface AppointmentData {
  id: number;
  bookingCode: string;
  appointmentDate: string;
  queueNumber: number;
  estimatedTime: string;
  bookingMode: "QUICK" | "MANUAL" | "EMERGENCY";
  status: "TERDAFTAR" | "SELESAI_DIPERIKSA" | "BATAL";
  complaint: string | null;
  diagnosisNotes: string | null;
  doctor: {
    name: string;
    specialization: string;
    polyclinic: { name: string };
  };
}
