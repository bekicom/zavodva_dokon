// models/BridgeOrder.js
const mongoose = require("mongoose");

const bridgeOrderItemSchema = new mongoose.Schema(
  {
    name: { type: String, required: true }, // Mahsulot nomi
    quantity: { type: Number, required: true, min: 1 }, // Miqdor
    unit: { type: String, default: "" }, // dona, kg, litr va h.k.
    note: { type: String, default: "" }, // izoh (ixtiyoriy)
  },
  { _id: false }
);

const bridgeOrderSchema = new mongoose.Schema(
  {
    // Qaysi dokon / filialdan keldi
    shop_id: {
      type: String,
      required: [true, "shop_id majburiy"],
    },

    // Dokondagi lokal order ID (o'zing uchun track)
    local_order_id: {
      type: String,
      default: "",
    },

    // Zavoddagi lokal ID (agar zavod o'z bazasiga saqlasa)
    factory_local_id: {
      type: String,
      default: "",
    },

    comment: {
      type: String,
      default: "",
    },

    status: {
      type: String,
      enum: [
        "pending", // dokondan keldi, zavod hali ko'rmagan
        "approved", // zavod tasdiqladi
        "in_production", // ishlab chiqarilayapti
        "shipped", // dokonga jo'natildi
        "delivered", // dokon qabul qildi
        "canceled", // bekor qilingan
      ],
      default: "pending",
    },

    items: {
      type: [bridgeOrderItemSchema],
      validate: {
        validator: (v) => Array.isArray(v) && v.length > 0,
        message: "Zakazda kamida bitta item bo'lishi kerak",
      },
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("BridgeOrder", bridgeOrderSchema);
