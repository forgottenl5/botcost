// Bot audit request. Posts {email, kind, site, host, note} to /api/subscribe.
// Nothing else is sent: no IP, no log data, no tracking.
(function () {
  var form = document.getElementById('audit-form');
  if (!form) return;
  var EMAIL_RE = /^[^\s@]{1,64}@[^\s@]{1,190}\.[^\s@]{2,63}$/;
  var btn = document.getElementById('a-btn'), ok = document.getElementById('a-ok'), err = document.getElementById('a-err');
  function val(id, max) { return (document.getElementById(id).value || '').trim().slice(0, max); }
  function fail(m) { err.textContent = m; err.style.display = 'block'; }
  form.addEventListener('submit', function (e) {
    e.preventDefault(); err.style.display = 'none';
    var email = val('a-email', 254).toLowerCase();
    if (!EMAIL_RE.test(email)) { fail('That email address does not look right.'); return; }
    var body = {email: email, kind: 'audit', site: val('a-site', 200), host: val('a-host', 60), note: val('a-note', 350)};
    btn.disabled = true; var label = btn.textContent; btn.textContent = 'SENDING…';
    fetch('/api/subscribe', {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify(body)})
      .then(function (r) { return r.json().then(function (j) { return {s: r.status, j: j}; }); })
      .then(function (res) {
        if (res.s === 200 && res.j && res.j.success) { form.style.display = 'none'; ok.style.display = 'block'; }
        else fail((res.j && res.j.error) || 'Could not send right now. Please try again later.');
      })
      .catch(function () { fail('Network error. Please try again.'); })
      .finally(function () { btn.disabled = false; btn.textContent = label; });
  });
})();
