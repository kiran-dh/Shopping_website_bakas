
import supabase from "../config/supabase.js";

export const getDashboardStats = async (req, res) => {
    try {
        const [
            ordersResult,
            productsResult,
            customersResult
        ] = await Promise.all([
            supabase
                .from("orders")
                .select("id, total_price, status, created_at"),

            supabase
                .from("products")
                .select("id, stock"),

            supabase
                .from("users")
                .select("id")
                .eq("role", "customer")
        ]);

        if (ordersResult.error) throw ordersResult.error;
        if (productsResult.error) throw productsResult.error;
        if (customersResult.error) throw customersResult.error;

        const orders = ordersResult.data || [];
        const products = productsResult.data || [];
        const customers = customersResult.data || [];

        const totalRevenue = orders
            .filter(order => order.status !== "Cancelled")
            .reduce(
                (sum, order) => sum + Number(order.total_price || 0),
                0
            );

        const statusCounts = {
            Pending: 0,
            Processing: 0,
            Shipped: 0,
            Delivered: 0,
            Cancelled: 0
        };

        orders.forEach(order => {
            if (statusCounts[order.status] !== undefined) {
                statusCounts[order.status]++;
            }
        });

        const lowStockProducts = products.filter(
            product => Number(product.stock) <= 5
        ).length;

        const recentOrders = [...orders]
            .sort(
                (a, b) =>
                    new Date(b.created_at) - new Date(a.created_at)
            )
            .slice(0, 5);

        return res.status(200).json({
            totalOrders: orders.length,
            totalProducts: products.length,
            totalCustomers: customers.length,
            totalRevenue,
            lowStockProducts,
            statusCounts,
            recentOrders
        });

    } catch (error) {
        console.error("Dashboard stats error:", error);

        return res.status(500).json({
            message: error.message
        });
    }
};
