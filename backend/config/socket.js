import { Server } from 'socket.io';
import Complaint from '../models/Complaint.js';

let io;

export const initSocket = (httpServer) => {
  io = new Server(httpServer, {
    cors: {
      // Configured to explicitly match your Vite frontend port to kill the CORS error
      origin: process.env.FRONTEND_URL || "http://localhost:5173",
      methods: ["GET", "POST", "PUT"]
    }
  });

  io.on('connection', (socket) => {
    console.log(`⚡ Admin/Client connected: ${socket.id}`);

    // ─── TRUE SOCKET IMPLEMENTATION FOR ALLOCATION ────────────────────────
    // Listens for the admin submitting an engineer allocation or status change
    socket.on('update_allocation_via_socket', async (payload) => {
      try {
        const { id, allottedEngineer, callStatus } = payload;

        // Update the document in MongoDB directly inside the socket stream handler
        const updatedComplaint = await Complaint.findByIdAndUpdate(
          id,
          { allottedEngineer, callStatus },
          { new: true, runValidators: true }
        );

        if (updatedComplaint) {
          console.log(`🎯 Complaint ${id} updated via Socket. Broadcasting...`);
          // Broadcast the newly updated document back to EVERY connected client table
          io.emit('complaint_updated', updatedComplaint);
        }
      } catch (error) {
        console.error("❌ Socket-driven DB update failed:", error.message);
      }
    });

    // ─── AUTOMATIC DISCONNECT CLEANUP ─────────────────────────────────────
    socket.on('disconnect', () => {
      console.log(`❌ Client disconnected safely: ${socket.id}`);
    });
  });

  return io;
};

export const getIO = () => {
  if (!io) {
    throw new Error("Socket.io has not been initialized yet!");
  }
  return io;
};