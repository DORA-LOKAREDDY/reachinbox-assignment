const { indexEmail } = require('./elasticClient');

async function indexIncomingEmail(messageId, emailDoc) {
  const doc = {
    id: messageId,
    accountId: emailDoc.accountId,
    folder: emailDoc.folder,
    subject: emailDoc.subject || '',
    body: emailDoc.body || '',
    from: emailDoc.from || '',
    to: emailDoc.to || [],
    date: emailDoc.date || new Date().toISOString(),
    aiCategory: emailDoc.aiCategory || 'Uncategorized',
    indexedAt: new Date().toISOString()
  };

  await indexEmail(messageId, doc);
  return doc;
}

module.exports = { indexIncomingEmail };
