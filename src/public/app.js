async function loadAccounts() {
  const res = await fetch('/api/accounts');
  const accounts = await res.json();
  const sel = document.getElementById('account');
  accounts.forEach(a => {
    const o = document.createElement('option');
    o.value = a.id;
    o.text = a.id;
    sel.appendChild(o);
  });
}

async function doSearch() {
  const q = document.getElementById('q').value;
  const account = document.getElementById('account').value;
  const url = `/api/emails/search?q=${encodeURIComponent(q)}&account=${encodeURIComponent(account)}`;
  const res = await fetch(url);
  const emails = await res.json();
  const list = document.getElementById('list');
  list.innerHTML = '';
  if (!emails || emails.length === 0) {
    list.innerHTML = '<p>No emails found</p>';
    return;
  }
  emails.forEach(e => {
    const div = document.createElement('div'); div.className = 'email';
    div.innerHTML = `<strong>${e.subject || '(no subject)'}<\/strong>
      <span class="tag">${e.aiCategory || 'Uncategorized'}<\/span>
      <div>From: ${e.from}<\/div>
      <div>${(e.body||'').slice(0,300)}<\/div>
      <button onclick="suggestReply('${e.id||e.messageId||e.subject}', '${escape(e.body||'')}')">Suggest Reply</button>
    `;
    list.appendChild(div);
  });
}

async function suggestReply(id, escapedBody) {
  const body = unescape(escapedBody);
  const res = await fetch(`/api/emails/${encodeURIComponent(id)}/suggest-reply`, {
    method: 'POST',
    headers: {'Content-Type':'application/json'},
    body: JSON.stringify({ emailText: body })
  });
  const data = await res.json();
  alert('Suggested reply:\n\n' + data.reply);
}

document.getElementById('searchBtn').addEventListener('click', doSearch);
loadAccounts();
