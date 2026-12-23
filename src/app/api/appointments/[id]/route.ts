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
      return NextResponse.json(
        { error: "Data janji temu tidak ditemukan." },
        { status: 404 }
      );
    }

    // Jika Pasien, hanya boleh membatalkan janji miliknya sendiri
    if (session.role === "PASIEN") {
      if (existing.userId !== session.userId) {
        return NextResponse.json({ error: "Akses ditolak." }, { status: 403 });
      }
      if (body.status !== "BATAL") {
        return NextResponse.json(
          { error: "Pasien hanya dapat membatalkan janji." },
          { status: 403 }
        );
      }

      const cancelled = await prisma.appointment.update({
        where: { id: appointmentId },
        data: {
          status: "BATAL",
          diagnosisNotes:
            body.diagnosisNotes ??
            body.diagnosis ??
            "[DIBATALKAN] Dibatalkan mandiri oleh pasien",
        },
      });

      return NextResponse.json({
        message: "Janji temu dibatalkan.",
        appointment: cancelled,
      });
    }

    // Jika Admin, ubah status & isi diagnosisNotes (otomatis konversi "SELESAI" -> "SELESAI_DIPERIKSA")
    const incomingNote =
      body.diagnosisNotes !== undefined ? body.diagnosisNotes : body.diagnosis;

    const normalizedStatus =
      body.status === "SELESAI" ? "SELESAI_DIPERIKSA" : body.status;

    const updated = await prisma.appointment.update({
      where: { id: appointmentId },
      data: {
        status: normalizedStatus ?? existing.status,
        diagnosisNotes:
          incomingNote !== undefined ? incomingNote : existing.diagnosisNotes,
      },
    });

    return NextResponse.json({
      message: "Data kunjungan diperbarui.",
      appointment: updated,
    });
  } catch (error) {
    console.error("Update appointment error:", error);
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Gagal memperbarui janji temu.",
      },
      { status: 500 }
    );
  }
}

export async function DELETE(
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

    const existing = await prisma.appointment.findUnique({
      where: { id: appointmentId },
    });

    if (!existing) {
      return NextResponse.json(
        { error: "Data riwayat tidak ditemukan." },
        { status: 404 }
      );
    }

    // Pasien hanya boleh hapus riwayat miliknya sendiri
    if (session.role === "PASIEN" && existing.userId !== session.userId) {
      return NextResponse.json({ error: "Akses ditolak." }, { status: 403 });
    }

    // Cegah hapus antrean yang masih aktif (harus dibatalkan dulu)
    if (existing.status === "TERDAFTAR") {
      return NextResponse.json(
        {
          error:
            "Antrean yang masih aktif tidak bisa dihapus. Batalkan terlebih dahulu.",
        },
        { status: 400 }
      );
    }

    await prisma.appointment.delete({
      where: { id: appointmentId },
    });

    return NextResponse.json({ message: "Riwayat berhasil dihapus." });
  } catch (error) {
    console.error("Delete appointment error:", error);
    return NextResponse.json(
      { error: "Gagal menghapus riwayat." },
      { status: 500 }
    );
  }
}
