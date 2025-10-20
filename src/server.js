const express = require('express');
const bodyParser = require('body-parser');
const cors = require('cors');
const { ensureIndex, searchEmails, client: esClient } = require('./elasticClient');
const { startImapManagers } = require('./imapManager');
const { classifyEmail } = require('./classifier');
const { notifyInterested } = require('./notifier');
const { createCollectionIfNotExist, searchVectors } = require('./qdrantClient');
const dotenv = require('dotenv');
dotenv.config();

const app = express();
app.use(cors());
app.use(bodyParser.json());
app.use(express.static(__dirname + '/public'));

app.get('/api/accounts', (req, res) => {
  const accounts = [];
  for (let i = 1; i <= 5; i++) {
    if (!process.env[`IMAP${i}_HOST`]) break;
    accounts.push({ id: process.env[`IMAP${i}_USER`], host: process.env[`IMAP${i}_HOST`] });
  }
  res.json(accounts);
});

app.get('/api/emails', async (req, res) => {
  const page = parseInt(req.query.page || '0', 10);
  const size = parseInt(req.query.size || '20', 10);
  const q = req.query.q || '';
  const account = req.query.account || null;
  const folder = req.query.folder || null;
  try {
    const results = await searchEmails({ q, folder, account, page, size });
    res.json(results.hits.hits.map(h => h._source));
  } catch (err) {
    console.error('Search error', err.message);
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/emails/search', async (req, res) => {
  const q = req.query.q || '';
  const account = req.query.account;
  const folder = req.query.folder;
  const page = parseInt(req.query.page || '0', 10);
  const size = parseInt(req.query.size || '20', 10);
  try {
    const results = await searchEmails({ q, folder, account, page, size });
    res.json(results.hits.hits.map(h => h._source));
  } catch (err) {
    console.error('Search error', err.message);
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/emails/:id/suggest-reply', async (req, res) => {
  const emailText = req.body.emailText || '';
  const id = req.params.id;
  try {
    await createCollectionIfNotExist('product_knowledge', 1536);
  } catch (err) {
    console.error('Qdrant init err', err.message);
  }

  const cannedReply = `Thank you for reaching out. I'm available for a technical interview — please pick a slot at https://cal.com/example`;
  return res.json({ reply: cannedReply, note: 'Demo reply. Replace embedding logic with your provider and Qdrant retrieval.' });
});

app.get('/api/health', (req, res) => res.json({ ok: true }));

async function startAllServices() {
  await ensureIndex();
  startImapManagers();
  try { await createCollectionIfNotExist('product_knowledge', 1536); } catch (e) {}
}

module.exports = { app, startAllServices };
