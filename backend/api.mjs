/** The site's own /api routes: Google sign-in, payments and the contact form.
 *  Every one answers honestly in the site's current state: no Google OAuth
 *  credentials and no payment provider are connected, so sign-in and checkout
 *  report that in a human-readable way instead of failing silently. */

const CONTACT_HOURLY_LIMIT = 5;
const HOUR = 3_600_000;

function isBrowser(request) {
  const accept = request.headers.get("accept") || "";
  return /text\/html/i.test(accept);
}

function json(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json; charset=utf-8" },
  });
}

function configured(client, names) {
  if (!client) return false;
  return names.every((name) => Boolean(client[name]?.trim()));
}

/** GET /api/auth/config — public, probe safe. */
function authConfig(env) {
  const ready = configured(env, ["GOOGLE_CLIENT_ID", "GOOGLE_CLIENT_SECRET"]);
  return json({ sign_in_ready: ready });
}

/** GET /api/pay/config — public, probe safe. */
function payConfig(env) {
  const ready = configured(env, ["PAYMENT_PROVIDER"]);
  return json({ payments_ready: ready, project: env.SHIPSITE_PROJECT_ID || "" });
}

/** The contact form: store it in D1 and say so. Rate limited per email. */
async function contactMessage(request, env) {
  if (env.DB) {
    const body = await request.json().catch(() => ({}));
    const email = String(body.email ?? "").trim().toLowerCase();
    const message = String(body.message ?? "").trim();
    if (!email || !message) return json({ error: "invalid_request" }, 400);
    const started = Date.now();
    const prior = await env.DB.prepare(
      "SELECT COUNT(*) AS n FROM shipsite_contact_messages WHERE email = ? AND created_at > ?",
    )
      .bind(email, started - HOUR)
      .first();
    if (Number(prior?.n ?? 0) >= CONTACT_HOURLY_LIMIT) {
      return json({ error: "rate_limited" }, 429);
    }
    await env.DB.prepare(
      "INSERT INTO shipsite_contact_messages (id, email, message, created_at) VALUES (?, ?, ?, ?)",
    )
      .bind(`msg_${started}_${Math.random().toString(36).slice(2, 10)}`, email, message, started)
      .run();
    return json({ ok: true });
  }
  return json({ ok: false, error: "storage_not_configured" }, 503);
}

function notAuthenticated() {
  return json({ error: "not_authenticated" }, 401);
}

function paymentsNotConfigured(request) {
  // A person clicking the address gets a page, not raw JSON.
  if (isBrowser(request)) return new Response(null, { status: 302, headers: { location: "/pricing/" } });
  return json({ error: "payments_not_configured" }, 503);
}

/** One handler for every /api route the Worker owns; null means "not one of ours". */
export async function handleApiRoute(request, env, ctx) {
  const url = new URL(request.url);
  const path = url.pathname.replace(/\/+$/, "") || "/";
  const method = request.method.toUpperCase();
  const get = (m) => (method === m ? 1 : 0);

  if (path === "/api/auth/config" && get("GET")) return authConfig(env);
  if (path === "/api/pay/config" && get("GET")) return payConfig(env);

  if (path === "/api/auth/google/start") {
    if (isBrowser(request)) {
      return new Response(null, { status: 302, headers: { location: "/?sign_in=google_auth_not_configured" } });
    }
    return json({ error: "google_auth_not_configured" }, 409);
  }
  if (path === "/api/auth/google/callback") {
    return json({ error: "google_auth_not_configured" }, 409);
  }
  if (path === "/api/auth/me" && get("GET")) return notAuthenticated();
  if (path === "/api/auth/logout" && get("POST")) return notAuthenticated();

  if (path === "/api/pay/status" && get("GET")) return notAuthenticated();

  // Checkout, its return and portal addresses, and the webhook: the payment
  // provider is not connected, so none of these can do anything real.
  if (path === "/api/pay/checkout" && get("GET")) return paymentsNotConfigured(request);
  if (path === "/api/pay/return" && get("GET")) return paymentsNotConfigured(request);
  if (path === "/api/pay/portal" && get("GET")) return paymentsNotConfigured(request);
  if (path === "/api/pay/checkout" && get("POST")) return paymentsNotConfigured(request);
  if (path === "/api/pay/webhook" && get("POST")) return paymentsNotConfigured(request);

  // Plans a checkout would charge: empty until a provider is connected.
  if (path === "/api/pay/plan") {
    if (get("GET") && !isBrowser(request)) {
      return json({ plans: [], payments_ready: false });
    }
    return paymentsNotConfigured(request);
  }

  if (path === "/api/_site/contact" && get("POST")) return await contactMessage(request, env);

  // The measurement kit reports events here (page_view, task_start, task_complete,
  // export, paywall_shown…): a fire-and-forget POST. The site has no event store of
  // its own, so acknowledge the delivery and drain the body rather than letting it
  // fall through to the assets layer. The kit never reads a body back (it cancels
  // the response body), so 204 with no body is the honest, light answer.
  if (path === "/api/_site/events" && get("POST")) {
    await request.body?.cancel().catch(() => {});
    return new Response(null, { status: 204 });
  }

  return null;
}
