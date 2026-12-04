import { loadOptions, loadReviews, type ReviewRow } from "../../lib/subjectReview";
import ReviewForm from "./ReviewForm";

export const dynamic = "force-dynamic";

const fmtDate = (iso: string) => {
  const d = new Date(iso);
  return isNaN(d.getTime())
    ? ""
    : new Intl.DateTimeFormat("id-ID", {
        timeZone: "Australia/Sydney", day: "numeric", month: "short", year: "numeric",
      }).format(d);
};

const stars = (n: number) => "★".repeat(n) + "☆".repeat(Math.max(0, 5 - n));

export default async function Page() {
  const [faculties, reviews] = await Promise.all([loadOptions(), loadReviews()]);

  const grouped: Record<string, Record<string, ReviewRow[]>> = {};
  for (const r of reviews) {
    const subj = r.subject || "Subject belum dipilih";
    grouped[r.faculty] ??= {};
    (grouped[r.faculty][subj] ??= []).push(r);
  }
  const siteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY ?? "";

  return (
    <main className="mx-auto max-w-4xl space-y-10 px-4 py-10">
      <header>
        <h1 className="text-3xl font-bold text-[#0e0e33]">Subject Review</h1>
        <p className="mt-2 text-gray-600">
          Bagikan pengalaman Anda tentang subject di UoM. Review langsung tampil setelah dikirim.
        </p>
      </header>

      <section className="rounded-xl bg-white p-6 shadow">
        <h2 className="mb-4 text-xl font-semibold">Tulis Review</h2>
        <ReviewForm faculties={faculties} siteKey={siteKey} />
      </section>

      <section className="space-y-6">
        <h2 className="text-xl font-semibold">Review Terbaru</h2>
        {Object.keys(grouped).length === 0 && <p className="text-gray-500">Belum ada review.</p>}
        {Object.keys(grouped).sort().map(f => (
          <details key={f} open className="rounded-xl bg-white p-4 shadow">
            <summary className="cursor-pointer text-lg font-bold text-[#0e0e33]">{f}</summary>
            <div className="mt-3 space-y-4">
              {Object.keys(grouped[f]).sort().map(s => {
                const list = [...grouped[f][s]].sort((a, b) => b.ts.localeCompare(a.ts));
                const rated = list.filter(r => r.rating);
                const avg = rated.length ? rated.reduce((t, r) => t + r.rating, 0) / rated.length : 0;
                return (
                  <details key={s} className="ml-2">
                    <summary className="cursor-pointer font-semibold">
                      {s}{" "}
                      <span className="text-sm font-normal text-gray-500">
                        ({list.length} review{rated.length ? `, rata-rata ${avg.toFixed(1)}` : ""})
                      </span>
                    </summary>
                    <div className="mt-3 space-y-3">
                      {list.map((r, i) => (
                        <article key={i} className="rounded-lg bg-gray-50 p-4">
                          <div className="flex flex-wrap items-center gap-2 text-sm">
                            <strong>{r.nama || "Anonim"}</strong>
                            <span className="text-orange-500">{stars(r.rating)}</span>
                            <span className="text-gray-500">{fmtDate(r.ts)}</span>
                          </div>
                          {r.major && <p className="mt-1 text-xs text-gray-500">{r.major}</p>}
                          {r.review && <p className="mt-2 whitespace-pre-line">{r.review}</p>}
                        </article>
                      ))}
                    </div>
                  </details>
                );
              })}
            </div>
          </details>
        ))}
      </section>
    </main>
  );
}
