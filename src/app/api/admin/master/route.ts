import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";

export async function GET() {
  const session = await getSession();
  if (!session || session.role !== "ADMIN") {
    return NextResponse.json({ error: "Akses ditolak." }, { status: 403 });
  }

  try {
    const [polyclinics, doctors] = await Promise.all([
      prisma.polyclinic.findMany({ orderBy: { id: "asc" } }),
      prisma.doctor.findMany({
        include: { polyclinic: true },
        orderBy: { id: "asc" },
      }),
    ]);

    return NextResponse.json({ polyclinics, doctors });
  } catch (error) {
    console.error("Admin master GET error:", error);
    return NextResponse.json({ error: "Gagal memuat master data." }, { status: 500 });
  }
}

export async function POST(req: Request) {
  const session = await getSession();
  if (!session || session.role !== "ADMIN") {
    return NextResponse.json({ error: "Akses ditolak." }, { status: 403 });
  }

  try {
    const body = await req.json();
    const { type } = body;

    if (type === "POLYCLINIC") {
      const { name, code, description } = body;
      if (!name || !code) {
        return NextResponse.json(
          { error: "Nama dan kode poli wajib diisi." },
          { status: 400 }
        );
      }

      const polyclinic = await prisma.polyclinic.create({
        data: {
          name: name.trim(),
          code: code.trim().toUpperCase(),
          description: description?.trim() || null,
        },
      });
      return NextResponse.json({ message: "Poliklinik ditambahkan.", polyclinic });
    }

    if (type === "DOCTOR") {
      const { name, specialty, polyclinicId } = body;
      if (!name || !specialty || !polyclinicId) {
        return NextResponse.json(
          { error: "Nama, spesialisasi, dan poli wajib diisi." },
          { status: 400 }
        );
      }

      const doctor = await prisma.doctor.create({
        data: {
          name: name.trim(),
          specialization: specialty.trim(),
          polyclinicId: Number(polyclinicId),
        },
        include: { polyclinic: true },
      });
      return NextResponse.json({ message: "Dokter ditambahkan.", doctor });
    }

    return NextResponse.json({ error: "Tipe master data tidak valid." }, { status: 400 });
  } catch (error) {
    console.error("Admin master POST error:", error);
    return NextResponse.json({ error: "Gagal menambah master data." }, { status: 500 });
  }
}
