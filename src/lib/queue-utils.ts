/**
 * Menghitung estimasi jam berdasarkan jam mulai dokter, nomor kursi, dan durasi per pasien.
 * Contoh: startTime = "08:00", queueNumber = 3, duration = 15 -> "08:30"
 */
export function calculateEstimatedTime(
  startTime: string,
  queueNumber: number,
  slotDurationMinutes: number
): string {
  const [hours, minutes] = startTime.split(":").map(Number);
  const totalMinutes = hours * 60 + minutes + (queueNumber - 1) * slotDurationMinutes;
  const estHours = Math.floor(totalMinutes / 60) % 24;
  const estMinutes = totalMinutes % 60;

  return `${String(estHours).padStart(2, "0")}:${String(estMinutes).padStart(2, "0")}`;
}

export function generateBookingCode(isEmergency = false): string {
  const prefix = isEmergency ? "IGD" : "JGR";
  const randomPart = Math.random().toString(36).substring(2, 7).toUpperCase();
  return `${prefix}-${randomPart}`;
}
