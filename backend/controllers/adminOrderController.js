
import supabase from "../config/supabase.js";

// ========================================
// GET ALL ORDERS
// ========================================

export const getAllOrders = async (req, res) => {
    try {
        const page = Math.max(Number(req.query.page) || 1, 1);
        const limit = Math.min(
            Math.max(Number(req.query.limit) || 10, 1),
            100
        );

        const from = (page - 1) * limit;
        const to = from + limit - 1;

        let query = supabase
            .from("orders")
            .select(`
                *,
                order_items (
                    *,
                    products (
                        id,
                        title,
                        thumbnail
                    )
                )
            `, { count: "exact" })
            .order("created_at", { ascending: false })
            .range(from, to);

        if (req.query.status) {
            query = query.eq("status", req.query.status);
        }

        const { data, error, count } = await query;

        if (error) throw error;

        return res.status(200).json({
            orders: data,
            pagination: {
                page,
                limit,
                total: count,
                totalPages: Math.ceil(count / limit)
            }
        });

    } catch (error) {
        console.error("Get all orders error:", error);

        return res.status(500).json({
            message: error.message
        });
    }
};


// ========================================
// GET ORDER BY ID
// ========================================

export const getAdminOrderById = async (req, res) => {
    try {
        const { data, error } = await supabase
            .from("orders")
            .select(`
                *,
                order_items (
                    *,
                    products (*)
                )
            `)
            .eq("id", req.orderId)
            .maybeSingle();

        if (error) throw error;

        if (!data) {
            return res.status(404).json({
                message: "Order not found"
            });
        }

        return res.status(200).json(data);

    } catch (error) {
        console.error("Get admin order error:", error);

        return res.status(500).json({
            message: error.message
        });
    }
};


// ========================================
// UPDATE ORDER STATUS
// ========================================

export const updateOrderStatus = async (req, res) => {
    try {
        const { status } = req.body;

        const allowedTransitions = {
            Pending: ["Processing"],
            Processing: ["Shipped"],
            Shipped: ["Delivered"],
            Delivered: [],
            Cancelled: []
        };

        if (!Object.keys(allowedTransitions).includes(status)) {
            return res.status(400).json({
                message: "Invalid order status"
            });
        }

        const { data: existingOrder, error: findError } =
            await supabase
                .from("orders")
                .select("id, status")
                .eq("id", req.orderId)
                .maybeSingle();

        if (findError) throw findError;

        if (!existingOrder) {
            return res.status(404).json({
                message: "Order not found"
            });
        }

        if (!allowedTransitions[existingOrder.status]?.includes(status)) {
            return res.status(400).json({
                message: `Cannot change order status from ${existingOrder.status} to ${status}`
            });
        }

        const { data, error } = await supabase
            .from("orders")
            .update({ status })
            .eq("id", req.orderId)
            .eq("status", existingOrder.status)
            .select()
            .maybeSingle();

        if (error) throw error;

        if (!data) {
            return res.status(409).json({
                message: "Order status changed. Refresh and try again."
            });
        }

        return res.status(200).json({
            message: "Order status updated successfully",
            order: data
        });

    } catch (error) {
        console.error("Update order status error:", error);

        return res.status(500).json({
            message: error.message
        });
    }
};


// ========================================
// CANCEL ORDER AND RESTORE INVENTORY
// ========================================

export const cancelOrder = async (req, res) => {
    try {
        const { data, error } = await supabase.rpc(
            "cancel_order_with_inventory",
            {
                p_order_id: req.orderId,
                p_cancelled_by: req.user.uid
            }
        );

        if (error) {
            const message = error.message || "Cancellation failed";

            const notFound = message.includes("Order not found");
            const conflict = [
                "already cancelled",
                "cannot be cancelled",
                "Invalid order status"
            ].some(value =>
                message.toLowerCase().includes(value.toLowerCase())
            );

            return res.status(
                notFound ? 404 : conflict ? 409 : 400
            ).json({
                message
            });
        }

        return res.status(200).json(data);

    } catch (error) {
        console.error("Cancel order error:", error);

        return res.status(500).json({
            message: error.message
        });
    }
};


// ========================================
// GET ADDRESS CHANGE REQUESTS
// ========================================

export const getAddressChangeRequests = async (req, res) => {
    try {
        const page = Math.max(Number(req.query.page) || 1, 1);
        const limit = Math.min(
            Math.max(Number(req.query.limit) || 10, 1),
            100
        );

        const from = (page - 1) * limit;
        const to = from + limit - 1;

        let query = supabase
            .from("address_change_requests")
            .select(`
                *,
                orders (
                    id,
                    status,
                    customer_name,
                    email,
                    phone,
                    address,
                    total_price,
                    created_at
                )
            `, { count: "exact" })
            .order("created_at", { ascending: false })
            .range(from, to);

        if (req.query.status) {
            query = query.eq("status", req.query.status);
        }

        const { data, error, count } = await query;

        if (error) throw error;

        return res.status(200).json({
            requests: data,
            pagination: {
                page,
                limit,
                total: count,
                totalPages: Math.ceil(count / limit)
            }
        });

    } catch (error) {
        console.error("Get address change requests error:", error);

        return res.status(500).json({
            message: error.message
        });
    }
};


// ========================================
// REVIEW ADDRESS CHANGE REQUEST
// ========================================

export const reviewAddressChangeRequest = async (req, res) => {
    try {
        const { approved, admin_note = "" } = req.body;

        if (typeof approved !== "boolean") {
            return res.status(400).json({
                message: "approved must be true or false"
            });
        }

        // A rejection never changes the order or its delivery address, so it
        // remains safe to close a pending request after the order has moved
        // beyond Processing. Approval continues through the RPC below, where
        // the Processing-state guard protects address updates.
        if (!approved) {
            const { data, error } = await supabase
                .from("address_change_requests")
                .update({
                    status: "Rejected",
                    admin_note,
                    reviewed_by: req.user.uid,
                    reviewed_at: new Date().toISOString()
                })
                .eq("id", req.orderId)
                .eq("status", "Pending")
                .select()
                .maybeSingle();

            if (error) throw error;

            if (!data) {
                return res.status(409).json({
                    message: "This request has already been reviewed"
                });
            }

            return res.status(200).json(data);
        }

        const { data, error } = await supabase.rpc(
            "review_order_address_change",
            {
                p_request_id: req.orderId,
                p_approved: approved,
                p_reviewed_by: req.user.uid,
                p_admin_note: admin_note
            }
        );

        if (error) {
            const message = error.message || "Request review failed";

            const notFound = message.includes("not found");
            const conflict = [
                "already been reviewed",
                "no longer in Processing"
            ].some(value =>
                message.toLowerCase().includes(value.toLowerCase())
            );

            return res.status(
                notFound ? 404 : conflict ? 409 : 400
            ).json({
                message
            });
        }

        return res.status(200).json(data);

    } catch (error) {
        console.error("Review address request error:", error);

        return res.status(500).json({
            message: error.message
        });
    }
};
