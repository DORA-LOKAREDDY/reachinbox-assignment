const Imap = require('imap');
const { simpleParser } = require('mailparser');
const { v4: uuidv4 } = require('uuid');
const { indexIncomingEmail } = require('./indexer');
const { classifyEmail } = require('./classifier');
const { notifyInterested } = require('./notifier');
const dotenv = require('dotenv');
dotenv.config();

function buildAccountConfigs() {
  const accounts = [];
  for (let i = 1; i <= 5; i++) {
    const host = process.env[`IMAP${i}_HOST`];
    if (!host) break;
    accounts.push({
      id: `imap${i}`,
      host,
      port: parseInt(process.env[`IMAP${i}_PORT`] || '993', 10),
      user: process.env[`IMAP${i}_USER`],
      password: process.env[`IMAP${i}_PASS`]
    });
  }
  return accounts;
}

function openBoxAndSync(imap, accountId, boxName = 'INBOX') {
  return new Promise((resolve, reject) => {
    imap.openBox(boxName, true, async (err, box) => {
      if (err) return reject(err);
      const sinceDate = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
      const searchCriteria = [['SINCE', sinceDate.toISOString().split('T')[0]]];
      imap.search(searchCriteria, (err2, results) => {
        if (err2) {
          console.error('IMAP search err', err2);
          return resolve();
        }
        if (!results || results.length === 0) return resolve();
        const fetcher = imap.fetch(results, { bodies: '' });
        fetcher.on('message', (msg) => {
          let buffer = '';
          let attributes = null;
          msg.on('body', (stream) => {
            stream.on('data', (chunk) => (buffer += chunk.toString('utf8')));
          });
          msg.once('attributes', (attrs) => { attributes = attrs; });
          msg.once('end', async () => {
            try {
              const parsed = await simpleParser(buffer);
              const messageId = parsed.messageId || uuidv4();
              const emailDoc = {
                accountId,
                folder: boxName,
                subject: parsed.subject,
                body: parsed.text || parsed.html || '',
                from: (parsed.from && parsed.from.text) || '',
                to: parsed.to ? parsed.to.value.map(v => v.address) : [],
                date: parsed.date ? parsed.date.toISOString() : new Date().toISOString()
              };
              const category = await classifyEmail(`${emailDoc.subject}\n\n${emailDoc.body}`);
              emailDoc.aiCategory = category;
              await indexIncomingEmail(messageId, emailDoc);
              if (category === 'Interested') await notifyInterested(emailDoc);
            } catch (err) {
              console.error('Error parsing/indexing message', err.message);
            }
          });
        });
      });
      return resolve();
    });
  });
}

function setupImapConnection(account) {
  const imap = new Imap({
    user: account.user,
    password: account.password,
    host: account.host,
    port: account.port,
    tls: true,
    keepalive: {
      interval: 10000,
      idleInterval: 300000
    }
  });

  function doConnect() {
    imap.connect();
  }

  imap.once('ready', async () => {
    console.log('IMAP ready for', account.user);
    try {
      await openBoxAndSync(imap, account.user, 'INBOX');
    } catch (err) {
      console.error('Initial sync error', err.message);
    }

    imap.on('mail', async (numNew) => {
      console.log(`[${account.user}] New mail event:`, numNew);
      try {
        imap.search(['UNSEEN'], (err, results) => {
          if (err || !results || results.length === 0) return;
          const f = imap.fetch(results.slice(-10), { bodies: '' });
          f.on('message', (msg) => {
            let buffer = '';
            msg.on('body', (stream) => {
              stream.on('data', chunk => buffer += chunk.toString('utf8'));
            });
            msg.once('end', async () => {
              const parsed = await simpleParser(buffer);
              const messageId = parsed.messageId || uuidv4();
              const emailDoc = {
                accountId: account.user,
                folder: 'INBOX',
                subject: parsed.subject,
                body: parsed.text || parsed.html || '',
                from: (parsed.from && parsed.from.text) || '',
                to: parsed.to ? parsed.to.value.map(v => v.address) : [],
                date: parsed.date ? parsed.date.toISOString() : new Date().toISOString()
              };
              const category = await classifyEmail(`${emailDoc.subject}\n\n${emailDoc.body}`);
              emailDoc.aiCategory = category;
              await indexIncomingEmail(messageId, emailDoc);
              if (category === 'Interested') await notifyInterested(emailDoc);
            });
          });
        });
      } catch (err) {
        console.error('Error handling mail event', err.message);
      }
    });

    setInterval(() => {
      try {
        imap.noop();
      } catch (e) {
        console.warn('IMAP NOOP failed; trying reconnect', e.message);
        try { imap.end(); } catch (x) {}
        doConnect();
      }
    }, 1000 * 60 * 10);
  });

  imap.once('error', (err) => {
    console.error('IMAP error', account.user, err.message);
    setTimeout(() => {
      try { imap.end(); } catch (e) {}
      doConnect();
    }, 5000);
  });

  imap.once('end', () => {
    console.log('IMAP connection ended for', account.user);
    setTimeout(doConnect, 3000);
  });

  doConnect();
  return imap;
}

function startImapManagers() {
  const accounts = buildAccountConfigs();
  console.log('IMAP accounts to sync:', accounts.map(a => a.user));
  const conns = accounts.map(ac => setupImapConnection(ac));
  return conns;
}

module.exports = { startImapManagers };
