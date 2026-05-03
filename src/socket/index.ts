import { Server, Socket } from "socket.io";
import { supabase } from "../lib/supabase";

export const setupSocket = (io: Server) => {
  io.on("connection", async (socket: Socket) => {
    const user_id = socket.handshake.auth.user_id;

    if (!user_id) {
      socket.disconnect();
      return;
    }

    console.log(`User connected: ${user_id} (socket id: ${socket.id})`);

    await supabase
      .from("users")
      .update({ status: "online", last_seen: new Date().toISOString() })
      .eq("id", user_id);


    const { data: participants } = await supabase
      .from("conversation_participants")
      .select("conversation_id")
      .eq("user_id", user_id);

    participants?.forEach(({ conversation_id }) => {
      socket.join(conversation_id);
      console.log(`User ${user_id} joined room ${conversation_id}`);
    });

    socket.on(
      "send_message",
      async (data: { conversation_id: string; content: string }) => {
        const { data: message, error } = await supabase
          .from("messages")
          .insert({
            conversation_id: data.conversation_id,
            sender_id: user_id,
            content: data.content,
          })
          .select()
          .single();

        if (error) {
          socket.emit("error", { message: "Failed to send message" });
          return;
        }

        io.to(data.conversation_id).emit("new_message", message);
      },
    );

    socket.on("mark_read", async (data: { conversation_id: string }) => {
      const { error } = await supabase
        .from("messages")
        .update({ read_at: new Date().toISOString() })
        .eq("conversation_id", data.conversation_id)
        .neq("sender_id", user_id)
        .is("read_at", null);

      if (!error) {
        socket.emit("marked_read", data.conversation_id);
      }
    });

    socket.on("disconnect", async () => {
      console.log(`User disconnected: ${user_id} (socket id: ${socket.id})`);
      await supabase
        .from("users")
        .update({ status: "offline", last_seen: new Date().toISOString() })
        .eq("id", user_id);
    });
  });
};
