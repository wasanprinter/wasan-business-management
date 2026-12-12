export async function onRequest(context: {
  request: Request;
}): Promise<Response> {
  const WORKER_ORIGIN =
    "https://wasan-business-management.wasanprinter9.workers.dev";

  const incoming = new URL(context.request.url);
  const target = new URL(
    incoming.pathname + incoming.search,
    WORKER_ORIGIN
  );

  const headers = new Headers(context.request.headers);
  headers.delete("host");

  const proxyRequest = new Request(target.toString(), {
    method: context.request.method,
    headers,
    body:
      context.request.method === "GET" ||
      context.request.method === "HEAD"
        ? undefined
        : context.request.body,
    redirect: "manual",
  });

  try {
    return await fetch(proxyRequest);
  } catch {
    return new Response(
      JSON.stringify({ error: "api_connection_failed" }),
      {
        status: 502,
        headers: {
          "content-type": "application/json; charset=utf-8",
          "cache-control": "no-store",
        },
      }
    );
  }
}
