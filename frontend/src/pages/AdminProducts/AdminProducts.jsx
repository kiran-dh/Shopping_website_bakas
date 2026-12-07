
import { useCallback, useEffect, useMemo, useState } from "react";
import { api } from "../../api/api";
import "./AdminProducts.css";

const EMPTY_FORM = {
    title: "",
    description: "",
    price: "",
    category: "",
    thumbnail: "",
    images: "",
    rating: "0"
};

export default function AdminProducts() {
    const [products, setProducts] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [search, setSearch] = useState("");
    const [categoryFilter, setCategoryFilter] = useState("");
    const [page, setPage] = useState(1);

    const [modalOpen, setModalOpen] = useState(false);
    const [editingProduct, setEditingProduct] = useState(null);
    const [form, setForm] = useState(EMPTY_FORM);
    const [saving, setSaving] = useState(false);

    const pageSize = 10;

    const fetchProducts = useCallback(async () => {
        try {
            setLoading(true);
            setError("");

            const response = await api("/products");
            setProducts(Array.isArray(response) ? response : []);
        } catch (err) {
            console.error("Fetch products error:", err);
            setError(err.message || "Failed to load products.");
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchProducts();
    }, [fetchProducts]);

    const categories = useMemo(
        () => [...new Set(products.map(p => p.category).filter(Boolean))].sort(),
        [products]
    );

    const filteredProducts = useMemo(() => {
        return products.filter(product => {
            const matchesSearch =
                product.title?.toLowerCase().includes(search.toLowerCase());

            const matchesCategory =
                !categoryFilter || product.category === categoryFilter;

            return matchesSearch && matchesCategory;
        });
    }, [products, search, categoryFilter]);

    const totalPages = Math.max(1, Math.ceil(filteredProducts.length / pageSize));

    const paginatedProducts = filteredProducts.slice(
        (page - 1) * pageSize,
        page * pageSize
    );

    useEffect(() => {
        setPage(1);
    }, [search, categoryFilter]);

    const formatCurrency = (amount) =>
        new Intl.NumberFormat("en-US", {
            style: "currency",
            currency: "USD",
            maximumFractionDigits: 2
        }).format(Number(amount || 0));

    const openAddModal = () => {
        setEditingProduct(null);
        setForm(EMPTY_FORM);
        setModalOpen(true);
    };

    const openEditModal = (product) => {
        setEditingProduct(product);

        setForm({
            title: product.title || "",
            description: product.description || "",
            price: String(product.price ?? ""),
            category: product.category || "",
            thumbnail: product.thumbnail || "",
            images: Array.isArray(product.images)
                ? product.images.join("\n")
                : "",
            rating: String(product.rating ?? 0)
        });

        setModalOpen(true);
    };

    const closeModal = () => {
        if (saving) return;

        setModalOpen(false);
        setEditingProduct(null);
        setForm(EMPTY_FORM);
    };

    const handleChange = (event) => {
        const { name, value } = event.target;

        setForm(prev => ({
            ...prev,
            [name]: value
        }));
    };

    const handleSubmit = async (event) => {
        event.preventDefault();

        if (!form.title.trim() || !form.description.trim() ||
            !form.category.trim() || Number(form.price) <= 0) {
            alert("Please enter valid product details.");
            return;
        }

        const payload = {
            title: form.title.trim(),
            description: form.description.trim(),
            price: Number(form.price),
            category: form.category.trim(),
            thumbnail: form.thumbnail.trim(),
            images: form.images
                .split("\n")
                .map(image => image.trim())
                .filter(Boolean),
            rating: Number(form.rating) || 0
        };

        try {
            setSaving(true);

            if (editingProduct) {
                await api(`/products/${editingProduct.id}`, {
                    method: "PATCH",
                    body: JSON.stringify(payload)
                });
            } else {
                await api("/products", {
                    method: "POST",
                    body: JSON.stringify({
                        ...payload,
                        stock: 0
                    })
                });
            }

            closeModal();
            await fetchProducts();
        } catch (err) {
            console.error("Save product error:", err);
            alert(err.message || "Failed to save product.");
        } finally {
            setSaving(false);
        }
    };

    const handleDelete = async (product) => {
        const confirmed = window.confirm(
            `Delete "${product.title}"? This action cannot be undone.`
        );

        if (!confirmed) return;

        try {
            await api(`/products/${product.id}`, {
                method: "DELETE"
            });

            await fetchProducts();
        } catch (err) {
            console.error("Delete product error:", err);
            alert(err.message || "Failed to delete product.");
        }
    };

    return (
        <div className="admin-products">

            <div className="admin-products-heading">
                <div>
                    <h1>Products</h1>
                    <p>Manage your store products.</p>
                </div>

                <button
                    className="add-product-button"
                    onClick={openAddModal}
                >
                    + Add Product
                </button>
            </div>

            {/* FILTERS */}
            <div className="products-toolbar">
                <input
                    type="text"
                    placeholder="Search products..."
                    value={search}
                    onChange={e => setSearch(e.target.value)}
                />

                <select
                    value={categoryFilter}
                    onChange={e => setCategoryFilter(e.target.value)}
                >
                    <option value="">All Categories</option>
                    {categories.map(category => (
                        <option key={category} value={category}>
                            {category}
                        </option>
                    ))}
                </select>
            </div>

            {/* PRODUCT TABLE */}
            <div className="products-table-container">
                {loading ? (
                    <div className="products-message">Loading products...</div>
                ) : error ? (
                    <div className="products-error">
                        {error}
                        <button onClick={fetchProducts}>Retry</button>
                    </div>
                ) : paginatedProducts.length === 0 ? (
                    <div className="products-message">No products found.</div>
                ) : (
                    <div className="products-table-scroll">
                        <table className="admin-products-table">
                            <thead>
                                <tr>
                                    <th>Product</th>
                                    <th>Category</th>
                                    <th>Price</th>
                                    <th>Rating</th>
                                    <th>Stock</th>
                                    <th>Actions</th>
                                </tr>
                            </thead>

                            <tbody>
                                {paginatedProducts.map(product => (
                                    <tr key={product.id}>
                                        <td>
                                            <div className="admin-product-info">
                                                <img
                                                    src={product.thumbnail || "https://placehold.co/60"}
                                                    alt={product.title}
                                                />
                                                <div>
                                                    <strong>{product.title}</strong>
                                                    <span>#{product.id}</span>
                                                </div>
                                            </div>
                                        </td>

                                        <td>{product.category}</td>
                                        <td>{formatCurrency(product.price)}</td>
                                        <td>⭐ {Number(product.rating || 0).toFixed(1)}</td>

                                        <td>
                                            <span className={
                                                Number(product.stock) === 0
                                                    ? "stock-out"
                                                    : Number(product.stock) <= Number(product.low_stock_threshold ?? 5)
                                                        ? "stock-low"
                                                        : "stock-available"
                                            }>
                                                {product.stock ?? 0}
                                            </span>
                                        </td>

                                        <td>
                                            <div className="product-actions">
                                                <button
                                                    className="edit-product-button"
                                                    onClick={() => openEditModal(product)}
                                                >
                                                    Edit
                                                </button>

                                                <button
                                                    className="delete-product-button"
                                                    onClick={() => handleDelete(product)}
                                                >
                                                    Delete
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

            {/* PAGINATION */}
            {!loading && filteredProducts.length > 0 && (
                <div className="products-pagination">
                    <span>
                        {filteredProducts.length} products · Page {page} of {totalPages}
                    </span>

                    <div>
                        <button
                            disabled={page <= 1}
                            onClick={() => setPage(prev => prev - 1)}
                        >
                            Previous
                        </button>

                        <button
                            disabled={page >= totalPages}
                            onClick={() => setPage(prev => prev + 1)}
                        >
                            Next
                        </button>
                    </div>
                </div>
            )}

            {/* ADD / EDIT MODAL */}
            {modalOpen && (
                <div className="product-modal-overlay" onClick={closeModal}>
                    <form
                        className="product-modal"
                        onSubmit={handleSubmit}
                        onClick={e => e.stopPropagation()}
                    >
                        <div className="product-modal-header">
                            <h2>
                                {editingProduct ? "Edit Product" : "Add Product"}
                            </h2>

                            <button
                                type="button"
                                onClick={closeModal}
                                disabled={saving}
                            >
                                ×
                            </button>
                        </div>

                        <label>Product Name *</label>
                        <input
                            name="title"
                            value={form.title}
                            onChange={handleChange}
                            required
                        />

                        <label>Description *</label>
                        <textarea
                            name="description"
                            value={form.description}
                            onChange={handleChange}
                            required
                            rows={3}
                        />

                        <div className="product-form-row">
                            <div>
                                <label>Price *</label>
                                <input
                                    name="price"
                                    type="number"
                                    min="0.01"
                                    step="0.01"
                                    value={form.price}
                                    onChange={handleChange}
                                    required
                                />
                            </div>

                            <div>
                                <label>Category *</label>
                                <input
                                    name="category"
                                    value={form.category}
                                    onChange={handleChange}
                                    required
                                />
                            </div>
                        </div>

                        <label>Thumbnail URL</label>
                        <input
                            name="thumbnail"
                            type="url"
                            value={form.thumbnail}
                            onChange={handleChange}
                        />

                        <label>Additional Image URLs (one per line)</label>
                        <textarea
                            name="images"
                            value={form.images}
                            onChange={handleChange}
                            rows={3}
                        />

                        <label>Rating</label>
                        <input
                            name="rating"
                            type="number"
                            min="0"
                            max="5"
                            step="0.1"
                            value={form.rating}
                            onChange={handleChange}
                        />

                        {editingProduct && (
                            <p className="product-stock-note">
                                Stock is managed separately through Inventory.
                            </p>
                        )}

                        <div className="product-modal-actions">
                            <button
                                type="button"
                                className="product-modal-cancel"
                                onClick={closeModal}
                                disabled={saving}
                            >
                                Cancel
                            </button>

                            <button
                                type="submit"
                                className="product-modal-save"
                                disabled={saving}
                            >
                                {saving ? "Saving..." : editingProduct ? "Save Changes" : "Create Product"}
                            </button>
                        </div>
                    </form>
                </div>
            )}

        </div>
    );
}
