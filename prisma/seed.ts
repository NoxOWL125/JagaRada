import { PrismaClient, Role, BookingMode, AppointmentStatus } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  console.log("Mulai mengisi data awal Klinik...");

  const hashedPassword = await bcrypt.hash("123456", 10);

  // 1. Buat Akun Admin & Pasien Default
  const admin = await prisma.user.upsert({
    where: { email: "admin@klinik.com" },
    update: {},
    create: {
      name: "Admin Klinik Utama",
      email: "admin@klinik.com",
      password: hashedPassword,
      role: Role.ADMIN,
      phone: "081234567890",
    },
  });

  const pasien = await prisma.user.upsert({
    where: { email: "pasien@klinik.com" },
    update: {},
    create: {
      name: "Nashrull Maulana",
      email: "pasien@klinik.com",
      password: hashedPassword,
      role: Role.PASIEN,
      phone: "089876543210",
    },
  });

  // 2. Buat Data Poli
  const poliUmum = await prisma.polyclinic.upsert({
    where: { name: "Poli Umum" },
    update: {},
    create: {
      name: "Poli Umum",
      description: "Pemeriksaan kesehatan umum, demam, flu, dan konsultasi medis dasar.",
      iconName: "Stethoscope",
      isEmergency: false,
    },
  });

  const poliGigi = await prisma.polyclinic.upsert({
    where: { name: "Poli Gigi" },
    update: {},
    create: {
      name: "Poli Gigi",
      description: "Perawatan gigi, tambal, pembersihan karang gigi, dan pencabutan.",
      iconName: "Smile",
      isEmergency: false,
    },
  });

  const poliDalam = await prisma.polyclinic.upsert({
    where: { name: "Poli Penyakit Dalam" },
    update: {},
    create: {
      name: "Poli Penyakit Dalam",
      description: "Penanganan hipertensi, diabetes, gangguan pencernaan, dan organ dalam.",
      iconName: "HeartPulse",
      isEmergency: false,
    },
  });

  const poliIgd = await prisma.polyclinic.upsert({
    where: { name: "IGD / Unit Gawat Darurat" },
    update: {},
    create: {
      name: "IGD / Unit Gawat Darurat",
      description: "Penanganan cepat tanpa antrean kursi untuk kondisi medis darurat 24 jam.",
      iconName: "Siren",
      isEmergency: true,
    },
  });

  // 3. Buat Data Dokter
  const drRina = await prisma.doctor.create({
    data: {
      polyclinicId: poliUmum.id,
      name: "dr. Rina Kartika, M.Kes",
      specialization: "Dokter Umum",
      slotDurationMinutes: 15,
      photoUrl: "https://api.dicebear.com/9.x/avataaars/svg?seed=Rina",
    },
  });

  const drFajar = await prisma.doctor.create({
    data: {
      polyclinicId: poliUmum.id,
      name: "dr. Fajar Pratama",
      specialization: "Dokter Umum",
      slotDurationMinutes: 15,
      photoUrl: "https://api.dicebear.com/9.x/avataaars/svg?seed=Fajar",
    },
  });

  const drgSalsa = await prisma.doctor.create({
    data: {
      polyclinicId: poliGigi.id,
      name: "drg. Salsabila Putri",
      specialization: "Dokter Gigi Umum",
      slotDurationMinutes: 20,
      photoUrl: "https://api.dicebear.com/9.x/avataaars/svg?seed=Salsa",
    },
  });

  const drHendra = await prisma.doctor.create({
    data: {
      polyclinicId: poliDalam.id,
      name: "dr. Hendra Wijaya, Sp.PD",
      specialization: "Spesialis Penyakit Dalam",
      slotDurationMinutes: 20,
      photoUrl: "https://api.dicebear.com/9.x/avataaars/svg?seed=Hendra",
    },
  });

  const drJagaIgd = await prisma.doctor.create({
    data: {
      polyclinicId: poliIgd.id,
      name: "Tim Dokter Jaga IGD",
      specialization: "Kegawatdaruratan Medis",
      slotDurationMinutes: 5,
      photoUrl: "https://api.dicebear.com/9.x/avataaars/svg?seed=IGD",
    },
  });

  // 4. Buat Jadwal Praktik (Hari 0-6 agar selalu tersedia saat dites/presentasi)
  const allDays = [0, 1, 2, 3, 4, 5, 6];

  for (const day of allDays) {
    await prisma.doctorSchedule.createMany({
      data: [
        { doctorId: drRina.id, dayOfWeek: day, startTime: "08:00", endTime: "12:00", quota: 12 },
        { doctorId: drFajar.id, dayOfWeek: day, startTime: "13:00", endTime: "17:00", quota: 12 },
        { doctorId: drgSalsa.id, dayOfWeek: day, startTime: "09:00", endTime: "14:00", quota: 10 },
        { doctorId: drHendra.id, dayOfWeek: day, startTime: "10:00", endTime: "15:00", quota: 10 },
        { doctorId: drJagaIgd.id, dayOfWeek: day, startTime: "00:00", endTime: "23:59", quota: 50 },
      ],
    });
  }

  // 5. Simulasi 1 kursi sudah terisi hari ini (Kursi #1) agar kursi #2 dst terlihat realistis
  const todayStr = new Date().toISOString().split("T")[0];
  const todayDow = new Date().getDay();
  const sampleSchedule = await prisma.doctorSchedule.findFirst({
    where: { doctorId: drRina.id, dayOfWeek: todayDow },
  });

  if (sampleSchedule) {
    await prisma.appointment.create({
      data: {
        bookingCode: "KLN-DEMO01",
        userId: pasien.id,
        doctorId: drRina.id,
        scheduleId: sampleSchedule.id,
        appointmentDate: todayStr,
        queueNumber: 1,
        estimatedTime: "08:00",
        bookingMode: BookingMode.QUICK,
        status: AppointmentStatus.TERDAFTAR,
        complaint: "Kontrol tekanan darah rutin",
      },
    });
  }

  console.log("Seeding selesai! Akun siap pakai:");
  console.log("Admin  -> admin@klinik.com / 123456");
  console.log("Pasien -> pasien@klinik.com / 123456");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
