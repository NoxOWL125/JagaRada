import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { calculateEstimatedTime, generateBookingCode } from "@/lib/queue-utils";

// GET: Ambil daftar janji temu (Pasien -> miliknya sendiri | Admin -> semua pasien)
export async function GET(req: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Silakan login terlebih dahulu." }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const dateFilter = searchParams.get("date");

  const whereClause: any = session.role === "ADMIN" ? {} : { userId: session.userId };
  if (dateFilter) {
    whereClause.appointmentDate = dateFilter;
  }

  const appointments = await prisma.appointment.findMany({
    where: whereClause,
    include: {
      user: { select: { name: true, email: true, phone: true } },
      doctor: { include: { polyclinic: true } },
      schedule: true,
    },
    orderBy: [{ appointmentDate: "desc" }, { queueNumber: "asc" }],
  });

  return NextResponse.json({ appointments });
}

// POST: Buat janji temu (QUICK, MANUAL, atau EMERGENCY IGD)
export async function POST(req: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Silakan login terlebih dahulu." }, { status: 401 });
  }

  try {
    const body = await req.json();
    const {
      doctorId,
      appointmentDate,
      bookingMode = "QUICK", // "QUICK" | "MANUAL" | "EMERGENCY"
      selectedSeat,          // wajib jika bookingMode === "MANUAL"
      complaint,
    } = body;

    const targetDate = appointmentDate || new Date().toISOString().split("T")[0];
    const dayOfWeek = new Date(`${targetDate}T00:00:00`).getDay();

        // Jika mode EMERGENCY, otomatis arahkan ke dokter jaga IGD
    let targetDoctorId = doctorId;
    if (bookingMode === "EMERGENCY") {
      const igdPoly = await prisma.polyclinic.findFirst({
        where: { isEmergency: true },
        include: { doctors: { include: { schedules: true } } },
      });
      if (!igdPoly || igdPoly.doctors.length === 0) {
        return NextResponse.json({ error: "Layanan IGD tidak ditemukan." }, { status: 404 });
      }
      targetDoctorId = igdPoly.doctors[0].id;
    }

    const doctor = await prisma.doctor.findUnique({
      where: { id: Number(targetDoctorId) },
      include: {
        schedules: bookingMode === "EMERGENCY" ? true : { where: { dayOfWeek } },
      },
    });

    if (!doctor || doctor.schedules.length === 0) {
      return NextResponse.json(
        { error: "Dokter tidak memiliki jadwal praktik pada tanggal tersebut." },
        { status: 400 }
      );
    }

    const schedule = doctor.schedules[0];

    // Ambil SEMUA record pada tanggal & dokter tsb (termasuk BATAL agar nomor kursi tidak bentrok P2002)
    const allAppointmentsOnDate = await prisma.appointment.findMany({
      where: {
        doctorId: doctor.id,
        appointmentDate: targetDate,
      },
      select: { queueNumber: true, status: true },
    });

    const activeAppointments = allAppointmentsOnDate.filter((a) => a.status !== "BATAL");

    if (bookingMode !== "EMERGENCY" && activeAppointments.length >= schedule.quota) {
      return NextResponse.json({ error: "Kuota pasien untuk jadwal ini sudah penuh." }, { status: 400 });
    }

    const activeBookedSet = new Set(activeAppointments.map((a) => a.queueNumber));
    const allUsedSet = new Set(allAppointmentsOnDate.map((a) => a.queueNumber));
    let finalQueueNumber = 1;

    if (bookingMode === "MANUAL") {
      const seat = Number(selectedSeat);
      if (!seat || seat < 1 || seat > schedule.quota) {
        return NextResponse.json({ error: "Nomor kursi tidak valid." }, { status: 400 });
      }
      if (activeBookedSet.has(seat)) {
        return NextResponse.json(
          { error: `Kursi #${seat} baru saja diambil pasien lain. Silakan pilih kursi lain.` },
          { status: 409 }
        );
      }
      finalQueueNumber = seat;
    } else if (bookingMode === "QUICK") {
      // Cari nomor kursi kosong terkecil
      for (let i = 1; i <= schedule.quota; i++) {
        if (!activeBookedSet.has(i)) {
          finalQueueNumber = i;
          break;
        }
      }
    } else {
      // EMERGENCY (IGD): selalu cari nomor urut baru yang belum pernah dipakai di DB pada tanggal tsb
      let candidate = 1;
      while (allUsedSet.has(candidate)) {
        candidate++;
      }
      finalQueueNumber = candidate;
    }

    const estimatedTime =
      bookingMode === "EMERGENCY"
        ? "SEGERA (PRIORITAS IGD)"
        : calculateEstimatedTime(schedule.startTime, finalQueueNumber, doctor.slotDurationMinutes);

    const newAppointment = await prisma.appointment.create({
      data: {
        bookingCode: generateBookingCode(bookingMode === "EMERGENCY"),
        userId: session.userId,
        doctorId: doctor.id,
        scheduleId: schedule.id,
        appointmentDate: targetDate,
        queueNumber: finalQueueNumber,
        estimatedTime,
        bookingMode,
        status: "TERDAFTAR",
        complaint: complaint || (bookingMode === "EMERGENCY" ? "Kondisi Darurat IGD" : null),
      },
      include: {
        doctor: { include: { polyclinic: true } },
      },
    });


    return NextResponse.json({
      message: "Janji temu berhasil dibuat!",
      appointment: newAppointment,
    });
  } catch (error: any) {
    if (error?.code === "P2002") {
      return NextResponse.json(
        { error: "Kursi ini baru saja dipesan pasien lain. Pilih kursi lain ya!" },
        { status: 409 }
      );
    }
    console.error(error);
    return NextResponse.json({ error: "Gagal membuat janji temu." }, { status: 500 });
  }
}
