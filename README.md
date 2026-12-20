# muni-j-widget

Muni J Church widget for iPhone: live trains at Church St & 18th St (next to Dolores Park), in both directions.

## Status

| Part | State |
|---|---|
| Relay (Cloudflare Worker) | Live at `muni-j-widget.vnsparacio.workers.dev` |
| Home Screen widget | First version built (`widget/`), small to extra large |
| Lock Screen widget | First version built: the wide one and the small one below the time, and the line above the time |
| Grayscale widget ("J Church Mono") | Built (`widget-mono/`): a second, separate widget for a black-and-white Home Screen |

![The widget's iPhone sizes, Home Screen and Lock Screen, with sample trains](design/home-screen-widget.png)

The picture uses sample trains to show the layout; the widget itself reads live data.

## How it works

```
511.org  <--  relay (Cloudflare Worker, holds the token)  <--  widget on the iPhone
```

511 SF Bay is the only official source of live Muni data, and it needs a free API token. The widget cannot keep a token safely, so a tiny relay holds it as a secret and hands the widget a small, keyless JSON summary.

The token is never stored in this repo.

## Set up the relay

1. Sign in at [dash.cloudflare.com](https://dash.cloudflare.com) (signing in with GitHub works).
2. Go to Workers & Pages, choose Create, import this repository, and deploy.
3. Open the new Worker's Settings, find Variables and Secrets, and add:
   - Type: Secret
   - Name: `TOKEN_511`
   - Value: your 511 token

Cloudflare's labels may differ slightly. A token comes from [511.org/open-data](https://511.org/open-data) ("Request a Token").

Then open the Worker's address (`muni-j-widget.<your-subdomain>.workers.dev`). It should show JSON like this:

```json
{
  "at": 1797790000000,
  "source": "511.org",
  "downtown": { "stopCode": "16213", "stopName": "...", "trains": [ { "line": "J", "aimed": 0, "expected": 0, "vehicle": "...", "lat": 0, "lon": 0 } ] },
  "outbound": { "stopCode": "13987", "stopName": "...", "trains": [] }
}
```

If something is wrong it shows `{"error": "..."}` instead.

## What the relay returns

- `aimed`: scheduled time at the stop (ms since 1970).
- `expected`: live predicted time. The gap between the two is the delay.
- `lat` / `lon`: where that train is now. Only trains still heading to the stop are listed.
- Results are reused for 2 minutes, which keeps the relay under 511's default limit of 60 requests an hour.

## Stops

| Direction | Stop | Stop ID |
|---|---|---|
| Downtown (inbound) | Right Of Way/18th St, platform inside Dolores Park | 16213 |
| Outbound (to Balboa Park) | Church St & 18th St, island on Church St | 13987 |

## Files

- `src/index.js`: the relay.
- `wrangler.jsonc`: Worker configuration.
- `design/`: the first layout sketches and a picture of the built widget (sample numbers, not live data).
- `widget/widget.js`, `widget/widget.json`: the widget for the Claude app on iPhone. It is installed from Claude, not from this repo; these are a copy for the record.
- `widget-mono/`: "J Church Mono", the same widget redrawn for a tinted or clear (black-and-white) Home Screen, where iOS draws every part in one tone. It uses no color: faint streets, one bold white line, white beads for trains, and a warning sign beside a late train. Picture: `design/home-screen-widget-mono.png`.

## The widget

- A drawn map of the J line with a marker for each train heading to the stop, placed by its GPS position.
- A live countdown to each of the next 4 trains, the scheduled time, and a red "late" flag when a train runs 2 or more minutes behind schedule.
- A Downtown / Outbound switch, a refresh button and the time of the data.
- Trains beyond the edge of the map show as an arrow chip at that edge.
- The widget asks for new data every 6 minutes; iOS decides when it actually reloads. Countdowns tick by themselves in between; train positions move only at a reload.
- Lock Screen, wide: both directions with 2 countdowns each. An up arrow is Downtown, a down arrow is Outbound, and an exclamation mark follows a late train (iOS shows no color there).
- Lock Screen, small and the line above the time: the next Downtown train.

## Credits

Transit data: [511.org](https://511.org).
