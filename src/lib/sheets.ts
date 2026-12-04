import crypto from "crypto";

const SCOPE = "https://www.googleapis.com/auth/spreadsheets";
let cache: { token: string; exp: number } | null = null;

async function getAccessToken(): Promise<string> {
  const now = Math.floor(Date.now() / 1000);
  if (cache && cache.exp - 60 > now) return cache.token;

  const email = process.env.GOOGLE_SA_EMAIL!;
  const key = (process.env.GOOGLE_SA_PRIVATE_KEY ?? "").replace(/\\n/g, "\n");
  const header = Buffer.from(JSON.stringify({ alg: "RS256", typ: "JWT" })).toString("base64url");
  const claims = Buffer.from(JSON.stringify({
    iss: email,
    scope: SCOPE,
    aud: "https://oauth2.googleapis.com/token",
    iat: now,
    exp: now + 3600,
  })).toString("base64url");
  const unsigned = `${header}.${claims}`;
  const sig = crypto.createSign("RSA-SHA256").update(unsigned).sign(key, "base64url");

  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion: `${unsigned}.${sig}`,
    }),
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`Token Google gagal: ${res.status}`);
  const data = await res.json();
  cache = { token: data.access_token, exp: now + data.expires_in };
  return data.access_token;
}

const base = () =>
  `https://sheets.googleapis.com/v4/spreadsheets/${process.env.GOOGLE_SHEET_ID}/values`;

export async function readRange(range: string): Promise<string[][]> {
  const token = await getAccessToken();
  const res = await fetch(`${base()}/${encodeURIComponent(range)}`, {
    headers: { Authorization: `Bearer ${token}` },
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`Baca Sheet gagal: ${res.status}`);
  const data = await res.json();
  return (data.values ?? []) as string[][];
}

export async function appendRow(range: string, row: string[]): Promise<void> {
  const token = await getAccessToken();
  const res = await fetch(
    `${base()}/${encodeURIComponent(range)}:append?valueInputOption=RAW&insertDataOption=INSERT_ROWS`,
    {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify({ values: [row] }),
      cache: "no-store",
    }
  );
  if (!res.ok) throw new Error(`Tulis Sheet gagal: ${res.status}`);
}
