const StoreOrder = require("../models/StoreOrder");
const Store = require("../models/Store");

// 🔹 Socket instance olish
function getIO() {
  return global.io;
}

/* =====================================
   1️⃣ DO‘KON: Yangi zakaz yaratish
===================================== */
exports.createOrder = async (req, res) => {
  try {
    const { store_id, items, requested_by } = req.body;

    if (!store_id || !items || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({
        success: false,
        message: "store_id va items majburiy",
      });
    }

    const store = await Store.findById(store_id);
    if (!store || store.status !== "active") {
      return res.status(404).json({
        success: false,
        message: "Do‘kon topilmadi yoki bloklangan",
      });
    }

    // 🔹 Zakaz yaratamiz
    const order = await StoreOrder.create({
      store_id,
      items,
      requested_by: requested_by || store.name,
    });

    // 🔹 SOCKET: Zavodga real-time yuboramiz
    const io = getIO();
    if (io) {
      io.emit("new_store_order", {
        order_id: order._id,
        store: {
          id: store._id,
          name: store.name,
          code: store.code,
        },
        items: order.items,
        requested_by: order.requested_by,
        created_at: order.createdAt,
        status: order.status,
      });
    }

    res.status(201).json({
      success: true,
      message: "✅ Zakaz muvaffaqiyatli yuborildi",
      data: order,
    });
  } catch (error) {
    console.error("createOrder error:", error);
    res.status(500).json({
      success: false,
      message: "Server xatosi",
    });
  }
};

/* =====================================
   2️⃣ ZAVOD ADMIN: Barcha zakazlar
===================================== */
exports.getAllOrders = async (req, res) => {
  try {
    const { status } = req.query;

    const filter = {};
    if (status) filter.status = status;

    const orders = await StoreOrder.find(filter)
      .populate("store_id", "name code address phone")
      .sort({ createdAt: -1 });

    res.json({
      success: true,
      count: orders.length,
      data: orders,
    });
  } catch (error) {
    console.error("getAllOrders error:", error);
    res.status(500).json({
      success: false,
      message: "Server xatosi",
    });
  }
};

/* =====================================
   3️⃣ ZAVOD ADMIN: Zakazni tasdiqlash
===================================== */
exports.approveOrder = async (req, res) => {
  try {
    const { id } = req.params;
    const { approved_by } = req.body;

    const order = await StoreOrder.findById(id).populate(
      "store_id",
      "name code"
    );
    if (!order) {
      return res.status(404).json({
        success: false,
        message: "Zakaz topilmadi",
      });
    }

    if (order.status !== "pending") {
      return res.status(400).json({
        success: false,
        message: "Faqat pending zakaz tasdiqlanadi",
      });
    }

    order.status = "approved";
    order.approved_by = approved_by || "Zavod admin";
    await order.save();

    // 🔹 SOCKET: Zavod omboriga yuboriladi
    const io = getIO();
    if (io) {
      io.emit("store_order_approved", {
        order_id: order._id,
        store: order.store_id,
        items: order.items,
        approved_by: order.approved_by,
        status: order.status,
      });
    }

    res.json({
      success: true,
      message: "✅ Zakaz tasdiqlandi",
      data: order,
    });
  } catch (error) {
    console.error("approveOrder error:", error);
    res.status(500).json({
      success: false,
      message: "Server xatosi",
    });
  }
};

/* =====================================
   4️⃣ ZAVOD: Zakaz bajarildi (ombordan chiqim qilingan)
===================================== */
exports.completeOrder = async (req, res) => {
  try {
    const { id } = req.params;

    const order = await StoreOrder.findById(id);
    if (!order) {
      return res.status(404).json({
        success: false,
        message: "Zakaz topilmadi",
      });
    }

    if (order.status !== "approved") {
      return res.status(400).json({
        success: false,
        message: "Faqat approved zakaz yakunlanadi",
      });
    }

    order.status = "completed";
    order.completed_at = new Date();
    await order.save();

    // 🔹 SOCKET: Do‘konga xabar
    const io = getIO();
    if (io) {
      io.emit("store_order_completed", {
        order_id: order._id,
        status: order.status,
        completed_at: order.completed_at,
      });
    }

    res.json({
      success: true,
      message: "✅ Zakaz yakunlandi",
      data: order,
    });
  } catch (error) {
    console.error("completeOrder error:", error);
    res.status(500).json({
      success: false,
      message: "Server xatosi",
    });
  }
};

/* =====================================
   5️⃣ DO‘KON: O‘z zakazlarini ko‘rish
===================================== */
exports.getMyOrders = async (req, res) => {
  try {
    const { store_id } = req.query;

    if (!store_id) {
      return res.status(400).json({
        success: false,
        message: "store_id kerak",
      });
    }

    const orders = await StoreOrder.find({ store_id }).sort({ createdAt: -1 });

    res.json({
      success: true,
      count: orders.length,
      data: orders,
    });
  } catch (error) {
    console.error("getMyOrders error:", error);
    res.status(500).json({
      success: false,
      message: "Server xatosi",
    });
  }
};
