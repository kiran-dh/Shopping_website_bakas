
import { useCallback, useEffect, useMemo, useState } from "react";
import { api } from "../../api/api";
import "./AdminAddressRequests.css";

const FILTERS = ["All", "Pending", "Approved", "Rejected"];

export default function AdminAddressRequests() {
    const [requests, setRequests] = useState([]);
    const [filter, setFilter] = useState("Pending");
    const [search, setSearch] = useState("");
    const [loading, setLoading] = useState(true);
    const [actionId, setActionId] = useState(null);
    const [error, setError] = useState("");
    const [selectedRequest, setSelectedRequest] = useState(null);
    const [adminNote, setAdminNote] = useState("");

    const fetchRequests = useCallback(async () => {
        try {
            setLoading(true);
            setError("");

            const response = await api(
                "/admin/address-change-requests?limit=100"
            );

            setRequests(
                Array.isArray(response)
                    ? response
                    : response.requests || response.data || []
            );
        } catch (err) {
            console.error("Failed to fetch address requests:", err);
            setError(err.message || "Failed to load address change requests.");
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchRequests();
    }, [fetchRequests]);

    const filteredRequests = useMemo(() => {
        const query = search.trim().toLowerCase();

        return requests.filter((request) => {
            const statusMatches =
                filter === "All" || request.status === filter;

            const order = Array.isArray(request.orders)
                ? request.orders[0]
                : request.orders;

            const searchMatches = !query || [
                request.id,
                request.order_id,
                request.new_address,
                request.old_address,
                request.customer_note,
                order?.customer_name,
                order?.email
            ].some((value) =>
                String(value || "").toLowerCase().includes(query)
            );

            return statusMatches && searchMatches;
        });
    }, [requests, filter, search]);

    const counts = useMemo(() => ({
        Pending: requests.filter((r) => r.status === "Pending").length,
        Approved: requests.filter((r) => r.status === "Approved").length,
        Rejected: requests.filter((r) => r.status === "Rejected").length
    }), [requests]);

    const openReview = (request, approved) => {
        setSelectedRequest({
            ...request,
            approved
        });
        setAdminNote("");
    };

    const submitReview = async () => {
        if (!selectedRequest) return;

        const { id, approved } = selectedRequest;

        try {
            setActionId(id);
            setError("");

            await api(`/admin/address-change-requests/${id}`, {
                method: "PATCH",
                body: JSON.stringify({
                    approved,
                    admin_note: adminNote.trim()
                })
            });

            setSelectedRequest(null);
            setAdminNote("");

            await fetchRequests();
        } catch (err) {
            console.error("Address request review failed:", err);
            setError(err.message || "Failed to review request.");
        } finally {
            setActionId(null);
        }
    };

    const formatDate = (date) => {
        if (!date) return "—";

        return new Date(date).toLocaleString(undefined, {
            dateStyle: "medium",
            timeStyle: "short"
        });
    };

    if (loading) {
        return (
            <div className="admin-address-requests">
                <div className="aar-loading">
                    Loading address change requests...
                </div>
            </div>
        );
    }

    return (
        <div className="admin-address-requests">
            <div className="aar-header">
                <div>
                    <h1>Address Change Requests</h1>
                    <p>
                        Review customer requests to update delivery addresses.
                    </p>
                </div>

                <button
                    className="aar-refresh-btn"
                    onClick={fetchRequests}
                    disabled={loading}
                >
                    ↻ Refresh
                </button>
            </div>

            {error && (
                <div className="aar-error">
                    {error}
                </div>
            )}

            <div className="aar-stats">
                <div className="aar-stat-card">
                    <span>Pending requests</span>
                    <strong>{counts.Pending}</strong>
                </div>

                <div className="aar-stat-card">
                    <span>Approved</span>
                    <strong>{counts.Approved}</strong>
                </div>

                <div className="aar-stat-card">
                    <span>Rejected</span>
                    <strong>{counts.Rejected}</strong>
                </div>
            </div>

            <div className="aar-content">
                <div className="aar-toolbar">
                    <div className="aar-filters">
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

                    <input
                        type="search"
                        placeholder="Search customer, order or address..."
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                    />
                </div>

                <div className="aar-results-info">
                    {filteredRequests.length} request(s) found
                </div>

                <div className="aar-request-list">
                    {filteredRequests.length === 0 ? (
                        <div className="aar-empty">
                            <div>📍</div>
                            <h3>No requests found</h3>
                            <p>
                                There are no address change requests matching
                                your filters.
                            </p>
                        </div>
                    ) : (
                        filteredRequests.map((request) => {
                            const order = Array.isArray(request.orders)
                                ? request.orders[0]
                                : request.orders;

                            const isPending = request.status === "Pending";

                            return (
                                <div className="aar-request-card" key={request.id}>
                                    <div className="aar-card-header">
                                        <div>
                                            <span className="aar-request-id">
                                                REQUEST #{request.id}
                                            </span>
                                            <h3>
                                                Order #{request.order_id}
                                            </h3>
                                            <span className="aar-date">
                                                Submitted {formatDate(request.created_at)}
                                            </span>
                                        </div>

                                        <span
                                            className={`aar-status aar-status-${request.status?.toLowerCase()}`}
                                        >
                                            {request.status}
                                        </span>
                                    </div>

                                    <div className="aar-customer">
                                        <div className="aar-avatar">
                                            {(order?.customer_name || "C")
                                                .charAt(0)
                                                .toUpperCase()}
                                        </div>

                                        <div>
                                            <strong>
                                                {order?.customer_name || "Customer"}
                                            </strong>
                                            <span>{order?.email || "—"}</span>
                                            <span>{order?.phone || "—"}</span>
                                        </div>

                                        <div className="aar-order-meta">
                                            <span>Order status</span>
                                            <strong>{order?.status || "—"}</strong>
                                            <span>
                                                Total: ${Number(order?.total_price || 0).toFixed(2)}
                                            </span>
                                        </div>
                                    </div>

                                    <div className="aar-address-comparison">
                                        <div className="aar-address-box">
                                            <span>Current address</span>
                                            <p>{request.old_address}</p>
                                        </div>

                                        <div className="aar-address-arrow">
                                            →
                                        </div>

                                        <div className="aar-address-box aar-new-address">
                                            <span>Requested address</span>
                                            <p>{request.new_address}</p>
                                        </div>
                                    </div>

                                    {request.customer_note && (
                                        <div className="aar-note">
                                            <strong>Customer's reason</strong>
                                            <p>{request.customer_note}</p>
                                        </div>
                                    )}

                                    {request.admin_note && (
                                        <div className="aar-admin-note">
                                            <strong>Admin note</strong>
                                            <p>{request.admin_note}</p>
                                        </div>
                                    )}

                                    {!isPending && (
                                        <div className="aar-review-meta">
                                            Reviewed {formatDate(request.reviewed_at)}
                                        </div>
                                    )}

                                    {isPending && (
                                        <div className="aar-actions">
                                            <button
                                                className="aar-reject-btn"
                                                onClick={() => openReview(request, false)}
                                                disabled={actionId === request.id}
                                            >
                                                Reject request
                                            </button>

                                            <button
                                                className="aar-approve-btn"
                                                onClick={() => openReview(request, true)}
                                                disabled={actionId === request.id}
                                            >
                                                Approve address change
                                            </button>
                                        </div>
                                    )}
                                </div>
                            );
                        })
                    )}
                </div>
            </div>

            {selectedRequest && (
                <div className="aar-modal-backdrop">
                    <div className="aar-modal">
                        <div className="aar-modal-header">
                            <div>
                                <h2>
                                    {selectedRequest.approved
                                        ? "Approve address change?"
                                        : "Reject address change?"}
                                </h2>
                                <p>
                                    Order #{selectedRequest.order_id}
                                </p>
                            </div>

                            <button
                                className="aar-close-btn"
                                onClick={() => setSelectedRequest(null)}
                                disabled={actionId !== null}
                            >
                                ×
                            </button>
                        </div>

                        <div className="aar-confirm-address">
                            <div>
                                <span>Current address</span>
                                <p>{selectedRequest.old_address}</p>
                            </div>

                            <div>
                                <span>Requested address</span>
                                <p>{selectedRequest.new_address}</p>
                            </div>
                        </div>

                        <label className="aar-admin-note-field">
                            Admin note (optional)
                            <textarea
                                rows="3"
                                value={adminNote}
                                onChange={(e) => setAdminNote(e.target.value)}
                                placeholder="Add a note for the customer..."
                            />
                        </label>

                        <p className="aar-confirm-warning">
                            {selectedRequest.approved
                                ? "Approving this request will immediately update the order's delivery address."
                                : "Rejecting this request will keep the current delivery address unchanged."}
                        </p>

                        <div className="aar-modal-actions">
                            <button
                                className="aar-cancel-btn"
                                onClick={() => setSelectedRequest(null)}
                                disabled={actionId !== null}
                            >
                                Go back
                            </button>

                            <button
                                className={
                                    selectedRequest.approved
                                        ? "aar-approve-btn"
                                        : "aar-reject-btn"
                                }
                                onClick={submitReview}
                                disabled={actionId !== null}
                            >
                                {actionId !== null
                                    ? "Processing..."
                                    : selectedRequest.approved
                                        ? "Confirm approval"
                                        : "Confirm rejection"}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
