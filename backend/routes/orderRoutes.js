
import express from "express";

import {
    createOrder,
    getOrders,
    getOrdersById,
    updateOrdersById,
    deleteOrdersById,
    requestAddressChange,
    getOrderModificationHistory,
    getOrderAddressChangeRequests
} from "../controllers/orderController.js";

import parseOrderId from "../middleware/orderId.js";
import { authenticateUser } from "../middleware/authenticateUser.js";

const router = express.Router();

// All customer order routes require authentication
router.use(authenticateUser);

// Create order
router.post("/", createOrder);

// Get logged-in customer's order history
router.get("/", getOrders);

// Get a specific order
router.get("/:id", parseOrderId, getOrdersById);

// Modify a Pending order
router.patch("/:id", parseOrderId, updateOrdersById);

// Request address change during Processing
router.post(
    "/:id/address-change",
    parseOrderId,
    requestAddressChange
);

// Get modification history
router.get(
    "/:id/history",
    parseOrderId,
    getOrderModificationHistory
);

// Get address change request history
router.get(
    "/:id/address-change-requests",
    parseOrderId,
    getOrderAddressChangeRequests
);

// Physical deletion disabled
router.delete("/:id", parseOrderId, deleteOrdersById);

export default router;
