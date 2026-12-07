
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


// ADD PRODUCT TO CART
export const addToCart = async (req, res) => {
    try {
        const userId = await getDatabaseUserId(req.user.uid);

        const productId = Number(req.body.product_id);
        const quantity = Number(req.body.quantity ?? 1);

        // Validate input
        if (
            !Number.isInteger(productId) ||
            productId <= 0 ||
            !Number.isInteger(quantity) ||
            quantity <= 0
        ) {
            return res.status(400).json({
                message: "Invalid product_id or quantity"
            });
        }

        // Check if product exists
        const { data: product, error: productError } = await supabase
            .from("products")
            .select("id")
            .eq("id", productId)
            .maybeSingle();

        if (productError) throw productError;

        if (!product) {
            return res.status(404).json({
                message: "Product not found"
            });
        }

        // Atomically insert or increment existing quantity
        const { data, error } = await supabase.rpc("add_to_cart", {
            p_user_id: userId,
            p_product_id: productId,
            p_quantity: quantity
        });

        if (error) throw error;

        return res.status(200).json({
            message: "Product added to cart successfully",
            item: data?.[0] ?? null
        });

    } catch (error) {
        console.error("ADD TO CART ERROR:", error);

        return res.status(500).json({
            message: "Failed to add product to cart",
            error: error.message
        });
    }
};


// GET LOGGED-IN USER'S CART
export const getCart = async (req, res) => {
    try {
        const userId = await getDatabaseUserId(req.user.uid);

        const { data, error } = await supabase
            .from("cart_items")
            .select(`
                *,
                products (*)
            `)
            .eq("user_id", userId)
            .order("created_at", { ascending: false });

        if (error) throw error;

        return res.status(200).json(data);

    } catch (error) {
        console.error("GET CART ERROR:", error);

        return res.status(500).json({
            message: error.message
        });
    }
};


// UPDATE CART ITEM QUANTITY
export const updateCartItem = async (req, res) => {
    try {
        const userId = await getDatabaseUserId(req.user.uid);
        const cartItemId = Number(req.params.id);
        const quantity = Number(req.body.quantity);

        if (
            !Number.isInteger(cartItemId) ||
            cartItemId <= 0 ||
            !Number.isInteger(quantity) ||
            quantity <= 0
        ) {
            return res.status(400).json({
                message: "Invalid cart item ID or quantity"
            });
        }

        const { data, error } = await supabase
            .from("cart_items")
            .update({
                quantity,
                updated_at: new Date().toISOString()
            })
            .eq("id", cartItemId)
            .eq("user_id", userId)
            .select()
            .maybeSingle();

        if (error) throw error;

        if (!data) {
            return res.status(404).json({
                message: "Cart item not found"
            });
        }

        return res.status(200).json({
            message: "Cart quantity updated",
            item: data
        });

    } catch (error) {
        console.error("UPDATE CART ERROR:", error);

        return res.status(500).json({
            message: error.message
        });
    }
};


// REMOVE PRODUCT FROM CART
export const removeFromCart = async (req, res) => {
    try {
        const userId = await getDatabaseUserId(req.user.uid);
        const cartItemId = Number(req.params.id);

        if (!Number.isInteger(cartItemId) || cartItemId <= 0) {
            return res.status(400).json({
                message: "Invalid cart item ID"
            });
        }

        const { data, error } = await supabase
            .from("cart_items")
            .delete()
            .eq("id", cartItemId)
            .eq("user_id", userId)
            .select()
            .maybeSingle();

        if (error) throw error;

        if (!data) {
            return res.status(404).json({
                message: "Cart item not found"
            });
        }

        return res.status(200).json({
            message: "Product removed from cart"
        });

    } catch (error) {
        console.error("REMOVE CART ITEM ERROR:", error);

        return res.status(500).json({
            message: error.message
        });
    }
};


// CLEAR ENTIRE CART
export const clearCart = async (req, res) => {
    try {
        const userId = await getDatabaseUserId(req.user.uid);

        const { error } = await supabase
            .from("cart_items")
            .delete()
            .eq("user_id", userId);

        if (error) throw error;

        return res.status(200).json({
            message: "Cart cleared successfully"
        });

    } catch (error) {
        console.error("CLEAR CART ERROR:", error);

        return res.status(500).json({
            message: error.message
        });
    }
};
