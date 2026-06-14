import express from 'express';
import { createServer } from 'http';
import cors from 'cors';
import dotenv from 'dotenv';
import connectDB from './config/db.js';
import { initSocket } from './config/socket.js';
import complaintRoutes from './routes/complaintRoutes.js'; // 1. IMPORT ROUTES

dotenv.config();

// Connect to MongoDB
connectDB();

const app = express();
const PORT = process.env.PORT || 5000;

// Create HTTP Server
const httpServer = createServer(app);

// Initialize Socket.io
initSocket(httpServer);

// Middleware
app.use(cors());
app.use(express.json());

// 2. LINK ROUTES TO API PATH
app.use('/api/complaints', complaintRoutes);

app.get('/', (req, res) => {
  res.send('API and WebSockets are up and running.');
});

// Start listening on the HTTP server
httpServer.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`);
});