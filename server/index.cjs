// Simple JSON Server backend for local development.
// Exposes REST endpoints consumed by the React client.

import jsonServer from 'json-server';
import cors from 'cors';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const server = jsonServer.create();
const router = jsonServer.router(join(__dirname, 'db.json'));
const middlewares = jsonServer.defaults();

const PORT = process.env.PORT || 3002;

server.use(cors());
server.use(jsonServer.bodyParser);
server.use(middlewares);

// Helper: trim strings in body to avoid storing extra spaces
server.use((req, _res, next) => {
  if (req.body && typeof req.body === 'object') {
    Object.keys(req.body).forEach((key) => {
      const value = req.body[key];
      if (typeof value === 'string') {
        req.body[key] = value.trim();
      }
    });
  }
  next();
});

// Auto-add timestamps for tasks if missing
server.use((req, _res, next) => {
  if (req.method === 'POST' && req.path.startsWith('/tasks') && !req.body.timestamp) {
    req.body.timestamp = Date.now();
  }
  next();
});

server.use(router);

server.listen(PORT, () => {
  console.log(`json-server running on http://localhost:${PORT}`);
});
