import { NextResponse } from "next/server";
import { saveReview } from "../../../lib/subjectReview";

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => null);
    if (!body) return NextResponse.json({ error: "Data tidak valid." }, { status: 400 });

    const params = new URLSearchParams();
    params.set("secret", process.env.TURNSTILE_SECRET_KEY ?? "");
    params.set("response", String(body["cf-turnstile-response"] ?? ""));
    const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
    if (ip) params.set("remoteip", ip);

    const v = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      body: params,
    });
    const vj = await v.json();
    if (!vj.success) {
      return NextResponse.json({ error: "Verifikasi captcha gagal. Silakan coba lagi." }, { status: 400 });
    }

    const error = await saveReview({
      nama: String(body.nama ?? "").trim(),
      faculty: String(body.faculty ?? "").trim(),
      major: String(body.major ?? "").trim(),
      subject: String(body.subject ?? "").trim(),
      rating: Number(body.rating),
      review: String(body.review ?? "").trim(),
    });
    if (error) return NextResponse.json({ error }, { status: 400 });

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Terjadi kesalahan di server." }, { status: 500 });
  }
}
