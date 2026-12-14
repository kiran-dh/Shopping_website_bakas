
import { useCallback, useEffect, useMemo, useState } from "react";
import { api } from "../../api/api";
import "./MyOrders.css";

const STATUSES = [
    "All",
    "Pending",
    "Processing",
    "Shipped",
    "Delivered",
    "Cancelled"
];

const money = (value) => `$${Number(value || 0).toFixed(2)}`;

const getOrderItems = (order) => order.order_items || [];

const RETURNED_STATUSES = new Set([
    "Approved",
    "Received",
    "Refunded",
    "Completed"
]);

const getReturnedQuantities = (returnRequests) => {
    const returnedByProduct = new Map();

    returnRequests
        .filter((request) => RETURNED_STATUSES.has(request.status))
        .forEach((request) => {
            (request.return_request_items || []).forEach((item) => {
                const productId = Number(item.product_id);
                returnedByProduct.set(
                    productId,
                    (returnedByProduct.get(productId) || 0) + Number(item.quantity || 0)
                );
            });
        });

    return returnedByProduct;
};

const getRemainingOrderItems = (order, returnRequests) => {
    const returnedByProduct = getReturnedQuantities(returnRequests);

    return getOrderItems(order)
        .map((item) => ({
            ...item,
            quantity: Math.max(
                0,
                Number(item.quantity || 0) -
                    (returnedByProduct.get(Number(item.product_id)) || 0)
            )
        }))
        .filter((item) => item.quantity > 0);
};

const getProduct = (item) => {
    return Array.isArray(item.products)
        ? item.products[0]
        : item.products;
};

export default function MyOrders() {
    const [orders, setOrders] = useState([]);
    const [products, setProducts] = useState([]);
    const [filter, setFilter] = useState("All");
    const [expandedOrder, setExpandedOrder] = useState(null);

    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");

    // Edit order
    const [editingOrder, setEditingOrder] = useState(null);
    const [editForm, setEditForm] = useState({
        customer_name: "",
        email: "",
        phone: "",
        address: "",
        items: []
    });

    // Address change
    const [addressOrder, setAddressOrder] = useState(null);
    const [newAddress, setNewAddress] = useState("");
    const [addressNote, setAddressNote] = useState("");

    // Order history
    const [historyOrder, setHistoryOrder] = useState(null);
    const [history, setHistory] = useState([]);
    const [addressRequests, setAddressRequests] = useState([]);

    // Return requests
    const [returnRequests, setReturnRequests] = useState([]);
    const [returnOrder, setReturnOrder] = useState(null);
    const [returnReason, setReturnReason] = useState("");
    const [returnNote, setReturnNote] = useState("");
    const [returnItems, setReturnItems] = useState([]);

    // Fetch customer return requests
    const fetchReturnRequests = useCallback(async () => {
        try {
            const response = await api("/returns");

            setReturnRequests(
                Array.isArray(response)
                    ? response
                    : response.requests || []
            );
        } catch (err) {
            console.error("Failed to load return requests:", err);
        }
    }, []);

    // Fetch orders
    const fetchOrders = useCallback(async () => {
        try {
            setLoading(true);
            setError("");

            const response = await api("/orders");

            setOrders(
                Array.isArray(response)
                    ? response
                    : response.orders || []
            );

            await fetchReturnRequests();
        } catch (err) {
            setError(err.message || "Failed to load orders");
        } finally {
            setLoading(false);
        }
    }, [fetchReturnRequests]);

    useEffect(() => {
        fetchOrders();
    }, [fetchOrders]);

    const filteredOrders = useMemo(() => {
        if (filter === "All") return orders;

        return orders.filter(
            (order) => order.status === filter
        );
    }, [orders, filter]);

    // Fetch products for editing orders
    const fetchProducts = async () => {
        const response = await api("/products");

        const rows = Array.isArray(response)
            ? response
            : response.products || response.data || [];

        setProducts(rows);
        return rows;
    };

    const openOrder = (orderId) => {
        setExpandedOrder((current) =>
            current === orderId ? null : orderId
        );
    };

    // =========================================
    // EDIT ORDER
    // =========================================

    const startEditing = async (order) => {
        try {
            setSaving(true);
            setError("");

            await fetchProducts();

            setEditingOrder(order);

            setEditForm({
                customer_name: order.customer_name || "",
                email: order.email || "",
                phone: order.phone || "",
                address: order.address || "",
                items: getOrderItems(order).map((item) => ({
                    product_id: item.product_id,
                    quantity: item.quantity
                }))
            });
        } catch (err) {
            setError(err.message || "Unable to load products");
        } finally {
            setSaving(false);
        }
    };

    const updateEditField = (field, value) => {
        setEditForm((prev) => ({
            ...prev,
            [field]: value
        }));
    };

    const updateItemQuantity = (productId, quantity) => {
        setEditForm((prev) => ({
            ...prev,
            items: prev.items.map((item) =>
                item.product_id === productId
                    ? {
                        ...item,
                        quantity: Math.max(1, Number(quantity) || 1)
                    }
                    : item
            )
        }));
    };

    const removeItem = (productId) => {
        setEditForm((prev) => ({
            ...prev,
            items: prev.items.filter(
                (item) => item.product_id !== productId
            )
        }));
    };

    const addProduct = (productId) => {
        const id = Number(productId);

        if (!id) return;

        setEditForm((prev) => {
            const existing = prev.items.find(
                (item) => item.product_id === id
            );

            if (existing) {
                return {
                    ...prev,
                    items: prev.items.map((item) =>
                        item.product_id === id
                            ? {
                                ...item,
                                quantity: item.quantity + 1
                            }
                            : item
                    )
                };
            }

            return {
                ...prev,
                items: [
                    ...prev.items,
                    {
                        product_id: id,
                        quantity: 1
                    }
                ]
            };
        });
    };

    const calculateEditedTotal = () => {
        const subtotal = editForm.items.reduce((sum, item) => {
            const product = products.find(
                (p) => Number(p.id) === Number(item.product_id)
            );

            return sum + Number(product?.price || 0) * item.quantity;
        }, 0);

        return subtotal + subtotal * 0.05 + 10;
    };

    const saveOrder = async () => {
        if (!editingOrder) return;

        if (
            !editForm.customer_name.trim() ||
            !editForm.email.trim() ||
            !editForm.phone.trim() ||
            !editForm.address.trim()
        ) {
            alert("Please fill in all customer details.");
            return;
        }

        if (editForm.items.length === 0) {
            alert("An order must contain at least one product.");
            return;
        }

        try {
            setSaving(true);
            setError("");

            await api(`/orders/${editingOrder.id}`, {
                method: "PATCH",
                body: JSON.stringify({
                    ...editForm,
                    items: editForm.items.map((item) => ({
                        product_id: item.product_id,
                        quantity: item.quantity
                    }))
                })
            });

            setEditingOrder(null);
            await fetchOrders();

            alert("Order updated successfully.");
        } catch (err) {
            setError(err.message || "Failed to update order");
        } finally {
            setSaving(false);
        }
    };

    // =========================================
    // ADDRESS CHANGE
    // =========================================

    const startAddressChange = (order) => {
        setAddressOrder(order);
        setNewAddress("");
        setAddressNote("");
    };

    const submitAddressChange = async () => {
        if (!newAddress.trim()) {
            alert("Please enter the new address.");
            return;
        }

        try {
            setSaving(true);
            setError("");

            await api(`/orders/${addressOrder.id}/address-change`, {
                method: "POST",
                body: JSON.stringify({
                    new_address: newAddress.trim(),
                    customer_note: addressNote.trim()
                })
            });

            setAddressOrder(null);
            await fetchOrders();

            alert("Address change request submitted.");
        } catch (err) {
            setError(
                err.message || "Failed to submit address request"
            );
        } finally {
            setSaving(false);
        }
    };

    // =========================================
    // RETURN REQUEST
    // =========================================

    const isReturnEligible = (order) => {
        if (order.status !== "Delivered" || !order.delivered_at) {
            return false;
        }

        const deliveredTime = new Date(order.delivered_at).getTime();

        if (!Number.isFinite(deliveredTime)) {
            return false;
        }

        const sevenDays = 7 * 24 * 60 * 60 * 1000;

        return Date.now() <= deliveredTime + sevenDays;
    };

    const startReturn = (order) => {
        setReturnOrder(order);
        setReturnReason("");
        setReturnNote("");

        setReturnItems(
            getOrderItems(order).map((item) => {
                const product = getProduct(item);

                return {
                    product_id: item.product_id,
                    purchased_quantity: Number(item.quantity),
                    quantity: 1,
                    selected: false,
                    title: product?.title,
                    thumbnail: product?.thumbnail,
                    price: item.price
                };
            })
        );
    };

    const toggleReturnItem = (productId) => {
        setReturnItems((prev) =>
            prev.map((item) =>
                Number(item.product_id) === Number(productId)
                    ? {
                        ...item,
                        selected: !item.selected
                    }
                    : item
            )
        );
    };

    const updateReturnQuantity = (productId, quantity) => {
        setReturnItems((prev) =>
            prev.map((item) => {
                if (
                    Number(item.product_id) !== Number(productId)
                ) {
                    return item;
                }

                const parsedQuantity = Number(quantity);

                return {
                    ...item,
                    quantity: Math.min(
                        item.purchased_quantity,
                        Math.max(
                            1,
                            Number.isFinite(parsedQuantity)
                                ? parsedQuantity
                                : 1
                        )
                    )
                };
            })
        );
    };

    const submitReturnRequest = async () => {
        if (!returnOrder) return;

        if (!returnReason) {
            alert("Please select a return reason.");
            return;
        }

        const selectedItems = returnItems.filter(
            (item) => item.selected
        );

        if (selectedItems.length === 0) {
            alert("Please select at least one product to return.");
            return;
        }

        if (!isReturnEligible(returnOrder)) {
            alert(
                "The return window has expired or the delivery date is unavailable."
            );
            return;
        }

        try {
            setSaving(true);
            setError("");

            await api("/returns", {
                method: "POST",
                body: JSON.stringify({
                    order_id: returnOrder.id,
                    reason: returnReason,
                    customer_note: returnNote.trim(),
                    items: selectedItems.map((item) => ({
                        product_id: item.product_id,
                        quantity: item.quantity
                    }))
                })
            });

            setReturnOrder(null);
            setReturnItems([]);
            setReturnReason("");
            setReturnNote("");

            await fetchReturnRequests();

            alert(
                "Your return request has been submitted successfully."
            );
        } catch (err) {
            setError(
                err.message || "Failed to submit return request"
            );
        } finally {
            setSaving(false);
        }
    };

    // =========================================
    // ORDER HISTORY
    // =========================================

    const showHistory = async (order) => {
        try {
            setSaving(true);
            setError("");

            const [historyResponse, requestsResponse] =
                await Promise.all([
                    api(`/orders/${order.id}/history`),
                    api(`/orders/${order.id}/address-change-requests`)
                ]);

            setHistory(
                Array.isArray(historyResponse)
                    ? historyResponse
                    : []
            );

            setAddressRequests(
                Array.isArray(requestsResponse)
                    ? requestsResponse
                    : []
            );

            setHistoryOrder(order);
        } catch (err) {
            setError(
                err.message || "Failed to load order history"
            );
        } finally {
            setSaving(false);
        }
    };

    // =========================================
    // LOADING
    // =========================================

    if (loading) {
        return (
            <div className="my-orders-page">
                <div className="orders-loading">
                    Loading your orders...
                </div>
            </div>
        );
    }

    // =========================================
    // MAIN UI
    // =========================================

    return (
        <div className="my-orders-page">

            <div className="my-orders-header">
                <div>
                    <h1>My Orders</h1>
                    <p>Track and manage your purchases.</p>
                </div>

                <button
                    className="orders-refresh-btn"
                    onClick={fetchOrders}
                    disabled={loading}
                >
                    Refresh
                </button>
            </div>

            {error && (
                <div className="orders-error">
                    {error}
                </div>
            )}

            <div className="orders-filters">
                {STATUSES.map((status) => (
                    <button
                        key={status}
                        className={filter === status ? "active" : ""}
                        onClick={() => setFilter(status)}
                    >
                        {status}

                        {status === "All" && (
                            <span>{orders.length}</span>
                        )}
                    </button>
                ))}
            </div>

            {filteredOrders.length === 0 ? (
                <div className="orders-empty">
                    <div className="orders-empty-icon">📦</div>
                    <h2>No orders found</h2>
                    <p>
                        Your orders will appear here after checkout.
                    </p>
                </div>
            ) : (
                <div className="orders-list">

                    {filteredOrders.map((order) => {
                        const orderReturns = returnRequests.filter(
                            (request) =>
                                Number(request.order_id) === Number(order.id)
                        );
                        const originalItems = getOrderItems(order);
                        const returnedQuantities = getReturnedQuantities(orderReturns);
                        const items = getRemainingOrderItems(order, orderReturns);
                        const expanded = expandedOrder === order.id;

                        const deliveredTime = order.delivered_at
                            ? new Date(order.delivered_at).getTime()
                            : NaN;

                        const returnWindowExpired =
                            Number.isFinite(deliveredTime) &&
                            Date.now() >
                                deliveredTime + 7 * 24 * 60 * 60 * 1000;

                        return (
                            <div
                                className="order-card"
                                key={order.id}
                            >

                                <div className="order-card-top">
                                    <div>
                                        <span className="order-label">
                                            ORDER #{order.id}
                                        </span>

                                        <p className="order-date">
                                            {new Date(
                                                order.created_at
                                            ).toLocaleString()}
                                        </p>
                                    </div>

                                    <span
                                        className={`order-status status-${order.status?.toLowerCase()}`}
                                    >
                                        {order.status}
                                    </span>
                                </div>

                                <div className="order-card-summary">
                                    <div>
                                        <strong>
                                            {items.length > 0
                                                ? `${items.length} product(s)`
                                                : "All items returned"}
                                        </strong>

                                        <span>
                                            {order.customer_name}
                                        </span>
                                    </div>

                                    {items.length > 0 && (
                                        <div className="order-total">
                                            {money(order.total_price)}
                                        </div>
                                    )}
                                </div>

                                {/* Return request status */}
                                {orderReturns.length > 0 && (
                                    <div className="return-status-section">
                                        <h3>Return requests</h3>

                                        {orderReturns.map((request) => (
                                            <div
                                                className="return-status-item"
                                                key={request.id}
                                            >
                                                <div>
                                                    <strong>
                                                        Return #{request.id}
                                                    </strong>

                                                    <span
                                                        className={`return-status-badge return-${String(
                                                            request.status
                                                        ).toLowerCase()}`}
                                                    >
                                                        {request.status}
                                                    </span>
                                                </div>

                                                <p>
                                                    Reason: {request.reason}
                                                </p>

                                                {request.refund_amount != null && (
                                                    <p>
                                                        Refund amount:{" "}
                                                        {money(request.refund_amount)}
                                                    </p>
                                                )}

                                                <p>
                                                    Refund status:{" "}
                                                    {request.refund_status}
                                                </p>

                                                {request.admin_note && (
                                                    <p>
                                                        Admin note:{" "}
                                                        {request.admin_note}
                                                    </p>
                                                )}
                                            </div>
                                        ))}
                                    </div>
                                )}

                                <div className="order-card-actions">

                                    <button
                                        className="order-secondary-btn"
                                        onClick={() => openOrder(order.id)}
                                    >
                                        {expanded
                                            ? "Hide details"
                                            : "View details"}
                                    </button>

                                    {order.status === "Pending" && (
                                        <button
                                            className="order-primary-btn"
                                            onClick={() => startEditing(order)}
                                            disabled={saving}
                                        >
                                            Edit order
                                        </button>
                                    )}

                                    {order.status === "Processing" && (
                                        <button
                                            className="order-primary-btn"
                                            onClick={() =>
                                                startAddressChange(order)
                                            }
                                        >
                                            Request address change
                                        </button>
                                    )}

                                    {order.status === "Delivered" &&
                                        items.length > 0 && (
                                        <button
                                            className="order-primary-btn"
                                            onClick={() => startReturn(order)}
                                            disabled={
                                                saving ||
                                                !isReturnEligible(order)
                                            }
                                            title={
                                                !order.delivered_at
                                                    ? "Delivery date unavailable"
                                                    : returnWindowExpired
                                                        ? "The 7-day return window has expired"
                                                        : "Request a return"
                                            }
                                        >
                                            {!order.delivered_at
                                                ? "Delivery date unavailable"
                                                : returnWindowExpired
                                                    ? "Return window expired"
                                                    : "Request Return"}
                                        </button>
                                    )}

                                    <button
                                        className="order-secondary-btn"
                                        onClick={() => showHistory(order)}
                                        disabled={saving}
                                    >
                                        History
                                    </button>
                                </div>

                                {/* Expanded order details */}
                                {expanded && (
                                    <div className="order-details">
                                        <h3>Order items</h3>

                                        {originalItems.map((item) => {
                                            const product = getProduct(item);
                                            const returnedQuantity =
                                                returnedQuantities.get(
                                                    Number(item.product_id)
                                                ) || 0;

                                            return (
                                                <div
                                                    className="order-product-row"
                                                    key={item.id}
                                                >
                                                    <img
                                                        src={
                                                            product?.thumbnail ||
                                                            "https://placehold.co/70"
                                                        }
                                                        alt={
                                                            product?.title ||
                                                            "Product"
                                                        }
                                                    />

                                                    <div className="order-product-info">
                                                        <strong>
                                                            {product?.title ||
                                                                `Product #${item.product_id}`}
                                                        </strong>

                                                        <span>
                                                            {money(item.price)} ×{" "}
                                                            {item.quantity}
                                                        </span>
                                                    </div>

                                                    <div className="order-item-summary">
                                                        <strong>
                                                            {money(
                                                                Number(item.price) *
                                                                item.quantity
                                                            )}
                                                        </strong>

                                                        {returnedQuantity > 0 && (
                                                            <span className="order-item-returned">
                                                                {returnedQuantity === Number(item.quantity)
                                                                    ? "Returned"
                                                                    : `${returnedQuantity} returned`}
                                                            </span>
                                                        )}
                                                    </div>
                                                </div>
                                            );
                                        })}

                                        <div className="order-delivery-info">
                                            <h3>Delivery information</h3>

                                            <p>
                                                <strong>Name:</strong>{" "}
                                                {order.customer_name}
                                            </p>

                                            <p>
                                                <strong>Email:</strong>{" "}
                                                {order.email}
                                            </p>

                                            <p>
                                                <strong>Phone:</strong>{" "}
                                                {order.phone}
                                            </p>

                                            <p>
                                                <strong>Address:</strong>{" "}
                                                {order.address}
                                            </p>

                                            <p>
                                                <strong>Payment:</strong>{" "}
                                                Cash on Delivery
                                            </p>
                                        </div>

                                        <div className="order-details-total">
                                            <span>Order total</span>
                                            <strong>
                                                {money(order.total_price)}
                                            </strong>
                                        </div>
                                    </div>
                                )}
                            </div>
                        );
                    })}
                </div>
            )}

            {/* =====================================
                EDIT ORDER MODAL
            ===================================== */}

            {editingOrder && (
                <div className="orders-modal-backdrop">
                    <div className="orders-modal">

                        <div className="orders-modal-header">
                            <div>
                                <h2>
                                    Edit Order #{editingOrder.id}
                                </h2>
                                <p>
                                    Changes are allowed while your order is Pending.
                                </p>
                            </div>

                            <button
                                className="modal-close"
                                onClick={() => setEditingOrder(null)}
                            >
                                ×
                            </button>
                        </div>

                        <div className="orders-form">
                            <label>
                                Full name
                                <input
                                    value={editForm.customer_name}
                                    onChange={(e) =>
                                        updateEditField(
                                            "customer_name",
                                            e.target.value
                                        )
                                    }
                                />
                            </label>

                            <label>
                                Email
                                <input
                                    type="email"
                                    value={editForm.email}
                                    onChange={(e) =>
                                        updateEditField(
                                            "email",
                                            e.target.value
                                        )
                                    }
                                />
                            </label>

                            <label>
                                Phone
                                <input
                                    value={editForm.phone}
                                    onChange={(e) =>
                                        updateEditField(
                                            "phone",
                                            e.target.value
                                        )
                                    }
                                />
                            </label>

                            <label>
                                Delivery address
                                <textarea
                                    rows="3"
                                    value={editForm.address}
                                    onChange={(e) =>
                                        updateEditField(
                                            "address",
                                            e.target.value
                                        )
                                    }
                                />
                            </label>
                        </div>

                        <div className="edit-products-section">
                            <h3>Products</h3>

                            {editForm.items.map((item) => {
                                const product = products.find(
                                    (p) =>
                                        Number(p.id) ===
                                        Number(item.product_id)
                                );

                                return (
                                    <div
                                        className="edit-product-row"
                                        key={item.product_id}
                                    >
                                        <div className="edit-product-info">
                                            <strong>
                                                {product?.title ||
                                                    `Product #${item.product_id}`}
                                            </strong>

                                            <span>
                                                {money(product?.price)}
                                            </span>
                                        </div>

                                        <input
                                            type="number"
                                            min="1"
                                            value={item.quantity}
                                            onChange={(e) =>
                                                updateItemQuantity(
                                                    item.product_id,
                                                    e.target.value
                                                )
                                            }
                                        />

                                        <button
                                            className="remove-product-btn"
                                            onClick={() =>
                                                removeItem(item.product_id)
                                            }
                                        >
                                            Remove
                                        </button>
                                    </div>
                                );
                            })}

                            <label className="add-product-label">
                                Add a product

                                <select
                                    value=""
                                    onChange={(e) =>
                                        addProduct(e.target.value)
                                    }
                                >
                                    <option value="">
                                        Choose product...
                                    </option>

                                    {products
                                        .filter(
                                            (product) =>
                                                Number(product.stock) > 0
                                        )
                                        .map((product) => (
                                            <option
                                                key={product.id}
                                                value={product.id}
                                            >
                                                {product.title} —{" "}
                                                {money(product.price)}
                                            </option>
                                        ))}
                                </select>
                            </label>
                        </div>

                        <div className="edit-order-total">
                            <span>Estimated new total</span>

                            <strong>
                                {money(calculateEditedTotal())}
                            </strong>

                            <small>
                                Final total is recalculated by the server using current prices.
                            </small>
                        </div>

                        <div className="orders-modal-actions">
                            <button
                                className="order-secondary-btn"
                                onClick={() => setEditingOrder(null)}
                                disabled={saving}
                            >
                                Cancel
                            </button>

                            <button
                                className="order-primary-btn"
                                onClick={saveOrder}
                                disabled={saving}
                            >
                                {saving ? "Saving..." : "Save changes"}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* =====================================
                ADDRESS CHANGE MODAL
            ===================================== */}

            {addressOrder && (
                <div className="orders-modal-backdrop">
                    <div className="orders-modal address-modal">

                        <div className="orders-modal-header">
                            <div>
                                <h2>Request address change</h2>
                                <p>
                                    Order #{addressOrder.id} · Processing
                                </p>
                            </div>

                            <button
                                className="modal-close"
                                onClick={() => setAddressOrder(null)}
                            >
                                ×
                            </button>
                        </div>

                        <div className="orders-form">
                            <label>
                                Current address
                                <textarea
                                    rows="2"
                                    value={addressOrder.address || ""}
                                    disabled
                                />
                            </label>

                            <label>
                                New delivery address
                                <textarea
                                    rows="4"
                                    value={newAddress}
                                    onChange={(e) =>
                                        setNewAddress(e.target.value)
                                    }
                                    placeholder="Enter your new address"
                                />
                            </label>

                            <label>
                                Reason (optional)
                                <textarea
                                    rows="2"
                                    value={addressNote}
                                    onChange={(e) =>
                                        setAddressNote(e.target.value)
                                    }
                                    placeholder="Why do you need to change the address?"
                                />
                            </label>
                        </div>

                        <p className="address-request-notice">
                            Your request must be approved by an admin.
                            Your current address remains active until approval.
                        </p>

                        <div className="orders-modal-actions">
                            <button
                                className="order-secondary-btn"
                                onClick={() => setAddressOrder(null)}
                                disabled={saving}
                            >
                                Cancel
                            </button>

                            <button
                                className="order-primary-btn"
                                onClick={submitAddressChange}
                                disabled={saving}
                            >
                                {saving
                                    ? "Submitting..."
                                    : "Submit request"}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* =====================================
                RETURN REQUEST MODAL
            ===================================== */}

            {returnOrder && (
                <div className="orders-modal-backdrop">
                    <div className="orders-modal return-modal">

                        <div className="orders-modal-header">
                            <div>
                                <h2>Request Return</h2>
                                <p>
                                    Order #{returnOrder.id} · Delivered
                                </p>
                            </div>

                            <button
                                className="modal-close"
                                onClick={() => setReturnOrder(null)}
                                disabled={saving}
                            >
                                ×
                            </button>
                        </div>

                        <p className="return-policy-notice">
                            Returns are accepted within 7 days of delivery.
                            Select the products and quantities you want to return.
                        </p>

                        <div className="return-products-section">
                            <h3>Select products</h3>

                            {returnItems.map((item) => (
                                <div
                                    className="return-product-row"
                                    key={item.product_id}
                                >
                                    <input
                                        type="checkbox"
                                        checked={item.selected}
                                        onChange={() =>
                                            toggleReturnItem(item.product_id)
                                        }
                                    />

                                    <img
                                        src={
                                            item.thumbnail ||
                                            "https://placehold.co/70"
                                        }
                                        alt={item.title || "Product"}
                                    />

                                    <div className="return-product-info">
                                        <strong>
                                            {item.title ||
                                                `Product #${item.product_id}`}
                                        </strong>

                                        <span>
                                            {money(item.price)} · Purchased:{" "}
                                            {item.purchased_quantity}
                                        </span>
                                    </div>

                                    <label className="return-quantity">
                                        <span>Qty</span>
                                        <input
                                            type="number"
                                            min="1"
                                            max={item.purchased_quantity}
                                            value={item.quantity}
                                            disabled={!item.selected}
                                            onChange={(e) =>
                                                updateReturnQuantity(
                                                    item.product_id,
                                                    e.target.value
                                                )
                                            }
                                        />
                                    </label>
                                </div>
                            ))}
                        </div>

                        <div className="orders-form return-form">
                            <label>
                                Return reason

                                <select
                                    value={returnReason}
                                    onChange={(e) =>
                                        setReturnReason(e.target.value)
                                    }
                                >
                                    <option value="">
                                        Select a reason
                                    </option>

                                    <option value="Product damaged">
                                        Product damaged
                                    </option>

                                    <option value="Defective product">
                                        Defective product
                                    </option>

                                    <option value="Wrong product delivered">
                                        Wrong product delivered
                                    </option>

                                    <option value="Missing parts">
                                        Missing parts
                                    </option>

                                    <option value="Product not as described">
                                        Product not as described
                                    </option>

                                    <option value="Other">
                                        Other
                                    </option>
                                </select>
                            </label>

                            <label>
                                Additional details (optional)

                                <textarea
                                    rows="4"
                                    value={returnNote}
                                    onChange={(e) =>
                                        setReturnNote(e.target.value)
                                    }
                                    placeholder="Tell us more about the issue..."
                                />
                            </label>
                        </div>

                        <p className="return-policy-notice">
                            Your request will be reviewed by our team.
                            Inventory is updated only after the returned
                            products are received and inspected.
                        </p>

                        <div className="orders-modal-actions">
                            <button
                                className="order-secondary-btn"
                                onClick={() => setReturnOrder(null)}
                                disabled={saving}
                            >
                                Cancel
                            </button>

                            <button
                                className="order-primary-btn"
                                onClick={submitReturnRequest}
                                disabled={saving}
                            >
                                {saving
                                    ? "Submitting..."
                                    : "Submit Return Request"}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* =====================================
                ORDER HISTORY MODAL
            ===================================== */}

            {historyOrder && (
                <div className="orders-modal-backdrop">
                    <div className="orders-modal history-modal">

                        <div className="orders-modal-header">
                            <div>
                                <h2>Order history</h2>
                                <p>Order #{historyOrder.id}</p>
                            </div>

                            <button
                                className="modal-close"
                                onClick={() => setHistoryOrder(null)}
                            >
                                ×
                            </button>
                        </div>

                        <h3>Order modifications</h3>

                        {history.length === 0 ? (
                            <p className="history-empty">
                                No modifications yet.
                            </p>
                        ) : (
                            history.map((entry) => (
                                <div
                                    className="history-entry"
                                    key={entry.id}
                                >
                                    <strong>
                                        {new Date(
                                            entry.created_at
                                        ).toLocaleString()}
                                    </strong>

                                    <span>Order details updated</span>
                                </div>
                            ))
                        )}

                        <h3>Address change requests</h3>

                        {addressRequests.length === 0 ? (
                            <p className="history-empty">
                                No address change requests.
                            </p>
                        ) : (
                            addressRequests.map((request) => (
                                <div
                                    className="history-entry"
                                    key={request.id}
                                >
                                    <strong>
                                        {new Date(
                                            request.created_at
                                        ).toLocaleString()}
                                    </strong>

                                    <span>
                                        Status: {request.status}
                                    </span>

                                    <p>
                                        <strong>Old:</strong>{" "}
                                        {request.old_address}
                                    </p>

                                    <p>
                                        <strong>New:</strong>{" "}
                                        {request.new_address}
                                    </p>

                                    {request.admin_note && (
                                        <p>
                                            <strong>Admin note:</strong>{" "}
                                            {request.admin_note}
                                        </p>
                                    )}
                                </div>
                            ))
                        )}

                        <div className="orders-modal-actions">
                            <button
                                className="order-primary-btn"
                                onClick={() => setHistoryOrder(null)}
                            >
                                Close
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
