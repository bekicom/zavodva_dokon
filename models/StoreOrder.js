// models/StoreOrder.js
const mongoose = require("mongoose");

const StoreOrderSchema = new mongoose.Schema(
  {
    store_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Store",
      required: true,
    },

    items: [
      {
        product_name: {
          type: String,
          required: true,
          trim: true,
        },

        quantity: {
          type: Number,
          required: true,
          min: 0,
        },

        unit: {
          type: String,
          default: "dona",
        },
      },
    ],

    requested_by: {
      type: String,
      required: true, // masalan: "Chilonzor do‘koni"
    },

    status: {
      type: String,
      enum: ["pending", "approved", "completed", "cancelled"],
      default: "pending",
    },

    approved_by: {
      type: String,
      default: null,
    },

    completed_at: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("StoreOrder", StoreOrderSchema);
