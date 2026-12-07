import supabase from "../config/supabase.js";

export const getAllCustomers = async (req, res) => {
    try {
        const { data, error } = await supabase
            .from("users")
            .select("id, name, email, picture, role")
            .eq("role", "customer")
            .order("name", { ascending: true });

        if (error) throw error;

        return res.status(200).json(data || []);
    } catch (error) {
        console.error("GET CUSTOMERS ERROR:", error);
        return res.status(500).json({ message: error.message });
    }
};

export const getCustomerDetails = async (req, res) => {
    try {
        const customerId = Number(req.params.id);

        if (!Number.isSafeInteger(customerId) || customerId <= 0) {
            return res.status(400).json({
                message: "Invalid customer ID",
            });
        }

        const { data: customer, error: customerError } = await supabase
            .from("users")
            .select("id, name, email, picture, role")
            .eq("id", customerId)
            .eq("role", "customer")
            .maybeSingle();

        if (customerError) throw customerError;

        if (!customer) {
            return res.status(404).json({
                message: "Customer not found",
            });
        }

        const { data: orders, error: ordersError } = await supabase
            .from("orders")
            .select(`
                id,
                created_at,
                customer_name,
                email,
                phone,
                address,
                total_price,
                status
            `)
            .eq("user_id", customerId)
            .order("created_at", { ascending: false });

        if (ordersError) throw ordersError;

        const customerOrders = orders || [];

        const totalOrders = customerOrders.length;

        const completedOrders = customerOrders.filter(
            (order) => order.status?.toLowerCase() === "delivered"
        ).length;

        const cancelledOrders = customerOrders.filter(
            (order) => order.status?.toLowerCase() === "cancelled"
        ).length;

        const totalSpent = customerOrders
            .filter(
                (order) => order.status?.toLowerCase() !== "cancelled"
            )
            .reduce(
                (total, order) => total + Number(order.total_price || 0),
                0
            );

        return res.status(200).json({
            customer,
            orders: customerOrders,
            summary: {
                totalOrders,
                completedOrders,
                cancelledOrders,
                totalSpent,
            },
        });
    } catch (error) {
        console.error("GET CUSTOMER DETAILS ERROR:", error);

        return res.status(500).json({
            message: error.message,
        });
    }
};