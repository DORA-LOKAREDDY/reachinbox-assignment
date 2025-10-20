const axios = require('axios');
const dotenv = require('dotenv');
dotenv.config();

const QDRANT_URL = process.env.QDRANT_URL || 'http://localhost:6333';

async function createCollectionIfNotExist(collectionName, vectorSize = 1536) {
  try {
    await axios.put(`${QDRANT_URL}/collections/${collectionName}`, {
      vectors: { size: vectorSize, distance: 'Cosine' }
    });
  } catch (err) {
    if (err.response && err.response.status === 409) return;
    console.error('Qdrant createCollection error', err.message);
  }
}

async function upsertVectors(collectionName, points) {
  await axios.put(`${QDRANT_URL}/collections/${collectionName}/points`, { points });
}

async function searchVectors(collectionName, vector, top = 3) {
  const res = await axios.post(`${QDRANT_URL}/collections/${collectionName}/points/search`, {
    vector,
    top
  });
  return res.data;
}

module.exports = { createCollectionIfNotExist, upsertVectors, searchVectors };
