// J Church relay for a Home Screen widget.
// Keeps your 511 token in a Cloudflare secret named TOKEN_511 and returns
// a small JSON summary of the next trains at Church & 18th, both directions.
// Data: 511.org

// 511 stop codes (same as the SFMTA stop IDs).
const STOPS = {
  downtown: "16213", // Right Of Way/18th St, inbound platform inside Dolores Park
  outbound: "13987", // Church St & 18th St, outbound island on Church St
};

// Seconds a result is reused. 2 calls to 511 per refill, so 120 s keeps
// the relay under 511's default limit of 60 requests an hour.
const TTL = 120;

export default {
  async fetch(request, env, ctx) {
    const cache = caches.default;
    const key = new Request(new URL("/v1", request.url).toString());
    const hit = await cache.match(key);
    if (hit) return hit;

    if (!env.TOKEN_511) return reply({ error: "The TOKEN_511 secret is not set" });

    try {
      const [downtown, outbound] = await Promise.all([
        visits(env.TOKEN_511, STOPS.downtown),
        visits(env.TOKEN_511, STOPS.outbound),
      ]);
      const res = reply({ at: Date.now(), source: "511.org", downtown, outbound }, TTL);
      ctx.waitUntil(cache.put(key, res.clone()));
      return res;
    } catch (e) {
      // Only fixed messages are thrown below, so the token never shows up here.
      return reply({ error: e instanceof RelayError ? e.message : "The relay could not reach 511" });
    }
  },
};

class RelayError extends Error {}

async function visits(token, code) {
  const url = "https://api.511.org/transit/StopMonitoring?agency=SF&format=json&stopcode=" + code + "&api_key=" + token;
  const r = await fetch(url);
  if (!r.ok) throw new RelayError("511 answered HTTP " + r.status);

  let data;
  try {
    data = JSON.parse((await r.text()).replace(/^\uFEFF/, "")); // 511 starts its JSON with a byte-order mark
  } catch {
    throw new RelayError("511 sent something that is not JSON");
  }

  let delivery = data?.ServiceDelivery?.StopMonitoringDelivery;
  if (Array.isArray(delivery)) delivery = delivery[0];
  const list = Array.isArray(delivery?.MonitoredStopVisit) ? delivery.MonitoredStopVisit : [];

  let stopName = null;
  const trains = list
    .map((v) => v?.MonitoredVehicleJourney)
    .filter(Boolean)
    .map((j) => {
      const call = j.MonitoredCall || {};
      const loc = j.VehicleLocation || {};
      stopName = stopName || call.StopPointName || null;
      return {
        line: j.LineRef ?? null,
        dest: call.DestinationDisplay || j.DestinationName || null,
        aimed: ms(call.AimedArrivalTime || call.AimedDepartureTime),          // scheduled
        expected: ms(call.ExpectedArrivalTime || call.ExpectedDepartureTime), // live prediction
        vehicle: j.VehicleRef || null,
        lat: num(loc.Latitude),
        lon: num(loc.Longitude),
      };
    })
    .filter((t) => t.expected || t.aimed)
    .sort((a, b) => (a.expected || a.aimed) - (b.expected || b.aimed))
    .slice(0, 8);

  return { stopCode: code, stopName, trains };
}

const ms = (s) => { const t = s ? Date.parse(s) : NaN; return Number.isFinite(t) ? t : null; };
const num = (s) => { const n = parseFloat(s); return Number.isFinite(n) ? n : null; };

// Always HTTP 200: the widget reads the "error" field instead of a status code.
function reply(body, ttl = 0) {
  return new Response(JSON.stringify(body), {
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": ttl ? "public, max-age=" + ttl : "no-store",
    },
  });
}
