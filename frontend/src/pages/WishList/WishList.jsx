import { useState } from "react";
import "./WishList.css";

export default function WishList({
    wishList,
    ToggleWishList,
    handleAddToCart,
    handleClearWishlist,
    wishlistLoading,
}) {
    const [clearing, setClearing] = useState(false);

    const clearWishlist = async () => {
        if (wishList.length === 0 || clearing) return;

        const confirmed = window.confirm(
            "Are you sure you want to remove all products from your wishlist?"
        );

        if (!confirmed) return;

        try {
            setClearing(true);
            await handleClearWishlist();
        } catch (error) {
            console.error("Clear wishlist error:", error);
            alert(error.message || "Failed to clear wishlist.");
        } finally {
            setClearing(false);
        }
    };

    if (wishlistLoading) {
        return (
            <div className="empty-wishlist">
                Loading wishlist...
            </div>
        );
    }

    if (wishList.length === 0) {
        return (
            <div className="empty-wishlist">
                ❤️ Your wishlist is empty
            </div>
        );
    }

    return (
        <div className="wishlist">

            <div className="wishlist-header">
                <div>
                    <h1>My Wishlist ❤️</h1>
                    <p>{wishList.length} products saved</p>
                </div>

                <button
                    className="clear-wishlist-btn"
                    onClick={clearWishlist}
                    disabled={clearing}
                >
                    {clearing ? "Clearing..." : "Clear Wishlist"}
                </button>
            </div>

            <div className="wishlist-products">
                {wishList.map((product) => (
                    <div className="wishlist-item" key={product.id}>
                        <img
                            className="product-card-image"
                            src={product.thumbnail}
                            alt={product.title}
                        />

                        <div className="product-content">
                            <h2 className="product-title">
                                {product.title}
                            </h2>
                        </div>

                        <h3>Price: ${product.price}</h3>

                        <button
                            className="add-wishlist-btn"
                            onClick={() => ToggleWishList(product)}
                        >
                            Remove ❤️
                        </button>

                        <button
                            className="add-cart-btn"
                            onClick={() => handleAddToCart(product)}
                        >
                            Add to Cart
                        </button>
                    </div>
                ))}
            </div>
        </div>
    );
}