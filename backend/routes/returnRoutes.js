
import express from "express";

import {
    createReturnRequest,
    getMyReturnRequests,
    getMyReturnRequestById,
} from "../controllers/returnController.js";

import { authenticateUser } from "../middleware/authenticateUser.js";

const router = express.Router();

router.use(authenticateUser);

router.post("/", createReturnRequest);
router.get("/", getMyReturnRequests);
router.get("/:id", getMyReturnRequestById);

export default router;
