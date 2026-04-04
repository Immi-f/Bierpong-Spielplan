import express from 'express';
import cors from 'cors';
import http from 'http';
import path from 'path';
import { initSocket, emitUpdate } from './socket';
import tournamentRoutes from './routes/tournament';

const app = express();
const server = http.createServer(app);
const io = initSocket(server);

app.use(cors());
app.use(express.json());

// API routes with Socket.IO notification wrapper
app.use('/api', (req, res, next) => {
  const originalJson = res.json.bind(res);
  res.json = (body: any) => {
    // Emit updates for state-changing requests
    if (['POST', 'PATCH', 'DELETE'].includes(req.method)) {
      emitUpdate('tournament:update', { path: req.path, method: req.method, data: body });
    }
    return originalJson(body);
  };
  next();
});

app.use('/api', tournamentRoutes);

// Serve static files in production
const clientDist = path.join(__dirname, '..', '..', 'client', 'dist');
app.use(express.static(clientDist));
app.get('*', (_req, res) => {
  res.sendFile(path.join(clientDist, 'index.html'));
});

const PORT = process.env.PORT || 3001;
server.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
