import express from "express";
import {
    getProducts,
    getProductsById,
    createProducts,
    updateProductsById,
    deleteProductsById
} from "../controllers/productController.js";

import parseProductId from "../middleware/productId.js";
import { authenticateUser } from "../middleware/authenticateUser.js";
import requireAdmin from "../middleware/requireAdmin.js";

const router = express.Router();

// Public routes
router.get("/", getProducts);
router.get("/:id", parseProductId, getProductsById);

// Admin-only routes
router.post("/", authenticateUser, requireAdmin, createProducts);
router.patch("/:id", authenticateUser, requireAdmin, parseProductId, updateProductsById);
router.delete("/:id", authenticateUser, requireAdmin, parseProductId, deleteProductsById);

export default router;