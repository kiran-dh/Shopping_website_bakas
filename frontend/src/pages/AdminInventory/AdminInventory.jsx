import { useCallback, useEffect, useMemo, useState } from "react";
import { useLocation } from "react-router-dom";
import { api } from "../../api/api";
import "./AdminInventory.css";

export default function AdminInventory() {
    const location = useLocation();
    const isHistoryPage = location.pathname.endsWith("/inventory-history");

    const [inventory, setInventory] = useState([]);
    const [transactions, setTransactions] = useState([]);

    const [loading, setLoading] = useState(true);
    const [transactionsLoading, setTransactionsLoading] = useState(false);
    const [error, setError] = useState("");
    const [transactionError, setTransactionError] = useState("");

    const [search, setSearch] = useState("");
    const [statusFilter, setStatusFilter] = useState("ALL");

    const [transactionSearch, setTransactionSearch] = useState("");
    const [transactionTypeFilter, setTransactionTypeFilter] = useState("ALL");
    const [transactionPage, setTransactionPage] = useState(1);

    const transactionPageSize = 10;

    const [modalOpen, setModalOpen] = useState(false);
    const [selectedProduct, setSelectedProduct] = useState(null);
    const [transactionType, setTransactionType] = useState("RESTOCK");
    const [quantity, setQuantity] = useState("");
    const [reason, setReason] = useState("");
    const [saving, setSaving] = useState(false);

    const fetchInventory = useCallback(async () => {
        try {
            setLoading(true);
            setError("");

            const response = await api("/inventory");
            setInventory(Array.isArray(response) ? response : []);
        } catch (err) {
            console.error("Fetch inventory error:", err);
            setError(err.message || "Failed to load inventory.");
        } finally {
            setLoading(false);
        }
    }, []);

    const fetchTransactions = useCallback(async () => {
        try {
            setTransactionsLoading(true);
            setTransactionError("");

            const response = await api("/inventory/transactions");
            setTransactions(Array.isArray(response) ? response : []);
        } catch (err) {
            console.error("Fetch transactions error:", err);
            setTransactionError(
                err.message || "Failed to load transaction history."
            );
        } finally {
            setTransactionsLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchInventory();
        fetchTransactions();
    }, [fetchInventory, fetchTransactions]);

    // INVENTORY FILTERING

    const filteredInventory = useMemo(() => {
        return inventory.filter((product) => {
            const matchesSearch = product.title
                ?.toLowerCase()
                .includes(search.toLowerCase());

            const matchesStatus =
                statusFilter === "ALL" ||
                product.stock_status === statusFilter;

            return matchesSearch && matchesStatus;
        });
    }, [inventory, search, statusFilter]);

    const stockSummary = useMemo(() => ({
        total: inventory.length,
        inStock: inventory.filter(
            (p) => p.stock_status === "IN_STOCK"
        ).length,
        lowStock: inventory.filter(
            (p) => p.stock_status === "LOW_STOCK"
        ).length,
        outOfStock: inventory.filter(
            (p) => p.stock_status === "OUT_OF_STOCK"
        ).length,
    }), [inventory]);

    // TRANSACTION FILTERING

    const filteredTransactions = useMemo(() => {
        const searchValue = transactionSearch.toLowerCase().trim();

        return transactions.filter((transaction) => {
            const product = Array.isArray(transaction.products)
                ? transaction.products[0]
                : transaction.products || {};

            const matchesType =
                transactionTypeFilter === "ALL" ||
                transaction.transaction_type === transactionTypeFilter;

            const searchableText = [
                product.title,
                transaction.product_id,
                transaction.transaction_type,
                transaction.reason,
            ]
                .filter(Boolean)
                .join(" ")
                .toLowerCase();

            return matchesType && searchableText.includes(searchValue);
        });
    }, [transactions, transactionSearch, transactionTypeFilter]);

    const transactionTotalPages = Math.ceil(
        filteredTransactions.length / transactionPageSize
    );

    const paginatedTransactions = filteredTransactions.slice(
        (transactionPage - 1) * transactionPageSize,
        transactionPage * transactionPageSize
    );

    // HELPERS

    const formatDate = (date) => {
        if (!date) return "—";

        return new Date(date).toLocaleString("en-IN", {
            day: "numeric",
            month: "short",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit",
        });
    };

    const getStatusLabel = (status) => {
        switch (status) {
            case "IN_STOCK":
                return "In Stock";
            case "LOW_STOCK":
                return "Low Stock";
            case "OUT_OF_STOCK":
                return "Out of Stock";
            default:
                return status;
        }
    };

    // STOCK ADJUSTMENT

    const openAdjustmentModal = (product, type) => {
        setSelectedProduct(product);
        setTransactionType(type);
        setQuantity("");
        setReason("");
        setModalOpen(true);
    };

    const closeModal = () => {
        if (saving) return;

        setModalOpen(false);
        setSelectedProduct(null);
    };

    const handleAdjustment = async (event) => {
        event.preventDefault();

        const parsedQuantity = Number(quantity);

        if (!Number.isSafeInteger(parsedQuantity) || parsedQuantity === 0) {
            alert("Enter a non-zero whole number.");
            return;
        }

        if (transactionType === "RESTOCK" && parsedQuantity <= 0) {
            alert("Restock quantity must be positive.");
            return;
        }

        if (!reason.trim()) {
            alert("Please provide a reason for this stock change.");
            return;
        }

        try {
            setSaving(true);

            await api(`/inventory/${selectedProduct.id}/adjust`, {
                method: "POST",
                body: JSON.stringify({
                    quantity_change: parsedQuantity,
                    transaction_type: transactionType,
                    reason: reason.trim(),
                }),
            });

            setModalOpen(false);
            setSelectedProduct(null);

            await Promise.all([
                fetchInventory(),
                fetchTransactions(),
            ]);
        } catch (err) {
            console.error("Inventory adjustment error:", err);
            alert(err.message || "Failed to update inventory.");
        } finally {
            setSaving(false);
        }
    };

    return (
        <div className="admin-inventory">

            {/* HEADER */}

            <div className="inventory-heading">
                <div>
                    <h1>
                        {isHistoryPage ? "Inventory History" : "Inventory"}
                    </h1>

                    <p>
                        {isHistoryPage
                            ? "Track all stock movements."
                            : "Monitor and manage product stock levels."}
                    </p>
                </div>

                <button
                    className="inventory-refresh-button"
                    onClick={() => {
                        if (isHistoryPage) {
                            fetchTransactions();
                        } else {
                            fetchInventory();
                        }
                    }}
                >
                    ↻ Refresh
                </button>
            </div>

            {/* INVENTORY PAGE */}

            {!isHistoryPage && (
                <>
                    <div className="inventory-summary-grid">
                        <div className="inventory-summary-card">
                            <span>Total Products</span>
                            <h2>{stockSummary.total}</h2>
                        </div>

                        <div className="inventory-summary-card">
                            <span>In Stock</span>
                            <h2 className="inventory-green">
                                {stockSummary.inStock}
                            </h2>
                        </div>

                        <div className="inventory-summary-card">
                            <span>Low Stock</span>
                            <h2 className="inventory-orange">
                                {stockSummary.lowStock}
                            </h2>
                        </div>

                        <div className="inventory-summary-card">
                            <span>Out of Stock</span>
                            <h2 className="inventory-red">
                                {stockSummary.outOfStock}
                            </h2>
                        </div>
                    </div>

                    <div className="inventory-toolbar">
                        <input
                            type="text"
                            placeholder="Search products..."
                            value={search}
                            onChange={(event) => setSearch(event.target.value)}
                        />

                        <select
                            value={statusFilter}
                            onChange={(event) =>
                                setStatusFilter(event.target.value)
                            }
                        >
                            <option value="ALL">All Stock Statuses</option>
                            <option value="IN_STOCK">In Stock</option>
                            <option value="LOW_STOCK">Low Stock</option>
                            <option value="OUT_OF_STOCK">Out of Stock</option>
                        </select>
                    </div>

                    <div className="inventory-table-container">
                        {loading ? (
                            <div className="inventory-message">
                                Loading inventory...
                            </div>
                        ) : error ? (
                            <div className="inventory-error">
                                {error}
                                <button onClick={fetchInventory}>
                                    Retry
                                </button>
                            </div>
                        ) : filteredInventory.length === 0 ? (
                            <div className="inventory-message">
                                No products found.
                            </div>
                        ) : (
                            <div className="inventory-table-scroll">
                                <table className="inventory-table">
                                    <thead>
                                        <tr>
                                            <th>Product</th>
                                            <th>Current Stock</th>
                                            <th>Low Stock Threshold</th>
                                            <th>Status</th>
                                            <th>Last Updated</th>
                                            <th>Actions</th>
                                        </tr>
                                    </thead>

                                    <tbody>
                                        {filteredInventory.map((product) => (
                                            <tr key={product.id}>
                                                <td>
                                                    <div className="inventory-product">
                                                        <img
                                                            src={
                                                                product.thumbnail ||
                                                                "https://placehold.co/50"
                                                            }
                                                            alt={product.title}
                                                        />

                                                        <div>
                                                            <strong>
                                                                {product.title}
                                                            </strong>
                                                            <span>
                                                                #{product.id}
                                                            </span>
                                                        </div>
                                                    </div>
                                                </td>

                                                <td>
                                                    <strong>{product.stock}</strong>
                                                </td>

                                                <td>
                                                    {product.low_stock_threshold}
                                                </td>

                                                <td>
                                                    <span
                                                        className={`inventory-status ${product.stock_status.toLowerCase()}`}
                                                    >
                                                        {getStatusLabel(
                                                            product.stock_status
                                                        )}
                                                    </span>
                                                </td>

                                                <td>
                                                    {formatDate(product.updated_at)}
                                                </td>

                                                <td>
                                                    <div className="inventory-actions">
                                                        <button
                                                            className="inventory-restock-button"
                                                            onClick={() =>
                                                                openAdjustmentModal(
                                                                    product,
                                                                    "RESTOCK"
                                                                )
                                                            }
                                                        >
                                                            Restock
                                                        </button>

                                                        <button
                                                            className="inventory-adjust-button"
                                                            onClick={() =>
                                                                openAdjustmentModal(
                                                                    product,
                                                                    "ADJUSTMENT"
                                                                )
                                                            }
                                                        >
                                                            Adjust
                                                        </button>
                                                    </div>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </div>
                </>
            )}

            {/* INVENTORY HISTORY PAGE */}

            {isHistoryPage && (
                <>
                    <div className="inventory-history-summary">
                        <div>
                            <span>Total Transactions</span>
                            <h2>{transactions.length}</h2>
                        </div>

                        <div>
                            <span>Filtered Results</span>
                            <h2>{filteredTransactions.length}</h2>
                        </div>
                    </div>

                    <div className="inventory-history-toolbar">
                        <input
                            type="text"
                            placeholder="Search product, transaction or reason..."
                            value={transactionSearch}
                            onChange={(event) => {
                                setTransactionSearch(event.target.value);
                                setTransactionPage(1);
                            }}
                        />

                        <select
                            value={transactionTypeFilter}
                            onChange={(event) => {
                                setTransactionTypeFilter(event.target.value);
                                setTransactionPage(1);
                            }}
                        >
                            <option value="ALL">All Transactions</option>
                            <option value="RESTOCK">Restock</option>
                            <option value="ADJUSTMENT">Adjustment</option>
                            <option value="SALE">Sale</option>
                            <option value="RETURN">Return</option>
                            <option value="CANCELLATION">Cancellation</option>
                            <option value="INITIAL">Initial Stock</option>
                        </select>
                    </div>

                    <div className="inventory-table-container">
                        {transactionsLoading ? (
                            <div className="inventory-message">
                                Loading transaction history...
                            </div>
                        ) : transactionError ? (
                            <div className="inventory-error">
                                {transactionError}
                                <button onClick={fetchTransactions}>
                                    Retry
                                </button>
                            </div>
                        ) : paginatedTransactions.length === 0 ? (
                            <div className="inventory-message">
                                No transactions match your filters.
                            </div>
                        ) : (
                            <div className="inventory-table-scroll">
                                <table className="inventory-table inventory-history-table">
                                    <thead>
                                        <tr>
                                            <th>Date &amp; Time</th>
                                            <th>Product</th>
                                            <th>Transaction</th>
                                            <th>Quantity Change</th>
                                            <th>Previous Stock</th>
                                            <th>New Stock</th>
                                            <th>Reason</th>
                                        </tr>
                                    </thead>

                                    <tbody>
                                        {paginatedTransactions.map((transaction) => {
                                            const product = Array.isArray(
                                                transaction.products
                                            )
                                                ? transaction.products[0]
                                                : transaction.products || {};

                                            const type =
                                                transaction.transaction_type?.toLowerCase();

                                            return (
                                                <tr key={transaction.id}>
                                                    <td>
                                                        {formatDate(
                                                            transaction.created_at
                                                        )}
                                                    </td>

                                                    <td>
                                                        <div className="inventory-product">
                                                            {product.thumbnail && (
                                                                <img
                                                                    src={product.thumbnail}
                                                                    alt={
                                                                        product.title ||
                                                                        "Product"
                                                                    }
                                                                />
                                                            )}

                                                            <div>
                                                                <strong>
                                                                    {product.title ||
                                                                        `Product #${transaction.product_id}`}
                                                                </strong>
                                                                <span>
                                                                    #{transaction.product_id}
                                                                </span>
                                                            </div>
                                                        </div>
                                                    </td>

                                                    <td>
                                                        <span
                                                            className={`transaction-type ${type}`}
                                                        >
                                                            {transaction.transaction_type}
                                                        </span>
                                                    </td>

                                                    <td
                                                        className={
                                                            Number(
                                                                transaction.quantity_change
                                                            ) > 0
                                                                ? "quantity-positive"
                                                                : "quantity-negative"
                                                        }
                                                    >
                                                        {Number(
                                                            transaction.quantity_change
                                                        ) > 0
                                                            ? "+"
                                                            : ""}
                                                        {transaction.quantity_change}
                                                    </td>

                                                    <td>
                                                        {transaction.previous_quantity ?? "—"}
                                                    </td>

                                                    <td>
                                                        {transaction.new_quantity ?? "—"}
                                                    </td>

                                                    <td className="inventory-reason">
                                                        {transaction.reason || "—"}
                                                    </td>
                                                </tr>
                                            );
                                        })}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </div>

                    {!transactionsLoading &&
                        !transactionError &&
                        filteredTransactions.length > 0 && (
                            <div className="inventory-history-pagination">
                                <span>
                                    Showing{" "}
                                    {(transactionPage - 1) *
                                        transactionPageSize +
                                        1}
                                    {"–"}
                                    {Math.min(
                                        transactionPage * transactionPageSize,
                                        filteredTransactions.length
                                    )}
                                    {" of "}
                                    {filteredTransactions.length} transactions
                                </span>

                                <div>
                                    <button
                                        disabled={transactionPage === 1}
                                        onClick={() =>
                                            setTransactionPage(
                                                (page) => page - 1
                                            )
                                        }
                                    >
                                        Previous
                                    </button>

                                    <span>
                                        {transactionPage} / {transactionTotalPages}
                                    </span>

                                    <button
                                        disabled={
                                            transactionPage >=
                                            transactionTotalPages
                                        }
                                        onClick={() =>
                                            setTransactionPage(
                                                (page) => page + 1
                                            )
                                        }
                                    >
                                        Next
                                    </button>
                                </div>
                            </div>
                        )}
                </>
            )}

            {/* STOCK ADJUSTMENT MODAL */}

            {modalOpen && selectedProduct && (
                <div
                    className="inventory-modal-overlay"
                    onClick={closeModal}
                >
                    <form
                        className="inventory-modal"
                        onSubmit={handleAdjustment}
                        onClick={(event) => event.stopPropagation()}
                    >
                        <div className="inventory-modal-header">
                            <div>
                                <h2>
                                    {transactionType === "RESTOCK"
                                        ? "Restock Product"
                                        : "Adjust Stock"}
                                </h2>
                                <p>{selectedProduct.title}</p>
                            </div>

                            <button
                                type="button"
                                onClick={closeModal}
                                disabled={saving}
                            >
                                ×
                            </button>
                        </div>

                        <div className="inventory-current-stock">
                            Current stock:{" "}
                            <strong>{selectedProduct.stock}</strong>
                        </div>

                        {transactionType === "RESTOCK" ? (
                            <>
                                <label>Quantity to add</label>
                                <input
                                    type="number"
                                    min="1"
                                    step="1"
                                    value={quantity}
                                    onChange={(event) =>
                                        setQuantity(event.target.value)
                                    }
                                    required
                                />
                            </>
                        ) : (
                            <>
                                <label>Quantity change</label>
                                <input
                                    type="number"
                                    step="1"
                                    value={quantity}
                                    onChange={(event) =>
                                        setQuantity(event.target.value)
                                    }
                                    placeholder="Example: 5 or -3"
                                    required
                                />

                                <p className="inventory-input-hint">
                                    Positive values increase stock. Negative
                                    values decrease stock.
                                </p>
                            </>
                        )}

                        <label>Reason</label>
                        <textarea
                            value={reason}
                            onChange={(event) =>
                                setReason(event.target.value)
                            }
                            placeholder="Enter reason for this stock change..."
                            rows={3}
                            required
                        />

                        <div className="inventory-modal-actions">
                            <button
                                type="button"
                                className="inventory-modal-cancel"
                                onClick={closeModal}
                                disabled={saving}
                            >
                                Cancel
                            </button>

                            <button
                                type="submit"
                                className="inventory-modal-save"
                                disabled={saving}
                            >
                                {saving ? "Saving..." : "Confirm"}
                            </button>
                        </div>
                    </form>
                </div>
            )}
        </div>
    );
}