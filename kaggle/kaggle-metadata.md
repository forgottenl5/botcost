# Kaggle metadata: Bot and Secret-Probe Traffic on a Small Website

Copy each block into the matching field on the dataset's Settings and Data Card pages.

## Subtitle
One month of real bot, scanner and fake-AI-crawler traffic on a tiny static site

## Provenance
**Source:** Cloudflare analytics for botcost.dev, a static site with about two human visitors a day.
**Collection:** 30-day tables use Cloudflare's request-level analytics (httpRequestsAdaptiveGroups) for Nov 5 00:00 to Dec 4 19:00 UTC, external traffic only. Cloudflare's free plan samples this data at about 10%, so `requests_est` values are estimates in steps of 10. Daily totals use Cloudflare's unsampled daily rollups (httpRequests1dGroups) from launch on May 11, 2026. No IP addresses or personal data are included.

---

## File descriptions

**probe_paths_30d.csv**
Every requested path that is not a real page on the site, with its class, estimated request count, HTTP methods and the status codes the site returned.

**user_agents_30d.csv**
The 150 most common user agents (about 90% of all requests), with a class for each and how many of their requests went to probe paths.

**class_crosstab_30d.csv**
Requests counted by path class and user-agent class together. Use it to see what kind of client sends what kind of request.

**ai_crawler_names_30d.csv**
Requests whose user agent claimed an AI crawler name (GPTBot, Amazonbot, PerplexityBot and others), and how many of those went to probe paths.

**daily_mix_30d.csv**
Requests per day by path class for the 30-day window.

**daily_totals_since_launch.csv**
Unsampled daily totals since the site launched: requests, page views, unique IPs, Cloudflare threat count and bytes served.

**README.md**
Full dataset card: findings, class definitions, collection method and caveats.

---

## Column descriptions

### probe_paths_30d.csv
- `path`: the URL path requested, exactly as received (encoded variants kept)
- `path_class`: secret_or_vuln_probe, ai_tool_probe, guessed_page or other (real site pages are excluded)
- `requests_est`: estimated number of requests in the window (sampled, steps of 10)
- `methods`: HTTP methods seen for this path, space-separated
- `response_statuses`: HTTP status codes the site returned, space-separated

### user_agents_30d.csv
- `user_agent`: the full User-Agent header
- `ua_class`: browser_like, script_or_library, empty, malformed_or_odd, declared_scanner, claims_ai_crawler, claims_search_crawler, other_declared_bot or link_preview
- `requests_est`: estimated requests from this user agent
- `probe_requests_est`: estimated requests from this user agent that went to probe paths

### class_crosstab_30d.csv
- `path_class`: site, secret_or_vuln_probe, ai_tool_probe, guessed_page or other
- `ua_class`: user-agent class (see user_agents_30d.csv)
- `requests_est`: estimated requests for this combination

### ai_crawler_names_30d.csv
- `claimed_name`: the AI crawler name found in the user agent
- `requests_est`: estimated requests claiming that name
- `requests_to_probe_paths_est`: estimated requests claiming that name that asked for probe paths (a strong sign of a fake)

### daily_mix_30d.csv
- `date`: UTC date
- `site_pages`, `secret_or_vuln_probe`, `ai_tool_probe`, `guessed_page`, `other`: estimated requests of each path class that day

### daily_totals_since_launch.csv
- `date`: UTC date
- `requests`: total requests (unsampled)
- `pageviews`: requests Cloudflare counted as page views
- `unique_ips`: distinct client IPs, bots included
- `cloudflare_threats`: requests Cloudflare flagged as threats
- `bytes_served`: bytes sent to clients

---

## Notebook
Title: **What actually hits a small website? A 10-minute tour**
File: what-hits-a-small-website.ipynb (attach to this dataset when creating the notebook)
