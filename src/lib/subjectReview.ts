import { readRange, appendRow } from "./sheets";

export type FacultyOpt = { faculty: string; programs: string[]; subjects: string[] };
export type ReviewRow = {
  ts: string; nama: string; faculty: string; major: string;
  subject: string; rating: number; review: string;
};

const cell = (r: string[], i: number) => (r[i] ?? "").toString().trim();

export async function loadOptions(): Promise<FacultyOpt[]> {
  const [fac, prog, subj] = await Promise.all([
    readRange("Faculty!A2:A"),
    readRange("Program!A2:D"),
    readRange("Subjek!A2:D"),
  ]);
  const map = new Map<string, { programs: Set<string>; subjects: Set<string> }>();
  fac.forEach(r => {
    const n = cell(r, 0);
    if (n) map.set(n, { programs: new Set(), subjects: new Set() });
  });
  prog.forEach(r => {
    const o = map.get(cell(r, 0)); const label = cell(r, 3);
    if (o && label) o.programs.add(label);
  });
  subj.forEach(r => {
    const o = map.get(cell(r, 0)); const label = cell(r, 3);
    if (o && label) o.subjects.add(label);
  });
  return [...map.entries()]
    .map(([faculty, o]) => ({ faculty, programs: [...o.programs], subjects: [...o.subjects] }))
    .filter(o => o.programs.length || o.subjects.length);
}

export async function loadReviews(): Promise<ReviewRow[]> {
  const rows = await readRange("Review!A2:G");
  return rows
    .filter(r => cell(r, 2))
    .map(r => ({
      ts: cell(r, 0),
      nama: cell(r, 1),
      faculty: cell(r, 2),
      major: cell(r, 3),
      subject: cell(r, 4),
      rating: parseInt(cell(r, 5), 10) || 0,
      review: cell(r, 6),
    }));
}

export type NewReview = {
  nama: string; faculty: string; major: string;
  subject: string; rating: number; review: string;
};

/** Mengembalikan pesan error, atau null jika berhasil disimpan. */
export async function saveReview(input: NewReview): Promise<string | null> {
  const opts = await loadOptions();
  const fac = opts.find(o => o.faculty === input.faculty);
  if (!fac) return "Faculty tidak valid.";
  if (fac.programs.length && !fac.programs.includes(input.major)) return "Major tidak valid.";
  if (fac.subjects.length && !fac.subjects.includes(input.subject)) return "Subject tidak valid.";
  if (!input.nama || input.nama.length > 100) return "Nama wajib diisi (maks. 100 karakter).";
  if (!(input.rating >= 1 && input.rating <= 5)) return "Rating wajib 1 sampai 5.";
  if (input.review.length > 2000) return "Review maksimal 2000 karakter.";

  await appendRow("Review!A:G", [
    new Date().toISOString(),
    input.nama,
    input.faculty,
    input.major,
    input.subject,
    String(input.rating),
    input.review,
  ]);
  return null;
}
