# BotCost.dev

See which AI bots are crawling your site and what that bandwidth costs you, then generate ready-to-paste block rules.

Live: https://botcost.dev

## What it does

- Drop in a server log (Nginx, Apache, Cloudflare CSV or Vercel JSON, up to 50 MB).
- Matches requests against 19 known AI crawler fingerprints (GPTBot, ClaudeBot, CCBot, Bytespider and more), using user-agent tokens and, where published, IP ranges.
- Estimates bandwidth and compute cost for the period and projects it monthly and yearly.
- Generates block rules for Cloudflare WAF (Free and Pro), Nginx, Next.js middleware and robots.txt.

## Privacy

Log analysis runs entirely in your browser. The log file is read with the FileReader API and never sent anywhere. Apart from loading web fonts from Google Fonts, the only network request the app makes is the optional email sign-up, which sends just the email address.

### Email waitlist

- Optional. Nothing is sent unless you type your email on the pricing or sign-up page and submit it.
- Stored: your email address and the date you signed up, in a Cloudflare D1 database. Nothing else (no IP address, no log data, no tracking).
- Used only to email you about BotCost updates. Never sold or shared.
- To be removed, reply to any update email and your address will be deleted.

## Project layout

| File | Purpose |
|---|---|
| `index.html` | Landing page |
| `analyze.html` | The analyzer: parser, bot database, cost model and rule generator in one file |
| `pricing.html` | Free vs Pro comparison, with the Pro early-access form |
| `signup.html` | Pro early-access sign-up |
| `signup.js` | Posts the sign-up email to the Worker |
| `404.html` | Real 404 page (without it, Cloudflare Pages serves `index.html` with a 200 for every unknown path) |
| `site.css` | Shared styles |
| `worker.js` | Cloudflare Worker that stores email sign-ups in D1 |
| `schema.sql` | D1 table for the sign-ups |
| `wrangler.toml.example` | Worker config template |
| `_redirects` | Cloudflare Pages routing |

## Run it yourself

The analyzer is static HTML with no build step. Open `analyze.html` in a browser, or host the folder on any static host.

For the optional email sign-up:

1. Create a D1 database and apply `schema.sql`.
2. Copy `wrangler.toml.example` to `wrangler.toml` and fill in your database ID and domain.
3. Deploy with `npx wrangler deploy`.

## Public data

Anonymized bot and probe traffic from botcost.dev itself (CC BY 4.0) is in [`data/`](data/), and also on [Hugging Face](https://huggingface.co/datasets/forgottenl5/small-site-bot-probes-2026) and [Kaggle](https://www.kaggle.com/datasets/forgottenl5/bot-and-secret-probe-traffic-on-a-small-website). The [starter notebook](https://www.kaggle.com/code/forgottenl5/what-actually-hits-a-small-website) (copy in [`kaggle/`](kaggle/)) walks through it in about 10 minutes. Write-up: [Half the AI Crawlers Hitting My Tiny Site Were Fakes](https://botcost.dev/blog/fake-ai-crawlers).

## Contributing

Bot fingerprints change often. Issues and pull requests that add or correct bots in the `BOTS` list in `analyze.html` are welcome; please include a link to the operator's published user agent or IP list.

## License

MIT
