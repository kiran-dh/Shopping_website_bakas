
import supabase from "../config/supabase.js";

// Get Supabase user ID using Firebase UID
const getDatabaseUserId = async (firebaseUid) => {
    const { data, error } = await supabase
        .from("users")
        .select("id")
        .eq("firebase_uid", firebaseUid)
        .single();

    if (error) throw error;

    return data.id;
};

const sendRpcError = (res, error) => {
    const message = error.message || "Request failed";

    const notFound = message.includes("Order not found");
    const conflict = [
        "Only Pending orders",
        "only be requested during Processing",
        "already reviewed",
        "already exists",
        "duplicate key",
        "Insufficient stock",
        "stock"
    ].some(value =>
        message.toLowerCase().includes(value.toLowerCase())
    );

    return res.status(
        notFound ? 404 : conflict ? 409 : 400
    ).json({ message });
};


// ========================================
// CREATE ORDER
// ========================================

export const createOrder = async (req, res) => {
    try {
        const userId = await getDatabaseUserId(req.user.uid);

        const {
            customer_name,
            email,
            phone,
            address,
            items
        } = req.body;

        if (!customer_name || !email || !phone || !address) {
            return res.status(400).json({
                message: "All customer details are required"
            });
        }

        if (!Array.isArray(items) || items.length === 0) {
            return res.status(400).json({
                message: "Order must contain at least one item"
            });
        }

        const validatedItems = [];

        for (const item of items) {
            const productId = Number(item.product_id);
            const quantity = Number(item.quantity);

            if (
                !Number.isSafeInteger(productId) ||
                productId <= 0 ||
                !Number.isSafeInteger(quantity) ||
                quantity <= 0
            ) {
                return res.status(400).json({
                    message: "Each item must contain a valid product_id and quantity"
                });
            }

            validatedItems.push({
                product_id: productId,
                quantity
            });
        }

        const { data, error } = await supabase.rpc(
            "create_order_with_inventory",
            {
                p_user_id: userId,
                p_customer_name: customer_name,
                p_email: email,
                p_phone: phone,
                p_address: address,
                p_items: validatedItems,
                p_created_by: req.user.uid
            }
        );

        if (error) {
            console.error("Create order RPC error:", error);
            return sendRpcError(res, error);
        }

        return res.status(201).json(data);

    } catch (error) {
        console.error("Create order error:", error);

        return res.status(500).json({
            message: "Internal server error"
        });
    }
};


// ========================================
// GET CUSTOMER ORDER HISTORY
// ========================================


export const getOrders = async (req, res) => {
    try {
        const userId = await getDatabaseUserId(req.user.uid);

        const { data, error } = await supabase
            .from("orders")
            .select(`
                id,
                user_id,
                customer_name,
                email,
                phone,
                address,
                total_price,
                status,
                created_at,
                delivered_at,
                order_items (
                    id,
                    product_id,
                    quantity,
                    price,
                    products (
                        id,
                        title,
                        thumbnail
                    )
                )
            `)
            .eq("user_id", userId)
            .order("created_at", { ascending: false });

        if (error) throw error;

        return res.status(200).json(data);

    } catch (error) {
        console.error("Get orders error:", error);

        return res.status(500).json({
            message: error.message
        });
    }
};



// ========================================
// GET CUSTOMER ORDER DETAILS
// ========================================

export const getOrdersById = async (req, res) => {
    try {
        const userId = await getDatabaseUserId(req.user.uid);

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
            .eq("user_id", userId)
            .maybeSingle();

        if (error) throw error;

        if (!data) {
            return res.status(404).json({
                message: "Order not found"
            });
        }

        return res.status(200).json(data);

    } catch (error) {
        console.error("Get order details error:", error);

        return res.status(500).json({
            message: error.message
        });
    }
};


// ========================================
// MODIFY PENDING ORDER
// ========================================

export const updateOrdersById = async (req, res) => {
    try {
        const userId = await getDatabaseUserId(req.user.uid);

        const {
            customer_name,
            email,
            phone,
            address,
            items
        } = req.body;

        if (!customer_name || !email || !phone || !address) {
            return res.status(400).json({
                message: "All customer details are required"
            });
        }

        if (!Array.isArray(items) || items.length === 0) {
            return res.status(400).json({
                message: "Order must contain at least one item"
            });
        }

        const validatedItems = [];

        for (const item of items) {
            const productId = Number(item.product_id);
            const quantity = Number(item.quantity);

            if (
                !Number.isSafeInteger(productId) ||
                productId <= 0 ||
                !Number.isSafeInteger(quantity) ||
                quantity <= 0
            ) {
                return res.status(400).json({
                    message: "Each item must contain a valid product_id and quantity"
                });
            }

            validatedItems.push({
                product_id: productId,
                quantity
            });
        }

        const { data, error } = await supabase.rpc(
            "modify_pending_order",
            {
                p_order_id: req.orderId,
                p_user_id: userId,
                p_customer_name: customer_name,
                p_email: email,
                p_phone: phone,
                p_address: address,
                p_items: validatedItems,
                p_changed_by: req.user.uid
            }
        );

        if (error) {
            console.error("Modify order RPC error:", error);
            return sendRpcError(res, error);
        }

        return res.status(200).json(data);

    } catch (error) {
        console.error("Modify order error:", error);

        return res.status(500).json({
            message: error.message
        });
    }
};


// ========================================
// REQUEST ADDRESS CHANGE DURING PROCESSING
// ========================================

export const requestAddressChange = async (req, res) => {
    try {
        const userId = await getDatabaseUserId(req.user.uid);

        const { new_address, customer_note = "" } = req.body;

        if (
            typeof new_address !== "string" ||
            !new_address.trim()
        ) {
            return res.status(400).json({
                message: "New address is required"
            });
        }

        const { data, error } = await supabase.rpc(
            "request_order_address_change",
            {
                p_order_id: req.orderId,
                p_user_id: userId,
                p_new_address: new_address.trim(),
                p_customer_note: customer_note
            }
        );

        if (error) {
            console.error("Address request RPC error:", error);
            return sendRpcError(res, error);
        }

        return res.status(201).json(data);

    } catch (error) {
        console.error("Address change request error:", error);

        return res.status(500).json({
            message: error.message
        });
    }
};


// ========================================
// GET ORDER MODIFICATION HISTORY
// ========================================

export const getOrderModificationHistory = async (req, res) => {
    try {
        const userId = await getDatabaseUserId(req.user.uid);

        // Verify order ownership before returning history
        const { data: order, error: orderError } = await supabase
            .from("orders")
            .select("id")
            .eq("id", req.orderId)
            .eq("user_id", userId)
            .maybeSingle();

        if (orderError) throw orderError;

        if (!order) {
            return res.status(404).json({
                message: "Order not found"
            });
        }

        const { data, error } = await supabase
            .from("order_modification_history")
            .select("*")
            .eq("order_id", req.orderId)
            .order("created_at", { ascending: false });

        if (error) throw error;

        return res.status(200).json(data);

    } catch (error) {
        console.error("Get modification history error:", error);

        return res.status(500).json({
            message: error.message
        });
    }
};


// ========================================
// GET ADDRESS CHANGE REQUESTS FOR AN ORDER
// ========================================

export const getOrderAddressChangeRequests = async (req, res) => {
    try {
        const userId = await getDatabaseUserId(req.user.uid);

        const { data: order, error: orderError } = await supabase
            .from("orders")
            .select("id")
            .eq("id", req.orderId)
            .eq("user_id", userId)
            .maybeSingle();

        if (orderError) throw orderError;

        if (!order) {
            return res.status(404).json({
                message: "Order not found"
            });
        }

        const { data, error } = await supabase
            .from("address_change_requests")
            .select("*")
            .eq("order_id", req.orderId)
            .order("created_at", { ascending: false });

        if (error) throw error;

        return res.status(200).json(data);

    } catch (error) {
        console.error("Get address requests error:", error);

        return res.status(500).json({
            message: error.message
        });
    }
};


// ========================================
// DELETE ORDER - DISABLED
// ========================================

export const deleteOrdersById = async (req, res) => {
    return res.status(405).json({
        message: "Orders cannot be deleted directly. Use the cancellation workflow."
    });
};
