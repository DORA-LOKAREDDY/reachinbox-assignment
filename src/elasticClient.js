const { Client } = require('@elastic/elasticsearch');
const dotenv = require('dotenv');
dotenv.config();

const ES_NODE = process.env.ES_NODE || 'http://localhost:9200';
const ES_INDEX = process.env.ES_INDEX || 'emails';

const client = new Client({ node: ES_NODE });

async function ensureIndex() {
  const exists = await client.indices.exists({ index: ES_INDEX });
  if (!exists.body) {
    console.log('Creating Elasticsearch index:', ES_INDEX);
    await client.indices.create({
      index: ES_INDEX,
      body: {
        mappings: {
          properties: {
            subject: { type: 'text' },
            body: { type: 'text' },
            accountId: { type: 'keyword' },
            folder: { type: 'keyword' },
            date: { type: 'date' },
            aiCategory: { type: 'keyword' },
            from: { type: 'keyword' },
            to: { type: 'keyword' },
            indexedAt: { type: 'date' }
          }
        }
      }
    });
  } else {
    console.log('Elasticsearch index exists:', ES_INDEX);
  }
}

async function indexEmail(id, doc) {
  return client.index({
    index: ES_INDEX,
    id,
    body: doc,
    refresh: 'wait_for'
  });
}

async function searchEmails({ q, folder, account, page = 0, size = 20 }) {
  const must = [];
  if (q) {
    must.push({
      multi_match: {
        query: q,
        fields: ['subject', 'body']
      }
    });
  } else {
    must.push({ match_all: {} });
  }

  const filter = [];
  if (folder) filter.push({ term: { folder } });
  if (account) filter.push({ term: { accountId: account } });

  const body = {
    query: {
      bool: {
        must,
        filter
      }
    },
    from: page * size,
    size
  };

  const res = await client.search({ index: process.env.ES_INDEX || 'emails', body });
  return res.body;
}

module.exports = { client, ensureIndex, indexEmail, searchEmails };
