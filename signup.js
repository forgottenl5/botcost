// Email sign-up for BotCost Pro early access.
// Posts {email} to the Cloudflare Worker at /api/subscribe (see worker.js).
// Nothing else is sent: no IP, no log data, no tracking.
(function () {
  var form = document.getElementById('signup-form');
  if (!form) return;
  var input = document.getElementById('email');
  var btn = document.getElementById('submit-btn');
  var ok = document.getElementById('success-msg');
  var err = document.getElementById('error-msg');
  var EMAIL_RE = /^[^\s@]{1,64}@[^\s@]{1,190}\.[^\s@]{2,63}$/;

  function showError(msg) {
    err.textContent = msg;
    err.style.display = 'block';
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    err.style.display = 'none';
    var email = (input.value || '').trim().toLowerCase();
    if (!EMAIL_RE.test(email)) {
      showError('That email address does not look right.');
      input.focus();
      return;
    }
    var label = btn.textContent;
    btn.disabled = true;
    btn.textContent = 'SAVING…';

    fetch('/api/subscribe', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: email })
    })
      .then(function (r) { return r.json().then(function (j) { return { status: r.status, body: j }; }); })
      .then(function (res) {
        if (res.status === 200 && res.body && res.body.success) {
          form.style.display = 'none';
          ok.style.display = 'block';
        } else {
          showError((res.body && res.body.error) || 'Could not save right now. Please try again later.');
        }
      })
      .catch(function () {
        showError('Network error. Please try again.');
      })
      .finally(function () {
        btn.disabled = false;
        btn.textContent = label;
      });
  });
})();
