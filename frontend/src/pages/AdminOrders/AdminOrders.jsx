
import { useCallback, useEffect, useState } from "react";
import { api } from "../../api/api";
import "./AdminOrders.css";

const STATUSES = [
    "Pending",
    "Processing",
    "Shipped",
    "Delivered",
    "Cancelled"
];

const NEXT_STATUS = {
    Pending: "Processing",
    Processing: "Shipped",
    Shipped: "Delivered"
};

export default function AdminOrders() {
    const [orders, setOrders] = useState([]);
    const [pagination, setPagination] = useState({
        page: 1,
        limit: 10,
        total: 0,
        totalPages: 1
    });

    const [statusFilter, setStatusFilter] = useState("");
    const [loading, setLoading] = useState(true);
    const [actionLoading, setActionLoading] = useState(false);
    const [error, setError] = useState("");

    const [selectedOrder, setSelectedOrder] = useState(null);
    const [detailsLoading, setDetailsLoading] = useState(false);

    const fetchOrders = useCallback(async () => {
        try {
            setLoading(true);
            setError("");

            const params = new URLSearchParams({
                page: String(pagination.page),
                limit: String(pagination.limit)
            });

            if (statusFilter) {
                params.set("status", statusFilter);
            }

            const response = await api(
                `/admin/orders?${params.toString()}`
            );

            setOrders(response.orders || []);
            setPagination((prev) => ({
                ...prev,
                ...response.pagination
            }));
        } catch (err) {
            console.error("Fetch orders error:", err);
            setError(err.message || "Failed to load orders.");
        } finally {
            setLoading(false);
        }
    }, [pagination.page, pagination.limit, statusFilter]);

    useEffect(() => {
        fetchOrders();
    }, [fetchOrders]);

    const formatCurrency = (amount) =>
        new Intl.NumberFormat("en-US", {
            style: "currency",
            currency: "USD",
            maximumFractionDigits: 2
        }).format(Number(amount || 0));

    const formatDate = (date) =>
        new Date(date).toLocaleString("en-IN", {
            day: "numeric",
            month: "short",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit"
        });

    const viewOrder = async (orderId) => {
        try {
            setDetailsLoading(true);
            setSelectedOrder(null);

            const response = await api(`/admin/orders/${orderId}`);
            setSelectedOrder(response);
        } catch (err) {
            console.error("Fetch order details error:", err);
            alert(err.message || "Failed to load order details.");
        } finally {
            setDetailsLoading(false);
        }
    };

    const updateStatus = async (order) => {
        const nextStatus = NEXT_STATUS[order.status];

        if (!nextStatus) return;

        const confirmed = window.confirm(
            `Change order #${order.id} from ${order.status} to ${nextStatus}?`
        );

        if (!confirmed) return;

        try {
            setActionLoading(true);

            await api(`/admin/orders/${order.id}/status`, {
                method: "PATCH",
                body: JSON.stringify({
                    status: nextStatus
                })
            });

            await fetchOrders();

            if (selectedOrder?.id === order.id) {
                await viewOrder(order.id);
            }
        } catch (err) {
            console.error("Update status error:", err);
            alert(err.message || "Failed to update order status.");
        } finally {
            setActionLoading(false);
        }
    };

    const cancelOrder = async (order) => {
        if (["Delivered", "Cancelled"].includes(order.status)) {
            return;
        }

        const confirmed = window.confirm(
            `Are you sure you want to cancel order #${order.id}? Inventory will be restored automatically.`
        );

        if (!confirmed) return;

        try {
            setActionLoading(true);

            await api(`/admin/orders/${order.id}/cancel`, {
                method: "POST"
            });

            await fetchOrders();

            if (selectedOrder?.id === order.id) {
                await viewOrder(order.id);
            }
        } catch (err) {
            console.error("Cancel order error:", err);
            alert(err.message || "Failed to cancel order.");
        } finally {
            setActionLoading(false);
        }
    };

    const changePage = (page) => {
        setPagination((prev) => ({
            ...prev,
            page
        }));
    };

    const changeFilter = (status) => {
        setStatusFilter(status);
        setPagination((prev) => ({
            ...prev,
            page: 1
        }));
    };

    const closeDetails = () => {
        setSelectedOrder(null);
    };

    return (
        <div className="admin-orders">

            <div className="admin-orders-heading">
                <div>
                    <h1>Orders</h1>
                    <p>Manage and track customer orders.</p>
                </div>

                <button
                    className="orders-refresh-button"
                    onClick={fetchOrders}
                    disabled={loading}
                >
                    ↻ Refresh
                </button>
            </div>

            {/* STATUS FILTERS */}
            <div className="orders-filters">
                <button
                    className={!statusFilter ? "selected" : ""}
                    onClick={() => changeFilter("")}
                >
                    All Orders
                </button>

                {STATUSES.map((status) => (
                    <button
                        key={status}
                        className={statusFilter === status ? "selected" : ""}
                        onClick={() => changeFilter(status)}
                    >
                        {status}
                    </button>
                ))}
            </div>

            {/* ORDERS TABLE */}
            <div className="orders-table-container">

                {loading ? (
                    <div className="orders-message">
                        Loading orders...
                    </div>
                ) : error ? (
                    <div className="orders-error">
                        {error}
                        <button onClick={fetchOrders}>Retry</button>
                    </div>
                ) : orders.length === 0 ? (
                    <div className="orders-message">
                        No orders found.
                    </div>
                ) : (
                    <div className="orders-table-scroll">
                        <table className="admin-orders-table">
                            <thead>
                                <tr>
                                    <th>Order ID</th>
                                    <th>Customer</th>
                                    <th>Date</th>
                                    <th>Items</th>
                                    <th>Total</th>
                                    <th>Status</th>
                                    <th>Actions</th>
                                </tr>
                            </thead>

                            <tbody>
                                {orders.map((order) => {
                                    const itemCount = (
                                        order.order_items || []
                                    ).reduce(
                                        (sum, item) =>
                                            sum + Number(item.quantity || 0),
                                        0
                                    );

                                    return (
                                        <tr key={order.id}>
                                            <td className="order-id">
                                                #{order.id}
                                            </td>

                                            <td>
                                                <div className="order-customer">
                                                    <strong>
                                                        {order.customer_name || "Customer"}
                                                    </strong>
                                                    <span>
                                                        {order.email || ""}
                                                    </span>
                                                </div>
                                            </td>

                                            <td>
                                                {formatDate(order.created_at)}
                                            </td>

                                            <td>{itemCount} items</td>

                                            <td className="order-total">
                                                {formatCurrency(order.total_price)}
                                            </td>

                                            <td>
                                                <span
                                                    className={`order-status-badge ${order.status?.toLowerCase()}`}
                                                >
                                                    {order.status}
                                                </span>
                                            </td>

                                            <td>
                                                <div className="order-actions">
                                                    <button
                                                        className="order-view-button"
                                                        onClick={() => viewOrder(order.id)}
                                                    >
                                                        View
                                                    </button>

                                                    {NEXT_STATUS[order.status] && (
                                                        <button
                                                            className="order-update-button"
                                                            onClick={() => updateStatus(order)}
                                                            disabled={actionLoading}
                                                        >
                                                            Mark {NEXT_STATUS[order.status]}
                                                        </button>
                                                    )}

                                                    {!["Delivered", "Cancelled"].includes(order.status) && (
                                                        <button
                                                            className="order-cancel-button"
                                                            onClick={() => cancelOrder(order)}
                                                            disabled={actionLoading}
                                                        >
                                                            Cancel
                                                        </button>
                                                    )}
                                                </div>
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                )}

            </div>

            {/* PAGINATION */}
            {!loading && orders.length > 0 && (
                <div className="orders-pagination">
                    <span>
                        {pagination.total} orders · Page {pagination.page} of{" "}
                        {pagination.totalPages}
                    </span>

                    <div>
                        <button
                            disabled={pagination.page <= 1}
                            onClick={() => changePage(pagination.page - 1)}
                        >
                            Previous
                        </button>

                        <button
                            disabled={pagination.page >= pagination.totalPages}
                            onClick={() => changePage(pagination.page + 1)}
                        >
                            Next
                        </button>
                    </div>
                </div>
            )}

            {/* ORDER DETAILS MODAL */}
            {(detailsLoading || selectedOrder) && (
                <div className="order-modal-overlay" onClick={closeDetails}>
                    <div
                        className="order-modal"
                        onClick={(event) => event.stopPropagation()}
                    >
                        {detailsLoading ? (
                            <div className="orders-message">
                                Loading order details...
                            </div>
                        ) : (
                            <>
                                <div className="order-modal-header">
                                    <div>
                                        <h2>Order #{selectedOrder.id}</h2>
                                        <p>
                                            {formatDate(selectedOrder.created_at)}
                                        </p>
                                    </div>

                                    <button
                                        className="order-modal-close"
                                        onClick={closeDetails}
                                    >
                                        ×
                                    </button>
                                </div>

                                <div className="order-modal-section">
                                    <h3>Customer Details</h3>
                                    <p><strong>Name:</strong> {selectedOrder.customer_name || "—"}</p>
                                    <p><strong>Email:</strong> {selectedOrder.email || "—"}</p>
                                    <p><strong>Phone:</strong> {selectedOrder.phone || "—"}</p>
                                    <p><strong>Address:</strong> {selectedOrder.address || "—"}</p>
                                </div>

                                <div className="order-modal-section">
                                    <h3>Order Items</h3>

                                    {(selectedOrder.order_items || []).map((item) => {
                                        const product = Array.isArray(item.products)
                                            ? item.products[0]
                                            : item.products || {};

                                        return (
                                            <div
                                                className="order-detail-item"
                                                key={item.id}
                                            >
                                                {product.thumbnail && (
                                                    <img
                                                        src={product.thumbnail}
                                                        alt={product.title || "Product"}
                                                    />
                                                )}

                                                <div>
                                                    <strong>
                                                        {product.title || `Product #${item.product_id}`}
                                                    </strong>
                                                    <span>
                                                        {item.quantity} × {formatCurrency(item.price)}
                                                    </span>
                                                </div>

                                                <strong>
                                                    {formatCurrency(
                                                        Number(item.quantity) * Number(item.price)
                                                    )}
                                                </strong>
                                            </div>
                                        );
                                    })}
                                </div>

                                <div className="order-modal-total">
                                    <span>Order Total</span>
                                    <strong>
                                        {formatCurrency(selectedOrder.total_price)}
                                    </strong>
                                </div>

                                <div className="order-modal-footer">
                                    <span
                                        className={`order-status-badge ${selectedOrder.status?.toLowerCase()}`}
                                    >
                                        {selectedOrder.status}
                                    </span>

                                    <div>
                                        {NEXT_STATUS[selectedOrder.status] && (
                                            <button
                                                className="order-update-button"
                                                disabled={actionLoading}
                                                onClick={() => updateStatus(selectedOrder)}
                                            >
                                                Mark {NEXT_STATUS[selectedOrder.status]}
                                            </button>
                                        )}

                                        {!["Delivered", "Cancelled"].includes(selectedOrder.status) && (
                                            <button
                                                className="order-cancel-button"
                                                disabled={actionLoading}
                                                onClick={() => cancelOrder(selectedOrder)}
                                            >
                                                Cancel Order
                                            </button>
                                        )}
                                    </div>
                                </div>
                            </>
                        )}
                    </div>
                </div>
            )}

        </div>
    );
}
