
import express from "express";

import {
    getAllOrders,
    getAdminOrderById,
    updateOrderStatus,
    cancelOrder,
    getAddressChangeRequests,
    reviewAddressChangeRequest
} from "../controllers/adminOrderController.js";

import {
    getAllReturnRequests,
    reviewReturnRequest,
    receiveReturnProducts,
    completeReturnRefund
} from "../controllers/returnController.js";

import {
    getAllCustomers,
    getCustomerDetails
} from "../controllers/adminCustomerController.js";

import {
    getDashboardStats
} from "../controllers/adminDashboardController.js";

import { authenticateUser } from "../middleware/authenticateUser.js";
import requireAdmin from "../middleware/requireAdmin.js";
import parseOrderId from "../middleware/orderId.js";

const router = express.Router();

// Authentication and authorization
router.use(authenticateUser);
router.use(requireAdmin);

// Dashboard
router.get("/dashboard", getDashboardStats);

// Orders
router.get("/orders", getAllOrders);
router.get("/orders/:id", parseOrderId, getAdminOrderById);
router.patch("/orders/:id/status", parseOrderId, updateOrderStatus);
router.post("/orders/:id/cancel", parseOrderId, cancelOrder);

// Address change requests
router.get("/address-change-requests", getAddressChangeRequests);
router.patch(
    "/address-change-requests/:id",
    parseOrderId,
    reviewAddressChangeRequest
);

// Customers
router.get("/customers", getAllCustomers);
router.get("/customers/:id", getCustomerDetails);

// Returns
router.get("/returns", getAllReturnRequests);
router.patch("/returns/:id/review", reviewReturnRequest);
router.post("/returns/:id/receive", receiveReturnProducts);
router.post("/returns/:id/refund", completeReturnRefund);

export default router;
