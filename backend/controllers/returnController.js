
import supabase from "../config/supabase.js";

// Get Supabase user ID using Firebase UID
const getDatabaseUserId = async (firebaseUid) => {
    const { data, error } = await supabase
        .from("users")
        .select("id")
        .eq("firebase_uid", firebaseUid)
        .single();

    if (error || !data) {
        throw new Error("User profile not found");
    }

    return data.id;
};

// Validate request ID
const getValidRequestId = (id) => {
    const requestId = Number(id);

    if (!Number.isInteger(requestId) || requestId <= 0) {
        throw new Error("Invalid return request ID");
    }

    return requestId;
};

// Common error handler
const handleError = (res, error) => {
    console.error("Return API error:", error);

    const message = error.message || "Something went wrong";

    const status = message.includes("not found")
        ? 404
        : message.includes("Only") ||
          message.includes("exceeds") ||
          message.includes("expired") ||
          message.includes("Invalid") ||
          message.includes("required") ||
          message.includes("Duplicate") ||
          message.includes("must be") ||
          message.includes("pending") ||
          message.includes("not pending") ||
          message.includes("already")
            ? 400
            : 500;

    return res.status(status).json({ message });
};

// ============================================
// CUSTOMER: Create return request
// POST /api/returns
// ============================================
export const createReturnRequest = async (req, res) => {
    try {
        const userId = await getDatabaseUserId(req.user.uid);

        const {
            order_id,
            reason,
            customer_note,
            items
        } = req.body;

        if (
            !order_id ||
            !reason ||
            !Array.isArray(items) ||
            items.length === 0
        ) {
            return res.status(400).json({
                message: "Order, reason and return items are required",
            });
        }

        const parsedOrderId = Number(order_id);

        if (!Number.isInteger(parsedOrderId) || parsedOrderId <= 0) {
            return res.status(400).json({
                message: "Invalid order ID",
            });
        }

        const { data, error } = await supabase.rpc(
            "create_return_request",
            {
                p_order_id: parsedOrderId,
                p_user_id: userId,
                p_reason: reason,
                p_customer_note: customer_note || null,
                p_items: items,
            }
        );

        if (error) throw error;

        return res.status(201).json({
            message: "Return request submitted successfully",
            return_request_id: data,
        });
    } catch (error) {
        return handleError(res, error);
    }
};

// ============================================
// CUSTOMER: Get own return requests
// GET /api/returns
// ============================================
export const getMyReturnRequests = async (req, res) => {
    try {
        const userId = await getDatabaseUserId(req.user.uid);

        const { data, error } = await supabase
            .from("return_requests")
            .select(`
                *,
                return_request_items (
                    id,
                    product_id,
                    quantity,
                    unit_price,
                    products (
                        id,
                        title,
                        thumbnail
                    )
                ),
                orders (
                    id,
                    status,
                    created_at,
                    delivered_at
                )
            `)
            .eq("user_id", userId)
            .order("created_at", { ascending: false });

        if (error) throw error;

        return res.status(200).json({
            requests: data,
        });
    } catch (error) {
        return handleError(res, error);
    }
};

// ============================================
// CUSTOMER: Get one own return request
// GET /api/returns/:id
// ============================================
export const getMyReturnRequestById = async (req, res) => {
    try {
        const userId = await getDatabaseUserId(req.user.uid);
        const requestId = getValidRequestId(req.params.id);

        const { data, error } = await supabase
            .from("return_requests")
            .select(`
                *,
                return_request_items (
                    *,
                    products (
                        id,
                        title,
                        thumbnail
                    )
                ),
                orders (
                    id,
                    status,
                    created_at,
                    delivered_at
                ),
                return_history (*)
            `)
            .eq("id", requestId)
            .eq("user_id", userId)
            .single();

        if (error) throw error;

        return res.status(200).json({
            request: data,
        });
    } catch (error) {
        return handleError(res, error);
    }
};

// ============================================
// ADMIN: Get all return requests
// GET /api/admin/returns
// ============================================
export const getAllReturnRequests = async (req, res) => {
    try {
        const { status } = req.query;

        let query = supabase
            .from("return_requests")
            .select(`
                *,
                return_request_items (
                    *,
                    products (
                        id,
                        title,
                        thumbnail,
                        price
                    )
                ),
                orders (
                    id,
                    customer_name,
                    email,
                    phone,
                    address,
                    total_price,
                    status,
                    created_at,
                    delivered_at
                )
            `)
            .order("created_at", { ascending: false });

        if (status && status !== "All") {
            query = query.eq("status", status);
        }

        const { data, error } = await query;

        if (error) throw error;

        return res.status(200).json({
            requests: data,
        });
    } catch (error) {
        return handleError(res, error);
    }
};

// ============================================
// ADMIN: Approve or reject return
// PATCH /api/admin/returns/:id/review
// ============================================
export const reviewReturnRequest = async (req, res) => {
    try {
        const requestId = getValidRequestId(req.params.id);

        const { approved, admin_note } = req.body;

        if (typeof approved !== "boolean") {
            return res.status(400).json({
                message: "approved must be true or false",
            });
        }

        const { error } = await supabase.rpc(
            "review_return_request",
            {
                p_return_request_id: requestId,
                p_approved: approved,
                p_admin_note: admin_note || null,
                p_reviewed_by: req.user.uid,
            }
        );

        if (error) throw error;

        return res.status(200).json({
            message: approved
                ? "Return request approved"
                : "Return request rejected",
        });
    } catch (error) {
        return handleError(res, error);
    }
};

// ============================================
// ADMIN: Mark returned products as received
// POST /api/admin/returns/:id/receive
// ============================================
export const receiveReturnProducts = async (req, res) => {
    try {
        const requestId = getValidRequestId(req.params.id);

        const { error } = await supabase.rpc(
            "receive_return_products",
            {
                p_return_request_id: requestId,
                p_received_by: req.user.uid,
            }
        );

        if (error) throw error;

        return res.status(200).json({
            message: "Products received and inventory updated successfully",
        });
    } catch (error) {
        return handleError(res, error);
    }
};

// ============================================
// ADMIN: Record refund completion
// POST /api/admin/returns/:id/refund
// ============================================
export const completeReturnRefund = async (req, res) => {
    try {
        const requestId = getValidRequestId(req.params.id);

        const { refund_reference } = req.body;

        const { error } = await supabase.rpc(
            "complete_return_refund",
            {
                p_return_request_id: requestId,
                p_refund_reference: refund_reference || null,
                p_processed_by: req.user.uid,
            }
        );

        if (error) throw error;

        return res.status(200).json({
            message: "Refund recorded successfully",
        });
    } catch (error) {
        return handleError(res, error);
    }
};
