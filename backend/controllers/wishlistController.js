import supabase from "../config/supabase.js";

const getDatabaseUserId = async (firebaseUid) => {
    const { data, error } = await supabase
        .from("users")
        .select("id")
        .eq("firebase_uid", firebaseUid)
        .single();

    if (error || !data) {
        throw new Error("User not found");
    }

    return data.id;
};

// GET /api/wishlist
export const getWishlist = async (req, res) => {
    try {
        const userId = await getDatabaseUserId(req.user.uid);

        const { data, error } = await supabase
            .from("wishlist_items")
            .select("*, products (*)")
            .eq("user_id", userId)
            .order("created_at", { ascending: false });

        if (error) throw error;

        res.status(200).json(data);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// POST /api/wishlist
export const addToWishlist = async (req, res) => {
    try {
        const userId = await getDatabaseUserId(req.user.uid);
        const { product_id } = req.body;

        if (!product_id || !Number.isInteger(Number(product_id))) {
            return res.status(400).json({
                message: "Valid product_id is required"
            });
        }

        const { data: product, error: productError } = await supabase
            .from("products")
            .select("id")
            .eq("id", product_id)
            .single();

        if (productError || !product) {
            return res.status(404).json({ message: "Product not found" });
        }

        const { data, error } = await supabase
            .from("wishlist_items")
            .upsert(
                {
                    user_id: userId,
                    product_id: Number(product_id)
                },
                {
                    onConflict: "user_id,product_id",
                    ignoreDuplicates: true
                }
            )
            .select("*, products (*)");

        if (error) throw error;

        res.status(201).json({
            message: "Product added to wishlist",
            item: data?.[0] ?? null
        });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// DELETE /api/wishlist/:productId
export const removeFromWishlist = async (req, res) => {
    try {
        const userId = await getDatabaseUserId(req.user.uid);
        const { productId } = req.params;

        const { error } = await supabase
            .from("wishlist_items")
            .delete()
            .eq("user_id", userId)
            .eq("product_id", productId);

        if (error) throw error;

        res.status(200).json({
            message: "Product removed from wishlist"
        });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// DELETE /api/wishlist
export const clearWishlist = async (req, res) => {
    try {
        const userId = await getDatabaseUserId(req.user.uid);

        const { error } = await supabase
            .from("wishlist_items")
            .delete()
            .eq("user_id", userId);

        if (error) throw error;

        res.status(200).json({
            message: "Wishlist cleared"
        });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};