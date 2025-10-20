# ReachInbox Onebox - Node.js Starter

This project is a starter implementation for the ReachInbox assignment.
It includes:
- Real-time IMAP sync (node-imap) with IDLE events
- Elasticsearch indexing and search (Docker)
- AI categorization scaffold (pluggable to LLM)
- Slack + webhook triggers for 'Interested' emails
- Simple frontend to search and list emails
- RAG scaffolding (Qdrant client helpers)

## Quick start

1. Copy `.env.example` to `.env` and fill credentials.
2. Start Elasticsearch and Qdrant:
   ```
   docker-compose up -d
   ```
3. Install dependencies:
   ```
   npm install
   ```
4. Run the server:
   ```
   npm run dev
   ```
5. Open the frontend at http://localhost:3000

## Notes
- Replace LLM and embedding placeholders in `src/classifier.js` and `src/qdrantClient.js` to enable real AI features.
- Do not commit `.env` with real credentials.
