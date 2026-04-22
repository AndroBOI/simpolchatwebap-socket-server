import express from "express";
import { createServer } from "http";
import cors from "cors";
import { Server } from "socket.io";
import { setupSocket } from "./socket";

const app = express();
app.use(cors());

const httpServer = createServer(app);
const io = new Server(httpServer, {
  cors: {
    origin: "http://localhost:3000",
  },
});

setupSocket(io);

httpServer.listen(3001, () => {
  console.log("Server is running on http://localhost:3001");
});
