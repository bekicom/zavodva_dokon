const express = require("express");
const router = express.Router();

const controller = require("../controllers/storeOrderController");

router.post("/", controller.createOrder); // Do‘kon zakaz beradi
router.get("/", controller.getAllOrders); // Zavod ko‘radi
router.get("/my", controller.getMyOrders); // Do‘kon o‘z zakazlari
router.post("/:id/approve", controller.approveOrder); // Zavod tasdiqlaydi
router.post("/:id/complete", controller.completeOrder); // Zavod yakunlaydi

module.exports = router;
