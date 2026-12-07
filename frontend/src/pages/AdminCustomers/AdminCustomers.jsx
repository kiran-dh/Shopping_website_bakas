import { useEffect, useMemo, useState } from "react";
import { api } from "../../api/api";
import "./AdminCustomers.css";

const formatCurrency = (amount) =>
    new Intl.NumberFormat("en-US", {
        style: "currency",
        currency: "USD",
    }).format(Number(amount || 0));

const formatDate = (date) =>
    date
        ? new Date(date).toLocaleString("en-IN", {
            day: "numeric",
            month: "short",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit",
        })
        : "—";

export default function AdminCustomers() {
    const [customers, setCustomers] = useState([]);
    const [search, setSearch] = useState("");
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const [currentPage, setCurrentPage] = useState(1);
    const pageSize = 10;

    const [selectedCustomer, setSelectedCustomer] = useState(null);
    const [customerDetails, setCustomerDetails] = useState(null);
    const [detailsLoading, setDetailsLoading] = useState(false);
    const [detailsError, setDetailsError] = useState("");

    // Order details state
    const [selectedOrder, setSelectedOrder] = useState(null);
    const [orderDetails, setOrderDetails] = useState(null);
    const [orderLoading, setOrderLoading] = useState(false);
    const [orderError, setOrderError] = useState("");

    const fetchCustomers = async () => {
        try {
            setLoading(true);
            setError("");

            const response = await api("/admin/customers");
            setCustomers(Array.isArray(response) ? response : []);
        } catch (err) {
            console.error("Fetch customers error:", err);
            setError(err.message || "Failed to load customers.");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchCustomers();
    }, []);

    const openCustomerDetails = async (customer) => {
        setSelectedCustomer(customer);
        setCustomerDetails(null);
        setDetailsError("");
        setSelectedOrder(null);
        setOrderDetails(null);

        try {
            setDetailsLoading(true);

            const response = await api(`/admin/customers/${customer.id}`);
            setCustomerDetails(response);
        } catch (err) {
            console.error("Customer details error:", err);
            setDetailsError(
                err.message || "Failed to load customer details."
            );
        } finally {
            setDetailsLoading(false);
        }
    };

    const closeCustomerDetails = () => {
        setSelectedCustomer(null);
        setCustomerDetails(null);
        setDetailsError("");
        setSelectedOrder(null);
        setOrderDetails(null);
    };

    // FETCH COMPLETE ORDER DETAILS

    const openOrderDetails = async (order) => {
        setSelectedOrder(order);
        setOrderDetails(null);
        setOrderError("");

        try {
            setOrderLoading(true);

            const response = await api(`/admin/orders/${order.id}`);
            setOrderDetails(response);
        } catch (err) {
            console.error("Order details error:", err);
            setOrderError(
                err.message || "Failed to load order details."
            );
        } finally {
            setOrderLoading(false);
        }
    };

    const closeOrderDetails = () => {
        setSelectedOrder(null);
        setOrderDetails(null);
        setOrderError("");
    };

    const filteredCustomers = useMemo(() => {
        const searchValue = search.toLowerCase().trim();

        return customers.filter((customer) =>
            [customer.name, customer.email]
                .filter(Boolean)
                .some((value) =>
                    value.toLowerCase().includes(searchValue)
                )
        );
    }, [customers, search]);

    const totalPages = Math.ceil(filteredCustomers.length / pageSize);

    const paginatedCustomers = filteredCustomers.slice(
        (currentPage - 1) * pageSize,
        currentPage * pageSize
    );

    const handleSearch = (value) => {
        setSearch(value);
        setCurrentPage(1);
    };

    if (loading) {
        return (
            <div className="customers-loading">
                Loading customers...
            </div>
        );
    }

    return (
        <div className="admin-customers">

            {/* HEADER */}

            <div className="customers-header">
                <div>
                    <h1>Customers</h1>
                    <p>
                        Manage customers and view their purchase activity.
                    </p>
                </div>

                <button
                    onClick={fetchCustomers}
                    className="refresh-btn"
                >
                    ↻ Refresh
                </button>
            </div>

            {error && (
                <div className="customers-error">
                    {error}
                </div>
            )}

            {/* SUMMARY */}

            <div className="customers-stats">
                <div className="customer-stat-card">
                    <span>Total Customers</span>
                    <h2>{customers.length}</h2>
                </div>

                <div className="customer-stat-card">
                    <span>Filtered Results</span>
                    <h2>{filteredCustomers.length}</h2>
                </div>
            </div>

            {/* CUSTOMER TABLE */}

            <div className="customers-content">
                <div className="customers-toolbar">
                    <input
                        type="text"
                        placeholder="Search by name or email..."
                        value={search}
                        onChange={(event) =>
                            handleSearch(event.target.value)
                        }
                    />

                    <span>
                        {filteredCustomers.length} customers found
                    </span>
                </div>

                <div className="customers-table-wrapper">
                    <table className="customers-table">
                        <thead>
                            <tr>
                                <th>Customer</th>
                                <th>Email</th>
                                <th>Role</th>
                                <th>Action</th>
                            </tr>
                        </thead>

                        <tbody>
                            {paginatedCustomers.length === 0 ? (
                                <tr>
                                    <td
                                        colSpan="4"
                                        className="empty-customers"
                                    >
                                        No customers found.
                                    </td>
                                </tr>
                            ) : (
                                paginatedCustomers.map((customer) => (
                                    <tr key={customer.id}>
                                        <td>
                                            <div className="customer-profile">
                                                {customer.picture ? (
                                                    <img
                                                        src={customer.picture}
                                                        alt={
                                                            customer.name ||
                                                            "Customer"
                                                        }
                                                    />
                                                ) : (
                                                    <div className="customer-avatar">
                                                        {(customer.name || "U")
                                                            .charAt(0)
                                                            .toUpperCase()}
                                                    </div>
                                                )}

                                                <span>
                                                    {customer.name || "Unnamed"}
                                                </span>
                                            </div>
                                        </td>

                                        <td>
                                            {customer.email || "—"}
                                        </td>

                                        <td>
                                            <span className="customer-role">
                                                {customer.role}
                                            </span>
                                        </td>

                                        <td>
                                            <button
                                                className="view-customer-btn"
                                                onClick={() =>
                                                    openCustomerDetails(customer)
                                                }
                                            >
                                                View Details
                                            </button>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>

                {totalPages > 1 && (
                    <div className="customers-pagination">
                        <button
                            disabled={currentPage === 1}
                            onClick={() =>
                                setCurrentPage((page) => page - 1)
                            }
                        >
                            Previous
                        </button>

                        <span>
                            Page {currentPage} of {totalPages}
                        </span>

                        <button
                            disabled={currentPage === totalPages}
                            onClick={() =>
                                setCurrentPage((page) => page + 1)
                            }
                        >
                            Next
                        </button>
                    </div>
                )}
            </div>

            {/* CUSTOMER DETAILS MODAL */}

            {selectedCustomer && (
                <div
                    className="customer-modal-overlay"
                    onClick={closeCustomerDetails}
                >
                    <div
                        className="customer-modal"
                        onClick={(event) => event.stopPropagation()}
                    >
                        <div className="customer-modal-header">
                            <div>
                                <h2>Customer Details</h2>
                                <p>Profile and purchase history</p>
                            </div>

                            <button
                                onClick={closeCustomerDetails}
                                className="customer-modal-close"
                            >
                                ×
                            </button>
                        </div>

                        {detailsLoading ? (
                            <div className="customers-loading">
                                Loading customer details...
                            </div>
                        ) : detailsError ? (
                            <div className="customers-error">
                                {detailsError}
                                <button
                                    onClick={() =>
                                        openCustomerDetails(selectedCustomer)
                                    }
                                >
                                    Retry
                                </button>
                            </div>
                        ) : customerDetails ? (
                            <>
                                {/* PROFILE */}

                                <div className="customer-detail-profile">
                                    {customerDetails.customer.picture ? (
                                        <img
                                            src={customerDetails.customer.picture}
                                            alt={customerDetails.customer.name}
                                        />
                                    ) : (
                                        <div className="customer-avatar customer-large-avatar">
                                            {(customerDetails.customer.name || "U")
                                                .charAt(0)
                                                .toUpperCase()}
                                        </div>
                                    )}

                                    <div>
                                        <h3>
                                            {customerDetails.customer.name ||
                                                "Unnamed Customer"}
                                        </h3>
                                        <p>
                                            {customerDetails.customer.email ||
                                                "No email"}
                                        </p>
                                    </div>
                                </div>

                                {/* CONTACT INFORMATION */}

                                <div className="customer-contact-section">
                                    <h3>Contact Information</h3>

                                    <div className="customer-contact-grid">
                                        <div>
                                            <span>Email</span>
                                            <strong>
                                                {customerDetails.customer.email || "—"}
                                            </strong>
                                        </div>

                                        <div>
                                            <span>Latest Order Phone</span>
                                            <strong>
                                                {customerDetails.orders[0]?.phone || "—"}
                                            </strong>
                                        </div>

                                        <div className="customer-address">
                                            <span>Latest Order Address</span>
                                            <strong>
                                                {customerDetails.orders[0]?.address || "—"}
                                            </strong>
                                        </div>
                                    </div>
                                </div>

                                {/* ORDER SUMMARY */}

                                <div className="customer-order-stats">
                                    <div>
                                        <span>Total Orders</span>
                                        <h3>
                                            {customerDetails.summary.totalOrders}
                                        </h3>
                                    </div>

                                    <div>
                                        <span>Delivered</span>
                                        <h3>
                                            {customerDetails.summary.completedOrders}
                                        </h3>
                                    </div>

                                    <div>
                                        <span>Cancelled</span>
                                        <h3>
                                            {customerDetails.summary.cancelledOrders}
                                        </h3>
                                    </div>

                                    <div>
                                        <span>Lifetime Spending</span>
                                        <h3>
                                            {formatCurrency(
                                                customerDetails.summary.totalSpent
                                            )}
                                        </h3>
                                    </div>
                                </div>

                                {/* ORDER HISTORY */}

                                <div className="customer-order-history">
                                    <h3>Order History</h3>

                                    {customerDetails.orders.length === 0 ? (
                                        <div className="empty-customers">
                                            This customer has not placed any orders.
                                        </div>
                                    ) : (
                                        <div className="customer-orders-table-wrapper">
                                            <table className="customer-orders-table">
                                                <thead>
                                                    <tr>
                                                        <th>Order ID</th>
                                                        <th>Date</th>
                                                        <th>Amount</th>
                                                        <th>Status</th>
                                                        <th>Action</th>
                                                    </tr>
                                                </thead>

                                                <tbody>
                                                    {customerDetails.orders.map(
                                                        (order) => (
                                                            <tr key={order.id}>
                                                                <td>
                                                                    #{order.id}
                                                                </td>

                                                                <td>
                                                                    {formatDate(
                                                                        order.created_at
                                                                    )}
                                                                </td>

                                                                <td>
                                                                    {formatCurrency(
                                                                        order.total_price
                                                                    )}
                                                                </td>

                                                                <td>
                                                                    <span
                                                                        className={`customer-order-status ${order.status?.toLowerCase()}`}
                                                                    >
                                                                        {order.status}
                                                                    </span>
                                                                </td>

                                                                <td>
                                                                    <button
                                                                        className="view-order-btn"
                                                                        onClick={() =>
                                                                            openOrderDetails(order)
                                                                        }
                                                                    >
                                                                        View Order
                                                                    </button>
                                                                </td>
                                                            </tr>
                                                        )
                                                    )}
                                                </tbody>
                                            </table>
                                        </div>
                                    )}
                                </div>
                            </>
                        ) : null}
                    </div>
                </div>
            )}

            {/* ORDER DETAILS MODAL */}

            {selectedOrder && (
                <div
                    className="order-detail-overlay"
                    onClick={closeOrderDetails}
                >
                    <div
                        className="order-detail-modal"
                        onClick={(event) => event.stopPropagation()}
                    >
                        <div className="customer-modal-header">
                            <div>
                                <h2>Order #{selectedOrder.id}</h2>
                                <p>Complete order information</p>
                            </div>

                            <button
                                onClick={closeOrderDetails}
                                className="customer-modal-close"
                            >
                                ×
                            </button>
                        </div>

                        {orderLoading ? (
                            <div className="customers-loading">
                                Loading order details...
                            </div>
                        ) : orderError ? (
                            <div className="customers-error">
                                {orderError}
                                <button
                                    onClick={() =>
                                        openOrderDetails(selectedOrder)
                                    }
                                >
                                    Retry
                                </button>
                            </div>
                        ) : orderDetails ? (
                            <>
                                {/* ORDER OVERVIEW */}

                                <div className="order-detail-overview">
                                    <div>
                                        <span>Order Date</span>
                                        <strong>
                                            {formatDate(orderDetails.created_at)}
                                        </strong>
                                    </div>

                                    <div>
                                        <span>Order Status</span>
                                        <strong>
                                            <span
                                                className={`customer-order-status ${orderDetails.status?.toLowerCase()}`}
                                            >
                                                {orderDetails.status}
                                            </span>
                                        </strong>
                                    </div>

                                    <div>
                                        <span>Total Amount</span>
                                        <strong>
                                            {formatCurrency(orderDetails.total_price)}
                                        </strong>
                                    </div>
                                </div>

                                {/* CUSTOMER / DELIVERY DETAILS */}

                                <div className="order-delivery-section">
                                    <h3>Delivery Information</h3>

                                    <div className="order-delivery-grid">
                                        <div>
                                            <span>Customer</span>
                                            <strong>
                                                {orderDetails.customer_name || "—"}
                                            </strong>
                                        </div>

                                        <div>
                                            <span>Email</span>
                                            <strong>
                                                {orderDetails.email || "—"}
                                            </strong>
                                        </div>

                                        <div>
                                            <span>Phone</span>
                                            <strong>
                                                {orderDetails.phone || "—"}
                                            </strong>
                                        </div>

                                        <div>
                                            <span>Delivery Address</span>
                                            <strong>
                                                {orderDetails.address || "—"}
                                            </strong>
                                        </div>
                                    </div>
                                </div>

                                {/* ORDERED PRODUCTS */}

                                <div className="order-products-section">
                                    <h3>
                                        Ordered Products (
                                        {orderDetails.order_items?.length || 0}
                                        )
                                    </h3>

                                    {!orderDetails.order_items?.length ? (
                                        <div className="empty-customers">
                                            No order items found.
                                        </div>
                                    ) : (
                                        <div className="order-products-list">
                                            {orderDetails.order_items.map(
                                                (item) => {
                                                    const product =
                                                        item.products || {};

                                                    const quantity = Number(
                                                        item.quantity || 0
                                                    );

                                                    const unitPrice = Number(
                                                        item.unit_price ??
                                                        item.price ??
                                                        product.price ??
                                                        0
                                                    );

                                                    return (
                                                        <div
                                                            className="order-product-item"
                                                            key={item.id}
                                                        >
                                                            <div className="order-product-info">
                                                                {product.thumbnail ? (
                                                                    <img
                                                                        src={product.thumbnail}
                                                                        alt={product.title || "Product"}
                                                                    />
                                                                ) : (
                                                                    <div className="order-product-placeholder">
                                                                        📦
                                                                    </div>
                                                                )}

                                                                <div>
                                                                    <strong>
                                                                        {product.title ||
                                                                            `Product #${item.product_id}`}
                                                                    </strong>

                                                                    <span>
                                                                        Product ID:{" "}
                                                                        {item.product_id}
                                                                    </span>

                                                                    <span>
                                                                        Quantity: {quantity}
                                                                    </span>
                                                                </div>
                                                            </div>

                                                            <div className="order-product-pricing">
                                                                <span>
                                                                    {formatCurrency(unitPrice)} each
                                                                </span>

                                                                <strong>
                                                                    {formatCurrency(
                                                                        unitPrice * quantity
                                                                    )}
                                                                </strong>
                                                            </div>
                                                        </div>
                                                    );
                                                }
                                            )}
                                        </div>
                                    )}
                                </div>

                                {/* ORDER TOTAL */}

                                <div className="order-total-section">
                                    <span>Order Total</span>
                                    <strong>
                                        {formatCurrency(orderDetails.total_price)}
                                    </strong>
                                </div>
                            </>
                        ) : null}
                    </div>
                </div>
            )}
        </div>
    );
}