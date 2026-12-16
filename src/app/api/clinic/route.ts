import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { calculateEstimatedTime } from "@/lib/queue-utils";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const dateParam = searchParams.get("date") || new Date().toISOString().split("T")[0];

    // Ambil hari dalam minggu (0 = Minggu ... 6 = Sabtu)
    const selectedDate = new Date(`${dateParam}T00:00:00`);
    const dayOfWeek = selectedDate.getDay();

    const polyclinics = await prisma.polyclinic.findMany({
      include: {
        doctors: {
          include: {
            schedules: {
              where: { dayOfWeek },
            },
            appointments: {
              where: {
                appointmentDate: dateParam,
                status: { not: "BATAL" },
              },
              select: {
                queueNumber: true,
                status: true,
              },
            },
          },
        },
      },
      orderBy: { id: "asc" },
    });

    // Format data agar siap dirender menjadi peta kursi interaktif di Frontend
    const formatted = polyclinics.map((poly) => ({
      ...poly,
      doctors: poly.doctors.map((doc) => {
        const schedule = doc.schedules[0] || null;
        const bookedNumbers = new Set(doc.appointments.map((a) => a.queueNumber));

        // Bangun array kursi 1..quota lengkap dengan estimasi jam & status terisi/kosong
        const seats = schedule
          ? Array.from({ length: schedule.quota }, (_, idx) => {
              const seatNumber = idx + 1;
              return {
                seatNumber,
                estimatedTime: calculateEstimatedTime(
                  schedule.startTime,
                  seatNumber,
                  doc.slotDurationMinutes
                ),
                isBooked: bookedNumbers.has(seatNumber),
              };
            })
          : [];

        return {
          id: doc.id,
          name: doc.name,
          specialization: doc.specialization,
          photoUrl: doc.photoUrl,
          slotDurationMinutes: doc.slotDurationMinutes,
          schedule,
          remainingQuota: schedule ? Math.max(0, schedule.quota - bookedNumbers.size) : 0,
          seats,
        };
      }),
    }));

    return NextResponse.json({ date: dateParam, polyclinics: formatted });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Gagal memuat data klinik." }, { status: 500 });
  }
}
