
import { useEffect, useState } from "react";
import { api } from "../../api/api";
import "./AdminDashboard.css";

export default function AdminDashboard() {
    const [stats, setStats] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        const fetchDashboard = async () => {
            try {
                const response = await api("/admin/dashboard");
                setStats(response);
            } catch (err) {
                console.error("Dashboard fetch error:", err);
                setError(err.message || "Failed to load dashboard");
            } finally {
                setLoading(false);
            }
        };

        fetchDashboard();
    }, []);

    const formatCurrency = (amount) =>
        new Intl.NumberFormat("en-IN", {
            style: "currency",
            currency: "USD",
            maximumFractionDigits: 0
        }).format(amount || 0);

    const formatDate = (date) =>
        new Date(date).toLocaleDateString("en-IN", {
            day: "numeric",
            month: "short",
            year: "numeric"
        });

    if (loading) return <div className="dashboard-message">Loading dashboard...</div>;
    if (error) return <div className="dashboard-error">{error}</div>;
    if (!stats) return null;

    const summaryCards = [
        {
            title: "Total Orders",
            value: stats.totalOrders,
            icon: "📦",
            color: "blue"
        },
        {
            title: "Total Products",
            value: stats.totalProducts,
            icon: "🛍️",
            color: "purple"
        },
        {
            title: "Total Customers",
            value: stats.totalCustomers,
            icon: "👥",
            color: "green"
        },
        {
            title: "Total Revenue",
            value: formatCurrency(stats.totalRevenue),
            icon: "$",
            color: "orange"
        }
    ];

    return (
        <div className="admin-dashboard">

            <div className="dashboard-heading">
                <div>
                    <h1>Dashboard</h1>
                    <p>Overview of your store performance</p>
                </div>
            </div>

            {/* SUMMARY CARDS */}
            <div className="dashboard-stats-grid">
                {summaryCards.map((card) => (
                    <div className="dashboard-stat-card" key={card.title}>
                        <div className={`dashboard-stat-icon ${card.color}`}>
                            {card.icon}
                        </div>

                        <div>
                            <p>{card.title}</p>
                            <h2>{card.value}</h2>
                        </div>
                    </div>
                ))}
            </div>

            {/* ORDER STATUS */}
            <div className="dashboard-section">
                <h2>Order Overview</h2>

                <div className="order-status-grid">
                    {Object.entries(stats.statusCounts || {}).map(
                        ([status, count]) => (
                            <div className="order-status-card" key={status}>
                                <span className={`status-dot ${status.toLowerCase()}`} />
                                <p>{status}</p>
                                <h3>{count}</h3>
                            </div>
                        )
                    )}
                </div>
            </div>

            {/* LOW STOCK */}
            <div className="low-stock-alert">
                <div>
                    <h3>Low Stock Alert</h3>
                    <p>Products that need restocking</p>
                </div>

                <strong>{stats.lowStockProducts}</strong>
            </div>

            {/* RECENT ORDERS */}
            <div className="dashboard-section">
                <h2>Recent Orders</h2>

                {stats.recentOrders?.length ? (
                    <div className="recent-orders-table-wrapper">
                        <table className="recent-orders-table">
                            <thead>
                                <tr>
                                    <th>Order ID</th>
                                    <th>Customer</th>
                                    <th>Date</th>
                                    <th>Amount</th>
                                    <th>Status</th>
                                </tr>
                            </thead>

                            <tbody>
                                {stats.recentOrders.map((order) => (
                                    <tr key={order.id}>
                                        <td>#{order.id}</td>
                                        <td>{order.customer_name || "Customer"}</td>
                                        <td>{formatDate(order.created_at)}</td>
                                        <td>{formatCurrency(order.total_price)}</td>
                                        <td>
                                            <span className={`order-status-badge ${order.status.toLowerCase()}`}>
                                                {order.status}
                                            </span>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                ) : (
                    <p className="dashboard-empty">No orders found.</p>
                )}
            </div>

        </div>
    );
}
