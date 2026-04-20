import { Request, Response } from "express";
import express from "express";
import { createServer } from "http";
import cors from "cors";
import { Server } from "socket.io";
import { supabase } from "./lib/supabase";

const app = express();
app.use(cors());

const httpServer = createServer(app);
const io = new Server(httpServer, {
  cors: { origin: "*" },
});

io.on("connection", (socket) => {
  console.log("A user connected", socket.id);

  socket.on("disconnect", () => {
    console.log("A user disconnected", socket.id);
  });
});

app.get("/", async (req: Request, res: Response) => {
  const { data, error } = await supabase.from("users").select("*");

  res.json({ ok: !error, error , data});
});
  
httpServer.listen(3001, () => {
  console.log("Server is running on port 3001");
});
