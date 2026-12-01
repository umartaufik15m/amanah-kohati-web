/** Akses Upstash Redis lewat REST (env dari integrasi Vercel Marketplace). */
const URL_REDIS = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL || "";
const TOKEN = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN || "";

export const redisAktif = () => Boolean(URL_REDIS && TOKEN);

export type Cmd = (string | number)[];
export async function redis(cmds: Cmd[]): Promise<unknown[]> {
  const r = await fetch(`${URL_REDIS}/pipeline`, {
    method: "POST",
    headers: { Authorization: `Bearer ${TOKEN}`, "Content-Type": "application/json" },
    body: JSON.stringify(cmds),
    cache: "no-store",
  });
  if (!r.ok) throw new Error(`Redis ${r.status}`);
  const j = (await r.json()) as { result?: unknown; error?: string }[];
  const err = j.find((x) => x.error);
  if (err) throw new Error(err.error);
  return j.map((x) => x.result);
}
