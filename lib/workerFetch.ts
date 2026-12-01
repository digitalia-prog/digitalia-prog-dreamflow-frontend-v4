import "server-only";

// Server-to-server only. Never include this secret in a NEXT_PUBLIC variable.
export async function workerFetch(url: string, init: RequestInit = {}) {
  const secret = process.env.UGC_WORKER_SECRET;
  if (!secret || secret.length < 64) throw new Error("Worker authorization unavailable");
  const headers = new Headers(init.headers);
  headers.set("X-UGC-Worker-Secret", secret);
  return fetch(url, { ...init, headers, redirect: "error" });
}
