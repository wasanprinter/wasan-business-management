export async function onRequest(context: { request: Request }): Promise<Response> {
  const WORKER_ORIGIN = "https://wasan-business-management.wasanprinter9.workers.dev";
  const incoming = new URL(context.request.url);
  const target = new URL(incoming.pathname + incoming.search, WORKER_ORIGIN);
  const headers = new Headers(context.request.headers); headers.delete("host"); headers.delete("origin");
  try { return await fetch(new Request(target.toString(), { method: context.request.method, headers, body: ["GET","HEAD"].includes(context.request.method) ? undefined : context.request.body, redirect: "manual" })); }
  catch { return Response.json({error:"api_connection_failed"},{status:502}); }
}