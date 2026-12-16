import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { id } = await params;
    const appointmentId = Number(id);
    const body = await req.json();

    const existing = await prisma.appointment.findUnique({
      where: { id: appointmentId },
    });

    if (!existing) {
      return NextResponse.json({ error: "Data janji temu tidak ditemukan." }, { status: 404 });
    }

    // Jika Pasien, hanya boleh membatalkan janji miliknya sendiri
    if (session.role === "PASIEN") {
      if (existing.userId !== session.userId) {
        return NextResponse.json({ error: "Akses ditolak." }, { status: 403 });
      }
      if (body.status !== "BATAL") {
        return NextResponse.json({ error: "Pasien hanya dapat membatalkan janji." }, { status: 403 });
      }

      const cancelled = await prisma.appointment.update({
        where: { id: appointmentId },
        data: { status: "BATAL" },
      });
      return NextResponse.json({ message: "Janji temu dibatalkan.", appointment: cancelled });
    }

    // Jika Admin, bisa ubah status & isi diagnosis_notes
    const updated = await prisma.appointment.update({
      where: { id: appointmentId },
      data: {
        status: body.status ?? existing.status,
        diagnosisNotes: body.diagnosisNotes !== undefined ? body.diagnosisNotes : existing.diagnosisNotes,
      },
    });

    return NextResponse.json({ message: "Data kunjungan diperbarui.", appointment: updated });
  } catch (error) {
    return NextResponse.json({ error: "Gagal memperbarui janji temu." }, { status: 500 });
  }
}
