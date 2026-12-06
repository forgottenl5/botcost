---
license: cc-by-4.0
pretty_name: Bot and Secret-Probe Traffic on a Small Website (2026)
language:
- en
tags:
- cybersecurity
- web-security
- bots
- ai-crawlers
- web-scanning
- http-logs
size_categories:
- 1K<n<10K
configs:
- config_name: probe_paths_30d
  data_files: probe_paths_30d.csv
  default: true
- config_name: user_agents_30d
  data_files: user_agents_30d.csv
- config_name: class_crosstab_30d
  data_files: class_crosstab_30d.csv
- config_name: ai_crawler_names_30d
  data_files: ai_crawler_names_30d.csv
- config_name: daily_mix_30d
  data_files: daily_mix_30d.csv
- config_name: daily_totals_since_launch
  data_files: daily_totals_since_launch.csv
---

# Bot and Secret-Probe Traffic on a Small Website (2026)

What actually hits a small, low-traffic website. Request paths, user agents and daily totals from [botcost.dev](https://botcost.dev), a static site with about two human visitors a day, collected from Cloudflare analytics.

Write-up: [Half the AI Crawlers Hitting My Tiny Site Were Fakes](https://botcost.dev/blog/fake-ai-crawlers)

Also on Kaggle, with a starter notebook: [dataset](https://www.kaggle.com/datasets/forgottenl5/bot-and-secret-probe-traffic-on-a-small-website) · [notebook](https://www.kaggle.com/code/forgottenl5/what-actually-hits-a-small-website)

## Headline findings (Nov 5 – Dec 4, 2026)

- 23,530 requests; **63% asked for secret files or known vulnerable paths** (`.env`, `.git/config`, cloud keys, WordPress/PHP exploits).
- **AI-tool credentials are now scanner targets:** 300 requests across 23 paths such as `/.claude/.credentials.json`, `/.cursor/mcp.json`, `/.anthropic/config.json`, `/llm/.env` and `/api/model/invoke`, including encoded variants meant to slip past exact-path blocks.
- **Half the "AI crawlers" were impostors:** 280 of 570 requests using a known AI crawler's name went to secret-file paths. Every request claiming to be Amazonbot, Perplexity-User or YouBot did.
- **77% of secret-hunting requests used an ordinary browser user agent**; 1.7% identified as security scanners.
- Real browsers loaded a page about 130 times in the same 30 days.

## Files

| File | Rows | What it holds |
| --- | --- | --- |
| `probe_paths_30d.csv` | 1,092 | Every requested path that is not a real page of the site, with its class, estimated request count, HTTP methods and response statuses seen |
| `user_agents_30d.csv` | 150 | The 150 most frequent user agents (90% of requests), with class, estimated requests and how many went to probe paths |
| `class_crosstab_30d.csv` | 37 | Requests by path class × user-agent class |
| `ai_crawler_names_30d.csv` | 12 | Requests using a known AI crawler's name, and how many of those hit probe paths |
| `daily_mix_30d.csv` | 30 | Requests per day by path class |
| `daily_totals_since_launch.csv` | 208 | Daily requests, page views, unique IPs, Cloudflare threat flags and bytes served, May 11 – Dec 4, 2026 |

### Classes

**Path classes:** `site` (real pages; excluded from `probe_paths_30d.csv`), `secret_or_vuln_probe` (.env, .git, cloud and SSH keys, deploy configs, backups, WordPress/PHP exploits, admin panels), `ai_tool_probe` (configs and keys for Claude, Cursor, OpenAI, Anthropic, Copilot, Continue, MCP and LLM app code), `guessed_page` (common pages the site doesn't have, like `/about` or `/signin`), `other`.

**User-agent classes:** `browser_like`, `script_or_library`, `declared_scanner`, `claims_ai_crawler`, `claims_search_crawler`, `link_preview`, `other_declared_bot`, `empty`, `malformed_or_odd`. A class describes what the user agent *claims*, not what the client is.

## How it was collected

- **30-day tables:** Cloudflare's request-level analytics (`httpRequestsAdaptiveGroups`) for Nov 5 00:00 – Dec 4 19:00 UTC, external traffic only. Cloudflare's free plan samples this data at about 10%, so `requests_est` values are estimates in steps of 10. Treat small counts as rough.
- **Daily totals:** Cloudflare's unsampled daily rollups (`httpRequests1dGroups`). `unique_ips` counts every client, bots included.
- **Classification** is by regular expression on the path and the user agent. It is deliberately simple and will misclassify some requests.

## Caveats

- One site, one month, one network position. This shows what a small site sees, not the internet as a whole.
- Until Dec 4, 2026 the site answered unknown paths with its homepage and HTTP 200, so most probes in this window show status 200. Nothing was exposed; the site has no secrets to serve.
- No IP addresses, query strings, request bodies or cookies are included. Paths and user agents were checked for email addresses, tokens and IP addresses before publishing.

## Use and citation

CC BY 4.0. If you use it, please link to the write-up or this dataset. Corrections and comparisons with your own logs are welcome as issues on [github.com/forgottenl5/botcost](https://github.com/forgottenl5/botcost).
