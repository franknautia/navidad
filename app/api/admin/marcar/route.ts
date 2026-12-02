import { NextResponse } from "next/server";
import { promises as fs } from "fs";
import path from "path";

// Guarda el marcado del video en public/demo. Solo funciona en local (npm run dev):
// en Vercel el sistema de archivos es de solo lectura, así que se descarga y se sube al repo.
export async function POST(req: Request) {
  const body = (await req.json()) as { marks: unknown; positions: unknown };
  if (process.env.VERCEL) return NextResponse.json({ error: "En Vercel no se puede escribir; usa Descargar" }, { status: 400 });
  const dir = path.join(process.cwd(), "public", "demo");
  await fs.writeFile(path.join(dir, "marks.json"), JSON.stringify(body.marks, null, 1));
  await fs.writeFile(path.join(dir, "positions.json"), JSON.stringify(body.positions));
  return NextResponse.json({ ok: true });
}
