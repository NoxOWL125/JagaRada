import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";

export async function GET() {
  const session = await getSession();
  if (!session || session.role !== "ADMIN") {
    return NextResponse.json({ error: "Khusus Admin Klinik." }, { status: 403 });
  }

  const [polyclinics, doctors, schedules] = await Promise.all([
    prisma.polyclinic.findMany({ orderBy: { id: "asc" } }),
    prisma.doctor.findMany({ include: { polyclinic: true }, orderBy: { id: "asc" } }),
    prisma.doctorSchedule.findMany({
      include: { doctor: { include: { polyclinic: true } } },
      orderBy: [{ doctorId: "asc" }, { dayOfWeek: "asc" }],
    }),
  ]);

  return NextResponse.json({ polyclinics, doctors, schedules });
}

export async function POST(req: Request) {
  const session = await getSession();
  if (!session || session.role !== "ADMIN") {
    return NextResponse.json({ error: "Khusus Admin Klinik." }, { status: 403 });
  }

  try {
    const { entity, action, id, data } = await req.json();

    // CRUD POLYCLINICS
    if (entity === "polyclinic") {
      if (action === "create") {
        const res = await prisma.polyclinic.create({ data });
        return NextResponse.json(res);
      }
      if (action === "update") {
        const res = await prisma.polyclinic.update({ where: { id: Number(id) }, data });
        return NextResponse.json(res);
      }
      if (action === "delete") {
        await prisma.polyclinic.delete({ where: { id: Number(id) } });
        return NextResponse.json({ deleted: true });
      }
    }

    // CRUD DOCTORS
    if (entity === "doctor") {
      const payload = {
        polyclinicId: Number(data?.polyclinicId),
        name: data?.name,
        specialization: data?.specialization,
        slotDurationMinutes: Number(data?.slotDurationMinutes || 15),
        photoUrl: data?.photoUrl || `https://api.dicebear.com/9.x/avataaars/svg?seed=${encodeURIComponent(data?.name || "Dokter")}`,
      };
      if (action === "create") {
        const res = await prisma.doctor.create({ data: payload });
        return NextResponse.json(res);
      }
      if (action === "update") {
        const res = await prisma.doctor.update({ where: { id: Number(id) }, data: payload });
        return NextResponse.json(res);
      }
      if (action === "delete") {
        await prisma.doctor.delete({ where: { id: Number(id) } });
        return NextResponse.json({ deleted: true });
      }
    }

    // CRUD SCHEDULES
    if (entity === "schedule") {
      const payload = {
        doctorId: Number(data?.doctorId),
        dayOfWeek: Number(data?.dayOfWeek),
        startTime: data?.startTime,
        endTime: data?.endTime,
        quota: Number(data?.quota || 15),
      };
      if (action === "create") {
        const res = await prisma.doctorSchedule.create({ data: payload });
        return NextResponse.json(res);
      }
      if (action === "update") {
        const res = await prisma.doctorSchedule.update({ where: { id: Number(id) }, data: payload });
        return NextResponse.json(res);
      }
      if (action === "delete") {
        await prisma.doctorSchedule.delete({ where: { id: Number(id) } });
        return NextResponse.json({ deleted: true });
      }
    }

    return NextResponse.json({ error: "Aksi tidak dikenali." }, { status: 400 });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Operasi CRUD gagal." }, { status: 500 });
  }
}
