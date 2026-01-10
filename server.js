// server.js
require("dotenv").config();

const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const http = require("http");
const { Server } = require("socket.io");

// ROUTES
const storeOrderRoutes = require("./routes/storeOrder.routes");

const app = express();

/* ======================
   BASIC MIDDLEWARES
====================== */
app.use(
  cors({
    origin: "*",
    credentials: true,
  })
);
app.use(express.json());

/* ======================
   ROUTES
====================== */
app.use("/api/store-orders", storeOrderRoutes);

app.get("/", (req, res) => {
  res.status(200).send("✅ Store Order Server is running");
});



/* ======================
   HTTP + SOCKET SERVER
====================== */
const server = http.createServer(app);

const io = new Server(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"],
  },
});

// 🔹 GLOBAL IO (controllerlar uchun)
global.io = io;

/* ======================
   SOCKET EVENTS
====================== */
io.on("connection", (socket) => {
  console.log("🔌 New socket connected:", socket.id);

  // 🏭 Zavod ulanadi
  socket.on("join_factory", () => {
    socket.join("factory");
    console.log("🏭 Zavod socket ulandi");
  });

  // 🏪 Do‘kon ulanadi (ixtiyoriy)
  socket.on("join_store", (storeCode) => {
    if (storeCode) {
      socket.join(`store_${storeCode}`);
      console.log(`🏪 Store connected: ${storeCode}`);
    }
  });

  socket.on("disconnect", () => {
    console.log("❌ Socket disconnected:", socket.id);
  });
});

/* ======================
   DATABASE + START
====================== */
const PORT = process.env.PORT || 3000;
const MONGO_URI = process.env.MONGODB_URI; // ❗ MUHIM TUZATISH

if (!MONGO_URI) {
  console.error("❌ MONGODB_URI env topilmadi");
  process.exit(1);
}

mongoose
  .connect(MONGO_URI)
  .then(() => {
    console.log("✅ MongoDB connected");

    server.listen(PORT, () => {
      console.log(`🚀 Server running on port ${PORT}`);
    });
  })
  .catch((err) => {
    console.error("❌ MongoDB connection error:", err);
    process.exit(1);
  });
