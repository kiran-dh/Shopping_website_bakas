
import supabase from "../config/supabase.js";

// GET /api/inventory
// Get all products and their stock information
export const getInventory = async (req, res) => {
    try {
        const { data, error } = await supabase
            .from("products")
            .select(`
                id,
                title,
                price,
                thumbnail,
                stock,
                low_stock_threshold,
                updated_at
            `)
            .order("title", { ascending: true });

        if (error) throw error;

        const inventory = data.map((product) => ({
            ...product,
            stock_status:
                product.stock === 0
                    ? "OUT_OF_STOCK"
                    : product.stock <= product.low_stock_threshold
                        ? "LOW_STOCK"
                        : "IN_STOCK"
        }));

        res.status(200).json(inventory);
    } catch (error) {
        console.error("Get inventory error:", error);
        res.status(500).json({
            message: error.message
        });
    }
};


// POST /api/inventory/:productId/adjust
// Adjust or restock product inventory
export const adjustInventory = async (req, res) => {
    try {
        const productId = Number(req.params.productId);
        const { quantity_change, transaction_type, reason } = req.body;

        if (!Number.isSafeInteger(productId) || productId <= 0) {
            return res.status(400).json({
                message: "Invalid product ID"
            });
        }

        if (
            !Number.isSafeInteger(quantity_change) ||
            quantity_change === 0
        ) {
            return res.status(400).json({
                message: "quantity_change must be a non-zero integer"
            });
        }

        if (!["RESTOCK", "ADJUSTMENT"].includes(transaction_type)) {
            return res.status(400).json({
                message: "Invalid transaction type"
            });
        }

        const { data, error } = await supabase.rpc(
            "adjust_inventory",
            {
                p_product_id: productId,
                p_quantity_change: quantity_change,
                p_transaction_type: transaction_type,
                p_reason: reason || null,
                p_created_by: req.user.uid
            }
        );

        if (error) throw error;

        res.status(200).json({
            message: "Inventory updated successfully",
            inventory: data
        });
    } catch (error) {
        console.error("Adjust inventory error:", error);

        res.status(400).json({
            message: error.message
        });
    }
};


// GET /api/inventory/transactions
// Get stock movement history
export const getInventoryTransactions = async (req, res) => {
    try {
        const { data, error } = await supabase
            .from("inventory_transactions")
            .select(`
                *,
                products (
                    id,
                    title,
                    thumbnail
                )
            `)
            .order("created_at", { ascending: false })
            .limit(100);

        if (error) throw error;

        res.status(200).json(data);
    } catch (error) {
        console.error("Get inventory transactions error:", error);

        res.status(500).json({
            message: error.message
        });
    }
};
