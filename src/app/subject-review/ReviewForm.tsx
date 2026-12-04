"use client";

import { useMemo, useRef, useState, type FormEvent } from "react";
import Script from "next/script";
import type { FacultyOpt } from "../../lib/subjectReview";

declare global {
  interface Window {
    turnstile?: { reset: () => void };
  }
}

const inp = "w-full rounded-md border border-gray-300 px-3 py-2";
const RATING_TEXT = ["", "Sangat buruk", "Buruk", "Cukup", "Baik", "Sangat baik"];

export default function ReviewForm({
  faculties,
  siteKey,
}: {
  faculties: FacultyOpt[];
  siteKey: string;
}) {
  const [faculty, setFaculty] = useState("");
  const [sending, setSending] = useState(false);
  const [msg, setMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const current = useMemo(() => faculties.find(f => f.faculty === faculty), [faculties, faculty]);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSending(true);
    setMsg(null);
    const data = Object.fromEntries(new FormData(e.currentTarget));
    try {
      const res = await fetch("/api/subject-review", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      const json = await res.json().catch(() => ({}));
      if (res.ok) {
        setMsg({ type: "ok", text: "Terima kasih! Review Anda sudah tampil." });
        formRef.current?.reset();
        setFaculty("");
      } else {
        setMsg({ type: "err", text: json.error ?? "Gagal mengirim review." });
      }
    } catch {
      setMsg({ type: "err", text: "Koneksi bermasalah. Silakan coba lagi." });
    } finally {
      window.turnstile?.reset();
      setSending(false);
    }
  }

  return (
    <form ref={formRef} onSubmit={onSubmit} className="space-y-4">
      <div>
        <label className="mb-1 block text-sm font-medium">Nama</label>
        <input name="nama" required maxLength={100} className={inp} />
      </div>

      <div>
        <label className="mb-1 block text-sm font-medium">Faculty</label>
        <select
          name="faculty"
          required
          value={faculty}
          onChange={e => setFaculty(e.target.value)}
          className={inp}
        >
          <option value="">Pilih faculty</option>
          {faculties.map(f => (
            <option key={f.faculty} value={f.faculty}>{f.faculty}</option>
          ))}
        </select>
      </div>

      {current && current.programs.length > 0 && (
        <div key={`maj-${faculty}`}>
          <label className="mb-1 block text-sm font-medium">Major / Program</label>
          <input name="major" list="programs" required placeholder="Ketik untuk mencari" className={inp} />
          <datalist id="programs">
            {current.programs.map(p => <option key={p} value={p} />)}
          </datalist>
        </div>
      )}

      {current && current.subjects.length > 0 && (
        <div key={`sub-${faculty}`}>
          <label className="mb-1 block text-sm font-medium">Subject</label>
          <input
            name="subject"
            list="subjects"
            required
            placeholder="Ketik nama atau kode subject untuk mencari"
            className={inp}
          />
          <datalist id="subjects">
            {current.subjects.map(s => <option key={s} value={s} />)}
          </datalist>
        </div>
      )}

      <div>
        <label className="mb-1 block text-sm font-medium">Rating</label>
        <select name="rating" required defaultValue="" className={inp}>
          <option value="" disabled>Pilih rating</option>
          {[5, 4, 3, 2, 1].map(n => (
            <option key={n} value={n}>{n} - {RATING_TEXT[n]}</option>
          ))}
        </select>
      </div>

      <div>
        <label className="mb-1 block text-sm font-medium">Review (opsional)</label>
        <textarea name="review" rows={5} maxLength={2000} className={inp} />
      </div>

      <div className="cf-turnstile" data-sitekey={siteKey} />
      <Script src="https://challenges.cloudflare.com/turnstile/v0/api.js" strategy="afterInteractive" />

      <button
        type="submit"
        disabled={sending}
        className="rounded-md bg-[#7a9a5f] px-5 py-2 font-semibold text-white disabled:opacity-60"
      >
        {sending ? "Mengirim..." : "Kirim Review"}
      </button>

      {msg && (
        <p className={msg.type === "ok" ? "text-green-700" : "text-red-600"}>{msg.text}</p>
      )}
    </form>
  );
}
