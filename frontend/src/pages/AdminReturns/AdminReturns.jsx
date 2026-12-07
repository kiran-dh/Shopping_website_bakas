
import { useCallback, useEffect, useState } from "react";
import { api } from "../../api/api";
import "./AdminReturns.css";

const FILTERS = [
    "All",
    "Pending",
    "Approved",
    "Rejected",
    "Received",
    "Completed"
];

const money = (value) => `$${Number(value || 0).toFixed(2)}`;

const getProduct = (item) =>
    Array.isArray(item.products) ? item.products[0] : item.products;

export default function AdminReturns() {
    const [requests, setRequests] = useState([]);
    const [filter, setFilter] = useState("All");
    const [loading, setLoading] = useState(true);
    const [processing, setProcessing] = useState(null);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");
    const [expandedId, setExpandedId] = useState(null);

    const [reviewingRequest, setReviewingRequest] = useState(null);
    const [adminNote, setAdminNote] = useState("");

    const [refundingRequest, setRefundingRequest] = useState(null);
    const [refundReference, setRefundReference] = useState("");

    const fetchRequests = useCallback(async () => {
        try {
            setLoading(true);
            setError("");

            const endpoint =
                filter === "All"
                    ? "/admin/returns"
                    : `/admin/returns?status=${encodeURIComponent(filter)}`;

            const response = await api(endpoint);

            setRequests(
                Array.isArray(response)
                    ? response
                    : response.requests || []
            );
        } catch (err) {
            setError(err.message || "Failed to load return requests");
        } finally {
            setLoading(false);
        }
    }, [filter]);

    useEffect(() => {
        fetchRequests();
    }, [fetchRequests]);

    const runAction = async (requestId, action, successMessage) => {
        try {
            setProcessing(requestId);
            setError("");
            setSuccess("");

            await action();

            setSuccess(successMessage);

            await fetchRequests();

            return true;
        } catch (err) {
            setError(err.message || "Operation failed");
            return false;
        } finally {
            setProcessing(null);
        }
    };

    // Approve or reject
    const reviewRequest = async (approved) => {
        if (!reviewingRequest) return;

        const requestId = reviewingRequest.id;

        const completed = await runAction(
            requestId,
            () =>
                api(`/admin/returns/${requestId}/review`, {
                    method: "PATCH",
                    body: JSON.stringify({
                        approved,
                        admin_note: adminNote.trim()
                    })
                }),
            approved
                ? "Return request approved."
                : "Return request rejected."
        );

        if (completed) {
            setReviewingRequest(null);
            setAdminNote("");
        }
    };

    // Mark products as received
    const receiveProducts = async (request) => {
        const confirmed = window.confirm(
            `Confirm that all products in return #${request.id} have been physically received and inspected? Inventory will be increased.`
        );

        if (!confirmed) return;

        await runAction(
            request.id,
            () =>
                api(`/admin/returns/${request.id}/receive`, {
                    method: "POST",
                    body: JSON.stringify({})
                }),
            "Products received. Inventory has been updated."
        );
    };

    // Complete refund
    const completeRefund = async () => {
        if (!refundingRequest) return;

        const requestId = refundingRequest.id;

        const completed = await runAction(
            requestId,
            () =>
                api(`/admin/returns/${requestId}/refund`, {
                    method: "POST",
                    body: JSON.stringify({
                        refund_reference: refundReference.trim() || null
                    })
                }),
            "Refund completion recorded successfully."
        );

        if (completed) {
            setRefundingRequest(null);
            setRefundReference("");
        }
    };

    const toggleExpanded = (id) => {
        setExpandedId((current) =>
            current === id ? null : id
        );
    };

    const pendingCount = requests.filter(
        (request) => request.status === "Pending"
    ).length;

    const totalRefunds = requests
        .filter((request) => request.refund_status === "Processed")
        .reduce(
            (sum, request) => sum + Number(request.refund_amount || 0),
            0
        );

    return (
        <div className="admin-returns-page">

            {/* Header */}
            <div className="admin-returns-header">
                <div>
                    <h1>Returns Management</h1>
                    <p>Review customer returns and manage refunds.</p>
                </div>

                <button
                    className="returns-refresh-btn"
                    onClick={fetchRequests}
                    disabled={loading}
                >
                    ↻ Refresh
                </button>
            </div>

            {/* Notifications */}
            {error && (
                <div className="returns-alert returns-alert-error">
                    {error}
                    <button onClick={() => setError("")}>×</button>
                </div>
            )}

            {success && (
                <div className="returns-alert returns-alert-success">
                    {success}
                    <button onClick={() => setSuccess("")}>×</button>
                </div>
            )}

            {/* Summary */}
            <div className="returns-stats">
                <div className="returns-stat-card">
                    <span>Total requests</span>
                    <strong>{requests.length}</strong>
                </div>

                <div className="returns-stat-card">
                    <span>Pending review</span>
                    <strong>{pendingCount}</strong>
                </div>

                <div className="returns-stat-card">
                    <span>Completed returns</span>
                    <strong>
                        {
                            requests.filter(
                                (request) => request.status === "Completed"
                            ).length
                        }
                    </strong>
                </div>

                <div className="returns-stat-card">
                    <span>Refunds processed</span>
                    <strong>{money(totalRefunds)}</strong>
                </div>
            </div>

            {/* Filters */}
            <div className="returns-filters">
                {FILTERS.map((status) => (
                    <button
                        key={status}
                        className={filter === status ? "active" : ""}
                        onClick={() => setFilter(status)}
                    >
                        {status}
                    </button>
                ))}
            </div>

            {/* Requests */}
            {loading ? (
                <div className="returns-empty">
                    Loading return requests...
                </div>
            ) : requests.length === 0 ? (
                <div className="returns-empty">
                    <div className="returns-empty-icon">↩️</div>
                    <h2>No return requests found</h2>
                    <p>Customer return requests will appear here.</p>
                </div>
            ) : (
                <div className="returns-list">
                    {requests.map((request) => {
                        const order = Array.isArray(request.orders)
                            ? request.orders[0]
                            : request.orders;

                        const items = request.return_request_items || [];
                        const expanded = expandedId === request.id;

                        const busy = processing === request.id;

                        return (
                            <div
                                className="return-card"
                                key={request.id}
                            >
                                {/* Request header */}
                                <div className="return-card-header">
                                    <div>
                                        <span className="return-request-id">
                                            RETURN #{request.id}
                                        </span>

                                        <h3>
                                            Order #{request.order_id}
                                        </h3>

                                        <span className="return-request-date">
                                            Requested:{" "}
                                            {new Date(
                                                request.created_at
                                            ).toLocaleString()}
                                        </span>
                                    </div>

                                    <span
                                        className={`return-admin-status status-${String(
                                            request.status
                                        ).toLowerCase()}`}
                                    >
                                        {request.status}
                                    </span>
                                </div>

                                {/* Customer details */}
                                <div className="return-customer-info">
                                    <div>
                                        <span>Customer</span>
                                        <strong>
                                            {order?.customer_name || "N/A"}
                                        </strong>
                                    </div>

                                    <div>
                                        <span>Email</span>
                                        <strong>
                                            {order?.email || "N/A"}
                                        </strong>
                                    </div>

                                    <div>
                                        <span>Phone</span>
                                        <strong>
                                            {order?.phone || "N/A"}
                                        </strong>
                                    </div>

                                    <div>
                                        <span>Products</span>
                                        <strong>{items.length}</strong>
                                    </div>
                                </div>

                                {/* Reason */}
                                <div className="return-reason">
                                    <span>Return reason</span>
                                    <strong>{request.reason}</strong>

                                    {request.customer_note && (
                                        <p>{request.customer_note}</p>
                                    )}
                                </div>

                                {/* Actions */}
                                <div className="return-card-actions">
                                    <button
                                        className="return-secondary-btn"
                                        onClick={() =>
                                            toggleExpanded(request.id)
                                        }
                                    >
                                        {expanded
                                            ? "Hide details"
                                            : "View details"}
                                    </button>

                                    {request.status === "Pending" && (
                                        <>
                                            <button
                                                className="return-danger-btn"
                                                disabled={busy}
                                                onClick={() => {
                                                    setReviewingRequest({
                                                        ...request,
                                                        approved: false
                                                    });
                                                    setAdminNote("");
                                                }}
                                            >
                                                Reject
                                            </button>

                                            <button
                                                className="return-primary-btn"
                                                disabled={busy}
                                                onClick={() => {
                                                    setReviewingRequest({
                                                        ...request,
                                                        approved: true
                                                    });
                                                    setAdminNote("");
                                                }}
                                            >
                                                Approve
                                            </button>
                                        </>
                                    )}

                                    {request.status === "Approved" && (
                                        <button
                                            className="return-primary-btn"
                                            disabled={busy}
                                            onClick={() =>
                                                receiveProducts(request)
                                            }
                                        >
                                            {busy
                                                ? "Processing..."
                                                : "Mark as Received"}
                                        </button>
                                    )}

                                    {request.status === "Received" &&
                                        request.refund_status === "Pending" && (
                                            <button
                                                className="return-primary-btn"
                                                disabled={busy}
                                                onClick={() => {
                                                    setRefundingRequest(request);
                                                    setRefundReference("");
                                                }}
                                            >
                                                Process Refund
                                            </button>
                                        )}
                                </div>

                                {/* Expanded details */}
                                {expanded && (
                                    <div className="return-expanded">

                                        <h4>Returned products</h4>

                                        <div className="return-product-list">
                                            {items.map((item) => {
                                                const product = getProduct(item);

                                                return (
                                                    <div
                                                        className="return-admin-product"
                                                        key={item.id}
                                                    >
                                                        <img
                                                            src={
                                                                product?.thumbnail ||
                                                                "https://placehold.co/65"
                                                            }
                                                            alt={
                                                                product?.title ||
                                                                "Product"
                                                            }
                                                        />

                                                        <div className="return-admin-product-info">
                                                            <strong>
                                                                {product?.title ||
                                                                    `Product #${item.product_id}`}
                                                            </strong>

                                                            <span>
                                                                Quantity: {item.quantity}
                                                            </span>

                                                            <span>
                                                                Unit price:{" "}
                                                                {money(item.unit_price)}
                                                            </span>
                                                        </div>

                                                        <strong>
                                                            {money(
                                                                Number(item.quantity) *
                                                                Number(item.unit_price)
                                                            )}
                                                        </strong>
                                                    </div>
                                                );
                                            })}
                                        </div>

                                        <div className="return-details-grid">
                                            <div>
                                                <span>Order total</span>
                                                <strong>
                                                    {money(order?.total_price)}
                                                </strong>
                                            </div>

                                            <div>
                                                <span>Refund amount</span>
                                                <strong>
                                                    {money(request.refund_amount)}
                                                </strong>
                                            </div>

                                            <div>
                                                <span>Refund status</span>
                                                <strong>
                                                    {request.refund_status}
                                                </strong>
                                            </div>

                                            <div>
                                                <span>Refund reference</span>
                                                <strong>
                                                    {request.refund_reference || "Not available"}
                                                </strong>
                                            </div>
                                        </div>

                                        <div className="return-address">
                                            <span>Delivery address</span>
                                            <p>
                                                {order?.address || "Not available"}
                                            </p>
                                        </div>

                                        {request.admin_note && (
                                            <div className="return-admin-note">
                                                <span>Admin note</span>
                                                <p>{request.admin_note}</p>
                                            </div>
                                        )}
                                    </div>
                                )}
                            </div>
                        );
                    })}
                </div>
            )}

            {/* =====================================
                REVIEW MODAL
            ===================================== */}

            {reviewingRequest && (
                <div className="returns-modal-backdrop">
                    <div className="returns-modal">

                        <div className="returns-modal-header">
                            <div>
                                <h2>
                                    {reviewingRequest.approved
                                        ? "Approve return"
                                        : "Reject return"}
                                </h2>

                                <p>
                                    Return #{reviewingRequest.id}
                                </p>
                            </div>

                            <button
                                className="returns-modal-close"
                                onClick={() => setReviewingRequest(null)}
                                disabled={processing !== null}
                            >
                                ×
                            </button>
                        </div>

                        <label className="returns-form-label">
                            Admin note

                            <textarea
                                rows="4"
                                value={adminNote}
                                onChange={(e) =>
                                    setAdminNote(e.target.value)
                                }
                                placeholder="Add a note for this decision..."
                            />
                        </label>

                        <div className="returns-modal-actions">
                            <button
                                className="return-secondary-btn"
                                onClick={() => setReviewingRequest(null)}
                                disabled={processing !== null}
                            >
                                Cancel
                            </button>

                            <button
                                className={
                                    reviewingRequest.approved
                                        ? "return-primary-btn"
                                        : "return-danger-btn"
                                }
                                onClick={() =>
                                    reviewRequest(reviewingRequest.approved)
                                }
                                disabled={processing !== null}
                            >
                                {processing !== null
                                    ? "Processing..."
                                    : reviewingRequest.approved
                                        ? "Confirm Approval"
                                        : "Confirm Rejection"}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* =====================================
                REFUND MODAL
            ===================================== */}

            {refundingRequest && (
                <div className="returns-modal-backdrop">
                    <div className="returns-modal">

                        <div className="returns-modal-header">
                            <div>
                                <h2>Record refund</h2>
                                <p>
                                    Return #{refundingRequest.id}
                                </p>
                            </div>

                            <button
                                className="returns-modal-close"
                                onClick={() => setRefundingRequest(null)}
                                disabled={processing !== null}
                            >
                                ×
                            </button>
                        </div>

                        <div className="refund-amount-box">
                            <span>Refund amount</span>
                            <strong>
                                {money(refundingRequest.refund_amount)}
                            </strong>
                        </div>

                        <label className="returns-form-label">
                            Refund reference (optional)

                            <input
                                value={refundReference}
                                onChange={(e) =>
                                    setRefundReference(e.target.value)
                                }
                                placeholder="Enter payment/refund reference"
                            />
                        </label>

                        <p className="refund-warning">
                            Confirm that the money has actually been refunded
                            before recording completion.
                        </p>

                        <div className="returns-modal-actions">
                            <button
                                className="return-secondary-btn"
                                onClick={() => setRefundingRequest(null)}
                                disabled={processing !== null}
                            >
                                Cancel
                            </button>

                            <button
                                className="return-primary-btn"
                                onClick={completeRefund}
                                disabled={processing !== null}
                            >
                                {processing !== null
                                    ? "Processing..."
                                    : "Confirm Refund"}
                            </button>
                        </div>
                    </div>
                </div>
            )}

        </div>
    );
}
