// "Is this bot real?" checker. Runs in the browser.
// Data: /crawler-ranges.json (official IP lists, refreshed by tools/update_ranges.py).
// Reverse-DNS checks go to Cloudflare's public DNS (cloudflare-dns.com); nothing else leaves the page.
(function () {
  'use strict';

  // UA pattern -> what the bot claims to be. list = keys in crawler-ranges.json, rdns = valid hostname suffixes.
  var BOTS = [
    {re: /GPTBot/i,               name: 'GPTBot',            owner: 'OpenAI',     list: ['gptbot']},
    {re: /OAI-SearchBot/i,        name: 'OAI-SearchBot',     owner: 'OpenAI',     list: ['oai-searchbot']},
    {re: /ChatGPT-User/i,         name: 'ChatGPT-User',      owner: 'OpenAI',     list: ['chatgpt-user']},
    {re: /GoogleOther|Google-InspectionTool|Storebot-Google|AdsBot-Google|Google-CloudVertexBot/i,
                                  name: 'Google special crawler', owner: 'Google', list: ['google-special', 'googlebot'], rdns: ['google.com', 'googlebot.com']},
    {re: /Google-Read-Aloud|FeedFetcher-Google|Google-Site-Verification|Google-Extended/i,
                                  name: 'Google fetcher',    owner: 'Google',     list: ['google-fetchers', 'google-special', 'googlebot'], rdns: ['google.com', 'googlebot.com', 'googleusercontent.com']},
    {re: /Googlebot/i,            name: 'Googlebot',         owner: 'Google',     list: ['googlebot'], rdns: ['googlebot.com', 'google.com']},
    {re: /bingbot|BingPreview|msnbot/i, name: 'Bingbot',     owner: 'Microsoft',  list: ['bingbot'], rdns: ['search.msn.com']},
    {re: /Perplexity-User/i,      name: 'Perplexity-User',   owner: 'Perplexity', list: ['perplexity-user']},
    {re: /PerplexityBot/i,        name: 'PerplexityBot',     owner: 'Perplexity', list: ['perplexitybot']},
    {re: /Applebot/i,             name: 'Applebot',          owner: 'Apple',      list: ['applebot'], rdns: ['applebot.apple.com']},
    {re: /DuckAssistBot/i,        name: 'DuckAssistBot',     owner: 'DuckDuckGo', list: ['duckassistbot']},
    {re: /DuckDuckBot/i,          name: 'DuckDuckBot',       owner: 'DuckDuckGo', list: ['duckduckbot']},
    {re: /CCBot/i,                name: 'CCBot',             owner: 'Common Crawl', list: ['ccbot'], rdns: ['crawl.commoncrawl.org']},
    {re: /Amazonbot/i,            name: 'Amazonbot',         owner: 'Amazon',     rdns: ['crawl.amazonbot.amazon']},
    {re: /YandexBot|YandexImages|Yandex/i, name: 'YandexBot', owner: 'Yandex',    rdns: ['yandex.ru', 'yandex.net', 'yandex.com']},
    {re: /Baiduspider/i,          name: 'Baiduspider',       owner: 'Baidu',      rdns: ['baidu.com', 'baidu.jp']},
    {re: /ClaudeBot|Claude-User|Claude-SearchBot|anthropic-ai/i, name: 'Claude crawler', owner: 'Anthropic', list: ['claude']},
    {re: /meta-externalagent|meta-externalfetcher|FacebookBot/i, name: 'Meta crawler', owner: 'Meta'},
    {re: /Bytespider/i,           name: 'Bytespider',        owner: 'ByteDance'},
    {re: /YouBot/i,               name: 'YouBot',            owner: 'You.com'},
    {re: /Diffbot/i,              name: 'Diffbot',           owner: 'Diffbot'},
    {re: /cohere-ai/i,            name: 'cohere-ai',         owner: 'Cohere'},
    {re: /AhrefsBot/i,            name: 'AhrefsBot',         owner: 'Ahrefs'},
    {re: /SemrushBot/i,           name: 'SemrushBot',        owner: 'Semrush'},
    {re: /MistralAI-User/i,       name: 'MistralAI-User',    owner: 'Mistral'}
  ];

  var RANGES = null, RANGES_DATE = '';
  var $ = function (id) { return document.getElementById(id); };
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return {'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]; }); }

  // ---------- IP parsing and CIDR matching (IPv4 + IPv6) ----------
  function parseV4(s) {
    var p = s.split('.'); if (p.length !== 4) return null;
    var n = 0n;
    for (var i = 0; i < 4; i++) { if (!/^\d{1,3}$/.test(p[i]) || +p[i] > 255) return null; n = (n << 8n) + BigInt(+p[i]); }
    return {v: 4, n: n, bits: 32};
  }
  function parseV6(s) {
    if (s.indexOf(':') < 0) return null;
    var zone = s.indexOf('%'); if (zone >= 0) s = s.slice(0, zone);
    var v4tail = null, m = s.match(/^(.*:)(\d+\.\d+\.\d+\.\d+)$/);
    if (m) { v4tail = parseV4(m[2]); if (!v4tail) return null; s = m[1] + '0:0'; }
    var halves = s.split('::'); if (halves.length > 2) return null;
    var head = halves[0] ? halves[0].split(':') : [], tail = halves.length === 2 && halves[1] ? halves[1].split(':') : [];
    var fill = 8 - head.length - tail.length;
    if ((halves.length === 1 && fill !== 0) || fill < 0) return null;
    var groups = head.concat(new Array(halves.length === 2 ? fill : 0).fill('0'), tail), n = 0n;
    for (var i = 0; i < 8; i++) { if (!/^[0-9a-f]{1,4}$/i.test(groups[i])) return null; n = (n << 16n) + BigInt(parseInt(groups[i], 16)); }
    if (v4tail) n = (n & ~0xffffffffn) | v4tail.n;
    return {v: 6, n: n, bits: 128};
  }
  function parseIP(s) { s = (s || '').trim().replace(/^\[|\]$/g, ''); return parseV4(s) || parseV6(s); }
  function inCidr(ip, cidr) {
    var parts = cidr.split('/'), net = parseIP(parts[0]); if (!net || net.v !== ip.v) return false;
    var len = BigInt(+parts[1]), shift = BigInt(ip.bits) - len;
    return (ip.n >> shift) === (net.n >> shift);
  }
  function listsContaining(ip) {
    var hits = [];
    if (!RANGES) return hits;
    Object.keys(RANGES).forEach(function (k) {
      if (RANGES[k].prefixes.some(function (c) { return inCidr(ip, c); })) hits.push(k);
    });
    return hits;
  }

  // ---------- reverse DNS with forward confirmation (DNS-over-HTTPS) ----------
  function revName(ip) {
    if (ip.v === 4) { var o = []; for (var i = 0; i < 4; i++) o.unshift(Number((ip.n >> BigInt(8 * (3 - i))) & 255n)); return o.join('.') + '.in-addr.arpa'; }
    var hex = ip.n.toString(16).padStart(32, '0'); return hex.split('').reverse().join('.') + '.ip6.arpa';
  }
  function doh(name, type) {
    return fetch('https://cloudflare-dns.com/dns-query?name=' + encodeURIComponent(name) + '&type=' + type,
      {headers: {accept: 'application/dns-json'}}).then(function (r) { return r.json(); })
      .then(function (j) { return (j.Answer || []).filter(function (a) { return a.type === {PTR: 12, A: 1, AAAA: 28}[type]; }).map(function (a) { return a.data.replace(/\.$/, ''); }); });
  }
  function rdnsCheck(ip, suffixes) {
    return doh(revName(ip), 'PTR').then(function (hosts) {
      var host = hosts.find(function (h) { return suffixes.some(function (s) { return h === s || h.endsWith('.' + s); }); });
      if (!host) return {ok: false, host: hosts[0] || null, why: hosts.length ? 'reverse DNS points to ' + hosts[0] : 'no reverse DNS record'};
      return doh(host, ip.v === 4 ? 'A' : 'AAAA').then(function (addrs) {
        var back = addrs.some(function (a) { var p = parseIP(a); return p && p.n === ip.n; });
        return back ? {ok: true, host: host} : {ok: false, host: host, why: host + ' does not resolve back to this IP'};
      });
    }).catch(function () { return {ok: null, why: 'DNS lookup failed'}; });
  }

  // ---------- verdict for one (ip, ua) ----------
  function identify(ua) { return BOTS.find(function (b) { return b.re.test(ua || ''); }) || null; }
  function ownerOf(keys) { return keys.map(function (k) { return RANGES[k].owner + ' (' + k + ')'; }).join(', '); }

  function verdict(ipStr, ua, useDns) {
    var ip = parseIP(ipStr);
    if (!ip) return Promise.resolve({status: 'error', text: 'That is not a valid IPv4 or IPv6 address.'});
    var bot = identify(ua), lists = listsContaining(ip);
    if (!bot) {
      return Promise.resolve(lists.length
        ? {status: 'info', bot: null, text: 'The user agent is not a crawler we know, but this IP is in the published ranges of ' + ownerOf(lists) + '.'}
        : {status: 'info', bot: null, text: 'The user agent is not a crawler we track, and the IP is in none of the published crawler ranges.'});
    }
    var claimed = (bot.list || []).filter(function (k) { return RANGES && RANGES[k]; });
    if (claimed.some(function (k) { return lists.indexOf(k) >= 0; })) {
      return Promise.resolve({status: 'real', bot: bot, text: 'Real ' + bot.name + '. The IP is in ' + bot.owner + '\'s published crawler ranges.'});
    }
    var other = lists.length ? ' The IP does belong to ' + ownerOf(lists) + '.' : '';
    if (bot.rdns && useDns) {
      return rdnsCheck(ip, bot.rdns).then(function (r) {
        if (r.ok) return {status: 'real', bot: bot, text: 'Real ' + bot.name + '. Reverse DNS is ' + r.host + ' and it resolves back to this IP.'};
        if (r.ok === null) return {status: 'unknown', bot: bot, text: 'Could not finish the DNS check for ' + bot.name + '. Try again.'};
        return {status: 'fake', bot: bot, text: 'Fake ' + bot.name + '. ' + (claimed.length ? 'The IP is not in ' + bot.owner + '\'s published ranges, and ' : '') + r.why + '.' + other};
      });
    }
    if (claimed.length) {
      return Promise.resolve({status: 'fake', bot: bot, text: 'Fake ' + bot.name + '. The IP is not in ' + bot.owner + '\'s published crawler ranges.' + other});
    }
    if (bot.rdns) return Promise.resolve({status: 'unknown', bot: bot, text: bot.name + ' is verified by DNS, which was skipped for this batch.'});
    return Promise.resolve({status: 'unknown', bot: bot, text: 'We have no published IP list or DNS rule for ' + bot.owner + '\'s crawlers, so this ' + bot.name + ' can\'t be verified either way.' + other});
  }

  // ---------- log-line parsing ----------
  var IP_RE = /(?:^|[\s"\[,])((?:\d{1,3}\.){3}\d{1,3}|[0-9a-f]{0,4}(?::[0-9a-f]{0,4}){2,7}(?:\d{1,3}(?:\.\d{1,3}){3})?)(?=$|[\s"\],])/i;
  function parseLine(line) {
    var ipm = line.match(IP_RE), quoted = line.match(/"([^"]*)"/g) || [];
    var ua = quoted.length ? quoted[quoted.length - 1].slice(1, -1) : '';
    if (!ua) { var t = line.split('\t'); if (t.length > 2) ua = t[t.length - 1]; }
    return {ip: ipm ? ipm[1] : null, ua: ua};
  }

  var LABEL = {real: 'REAL', fake: 'FAKE', unknown: "CAN'T VERIFY", info: 'NOT A TRACKED BOT', error: 'ERROR'};

  function runSingle(ip, ua) {
    var out = $('result');
    out.innerHTML = '<div class="v-card v-busy">Checking…</div>';
    verdict(ip, ua, true).then(function (v) {
      out.innerHTML = '<div class="v-card v-' + v.status + '"><div class="v-label">' + LABEL[v.status] + '</div><p>' + esc(v.text) + '</p></div>';
      showCta(v.status === 'fake');
    });
  }

  function runBatch(lines) {
    var out = $('result'), rows = [], parsed = lines.map(parseLine).filter(function (p) { return p.ip && identify(p.ua); });
    if (!parsed.length) { out.innerHTML = '<div class="v-card v-info"><p>No lines with an IP address and a known crawler user agent were found.</p></div>'; return; }
    parsed = parsed.slice(0, 2000);
    // DNS only for unique IPs of DNS-verified bots, capped to keep it quick
    var dnsBudget = 40, seen = {};
    out.innerHTML = '<div class="v-card v-busy">Checking ' + parsed.length + ' crawler requests…</div>';
    var jobs = parsed.map(function (p) {
      var key = p.ip + '|' + identify(p.ua).name;
      if (!(key in seen)) {
        var useDns = !!identify(p.ua).rdns && dnsBudget-- > 0;
        seen[key] = verdict(p.ip, p.ua, useDns);
      }
      return seen[key].then(function (v) { return {ip: p.ip, v: v}; });
    });
    Promise.all(jobs).then(function (res) {
      var agg = {};
      res.forEach(function (r) {
        var name = r.v.bot ? r.v.bot.name : '?', a = agg[name] = agg[name] || {real: 0, fake: 0, unknown: 0, fakeIps: {}};
        a[r.v.status === 'real' ? 'real' : r.v.status === 'fake' ? 'fake' : 'unknown']++;
        if (r.v.status === 'fake') a.fakeIps[r.ip] = (a.fakeIps[r.ip] || 0) + 1;
      });
      var total = {real: 0, fake: 0, unknown: 0};
      Object.keys(agg).forEach(function (k) { total.real += agg[k].real; total.fake += agg[k].fake; total.unknown += agg[k].unknown; });
      var html = '<div class="v-summary"><span class="v-real-n">' + total.real + ' real</span><span class="v-fake-n">' + total.fake + ' fake</span><span class="v-unk-n">' + total.unknown + " can't verify</span></div>";
      html += '<table class="v-table"><tr><th>Claims to be</th><th>Real</th><th>Fake</th><th>Can\'t verify</th><th>Top fake IPs</th></tr>';
      Object.keys(agg).sort(function (a, b) { return agg[b].fake - agg[a].fake; }).forEach(function (k) {
        var a = agg[k], top = Object.keys(a.fakeIps).sort(function (x, y) { return a.fakeIps[y] - a.fakeIps[x]; }).slice(0, 3);
        html += '<tr><td>' + esc(k) + '</td><td>' + a.real + '</td><td class="' + (a.fake ? 'v-fake-n' : '') + '">' + a.fake + '</td><td>' + a.unknown + '</td><td class="v-ips">' + top.map(esc).join('<br>') + '</td></tr>';
      });
      html += '</table>';
      if (lines.length > 2000) html += '<p class="form-note">Checked the first 2,000 crawler lines. The full analyzer handles whole log files.</p>';
      if (dnsBudget < 0) html += '<p class="form-note">DNS checks were limited to 40 addresses; the rest are marked "can\'t verify".</p>';
      out.innerHTML = html;
      showCta(total.fake > 0);
    });
  }

  function showCta(fake) {
    var c = $('audit-cta'); if (!c) return;
    c.style.display = 'block';
    c.querySelector('.cta-lead').textContent = fake
      ? 'Fake crawlers found. Want the whole picture?'
      : 'Want the whole picture for your site?';
  }

  // ---------- wire up ----------
  fetch('/crawler-ranges.json').then(function (r) { return r.json(); }).then(function (j) {
    RANGES = j.bots; RANGES_DATE = j.updated;
    var n = Object.keys(RANGES).reduce(function (s, k) { return s + RANGES[k].prefixes.length; }, 0);
    $('ranges-note').textContent = n + ' published IP ranges from ' + Object.keys(RANGES).length + ' crawler lists, updated ' + RANGES_DATE.slice(0, 10) + '.';
  }).catch(function () { $('ranges-note').textContent = 'Could not load the IP lists. Only DNS checks will work.'; RANGES = {}; });

  $('check-form').addEventListener('submit', function (e) {
    e.preventDefault();
    var text = $('input').value.trim(), ip = $('ip').value.trim(), ua = $('ua').value.trim();
    if (text) {
      var lines = text.split(/\r?\n/).filter(Boolean);
      if (lines.length === 1) { var p = parseLine(lines[0]); if (p.ip) return runSingle(p.ip, p.ua); }
      return runBatch(lines);
    }
    if (!ip) { $('result').innerHTML = '<div class="v-card v-error"><p>Paste a log line, or enter an IP address and user agent.</p></div>'; return; }
    runSingle(ip, ua);
  });

  // exposed for tests
  window.__verify = {parseIP: parseIP, inCidr: inCidr, parseLine: parseLine, identify: identify, revName: revName,
    _setRanges: function (r) { RANGES = r; }, verdict: verdict};
})();
