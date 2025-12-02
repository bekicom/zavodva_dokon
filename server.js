// server.js
require("dotenv").config();
const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");

const BridgeOrder = require("./models/BridgeOrder");

const app = express();

// Middleware
app.use(cors());
app.use(express.json());

// Config
const PORT = process.env.PORT || 4000;
const MONGODB_URI =
  process.env.MONGODB_URI ||
  "mongodb+srv://bekicomdev_db_user:x8gE4wR9qMlzpaVI@cluster0.rw1latw.mongodb.net/";

// MongoDB ulanish
mongoose
  .connect(MONGODB_URI)
  .then(() => {
    console.log("MongoDB (bridge) ulanish muvaffaqiyatli");
  })
  .catch((err) => {
    console.error("MongoDB ulanishda xato:", err.message);
  });

/**
 * HEALTH CHECK
 */
app.get("/api/bridge/health", (req, res) => {
  res.json({
    success: true,
    message: "Bridge API ishlayapti",
    timestamp: new Date().toISOString(),
  });
});

/**
 * ============= DOKON UCHUN URL'LAR =============
 *
 * Dokon (restoran) shu endpoint orqali bridge'ga zakaz yuboradi.
 *
 * POST /api/bridge/orders/from-shop
 *
 * Body:
 * {
 *   "shop_id": "dokoni-1",
 *   "local_order_id": "LOCAL-123",   // ixtiyoriy
 *   "comment": "Izoh",
 *   "items": [
 *     { "name": "Okean 1l", "quantity": 10, "unit": "dona", "note": "Dekor bilan" },
 *     { "name": "muzqaymoq", "quantity": 5, "unit": "dona" }
 *   ]
 * }
 */
app.post("/api/bridge/orders/from-shop", async (req, res) => {
  try {
    const { shop_id, local_order_id, comment, items } = req.body;

    // shop_id majburiy, factory_id endi kerak emas
    if (!shop_id) {
      return res.status(400).json({
        success: false,
        message: "shop_id majburiy",
      });
    }

    if (!items || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({
        success: false,
        message: "items bo'sh bo'lmasligi kerak",
      });
    }

    const order = await BridgeOrder.create({
      shop_id,
      local_order_id: local_order_id || "",
      comment: comment || "",
      items,
      // factory_id endi yo'q yoki modelda ixtiyoriy
    });

    return res.status(201).json({
      success: true,
      message: "Zakaz bridge orqali saqlandi (dokondan keldi)",
      data: order,
    });
  } catch (err) {
    console.error("from-shop error:", err);
    res.status(500).json({
      success: false,
      message: err.message || "Server xatosi",
    });
  }
});

/**
 * DOKON STATUSNI KO'RISHI UCHUN:
 * GET /api/bridge/orders/for-shop?shop_id=...&local_order_id=...
 */
app.get("/api/bridge/orders/for-shop", async (req, res) => {
  try {
    const { shop_id, local_order_id } = req.query;

    if (!shop_id) {
      return res.status(400).json({
        success: false,
        message: "shop_id majburiy",
      });
    }

    const filter = { shop_id };
    if (local_order_id) filter.local_order_id = local_order_id;

    const orders = await BridgeOrder.find(filter).sort({ createdAt: -1 });

    res.json({
      success: true,
      count: orders.length,
      data: orders,
    });
  } catch (err) {
    console.error("for-shop error:", err);
    res.status(500).json({
      success: false,
      message: err.message || "Server xatosi",
    });
  }
});

/**
 * ============= ZAVOD UCHUN URL'LAR =============
 *
 * Zavod barcha dokondan kelgan zakazlarni ko'radi.
 *
 * GET /api/bridge/orders/for-factory
 * Query (ixtiyoriy):
 *   shop_id=...   (faqat bitta dokon bo'yicha ko'rish)
 *   status=...    (pending, approved, ... bo'yicha filter)
 */
app.get("/api/bridge/orders/for-factory", async (req, res) => {
  try {
    const { shop_id, status } = req.query;

    const filter = {};
    if (shop_id) filter.shop_id = shop_id; // agar kerak bo'lsa bitta dokon bo'yicha
    if (status) filter.status = status; // status bo'yicha filter

    const orders = await BridgeOrder.find(filter).sort({ createdAt: -1 });

    res.json({
      success: true,
      count: orders.length,
      data: orders,
    });
  } catch (err) {
    console.error("for-factory error:", err);
    res.status(500).json({
      success: false,
      message: err.message || "Server xatosi",
    });
  }
});

/**
 * ZAVOD BITTA ZAKAZNI KO'RISHI UCHUN:
 * GET /api/bridge/orders/:id
 */
app.get("/api/bridge/orders/:id", async (req, res) => {
  try {
    const order = await BridgeOrder.findById(req.params.id);
    if (!order) {
      return res.status(404).json({
        success: false,
        message: "Zakaz topilmadi",
      });
    }

    res.json({
      success: true,
      data: order,
    });
  } catch (err) {
    console.error("get-by-id error:", err);
    res.status(500).json({
      success: false,
      message: err.message || "Server xatosi",
    });
  }
});

/**
 * ZAVOD STATUS YANGILASHI UCHUN:
 * PATCH /api/bridge/orders/:id/status
 */
app.patch("/api/bridge/orders/:id/status", async (req, res) => {
  try {
    const { status, factory_local_id } = req.body;

    const allowedStatuses = [
      "pending",
      "approved",
      "in_production",
      "shipped",
      "delivered",
      "canceled",
    ];

    if (!status || !allowedStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Noto'g'ri status",
      });
    }

    const updateData = { status };
    if (factory_local_id) updateData.factory_local_id = factory_local_id;

    const order = await BridgeOrder.findByIdAndUpdate(
      req.params.id,
      updateData,
      { new: true }
    );

    if (!order) {
      return res.status(404).json({
        success: false,
        message: "Zakaz topilmadi",
      });
    }

    res.json({
      success: true,
      message: "Status yangilandi",
      data: order,
    });
  } catch (err) {
    console.error("status update error:", err);
    res.status(500).json({
      success: false,
      message: err.message || "Server xatosi",
    });
  }
});

// Serverni ishga tushirish
app.listen(PORT, () => {
  console.log(`Bridge service ${PORT}-portda ishga tushdi`);
});
