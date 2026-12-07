
import express from "express";

import {
    getInventory,
    adjustInventory,
    getInventoryTransactions
} from "../controllers/inventoryController.js";

import {authenticateUser} from "../middleware/authenticateUser.js";
import requireAdmin from "../middleware/requireAdmin.js";

const router = express.Router();

// All inventory endpoints require an authenticated admin.
router.use(authenticateUser);
router.use(requireAdmin);

router.get("/", getInventory);
router.get("/transactions", getInventoryTransactions);
router.post("/:productId/adjust", adjustInventory);

export default router;
