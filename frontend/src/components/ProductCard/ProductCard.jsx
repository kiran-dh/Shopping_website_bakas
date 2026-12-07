import "./ProductCard.css";
import { useNavigate } from "react-router-dom";

export default function ProductCard({ product, handleAddToCart, ToggleWishList, wishList }) {
  const navigate = useNavigate();
  const inWishList = wishList.some((item) => item.id === product.id);

  return (
    <article className="productCard">
      <div onClick={() => navigate(`/products/${product.id}`)}>
        <img className="product-card-image" src={product.thumbnail} alt={product.title} />
        <div className="product-content">
          <p className="product-category">{product.category || "Collection"}</p>
          <h2 className="product-title">{product.title}</h2>
        </div>
      </div>
      <div className="product-card-footer">
        <h3>${product.price}</h3>
        <button className={`add-wishlist-btn ${inWishList ? "is-active" : ""}`} onClick={() => ToggleWishList(product)} aria-label={inWishList ? "Remove from wishlist" : "Add to wishlist"}>{inWishList ? "♥" : "♡"}</button>
      </div>
      <button className="add-cart-btn" onClick={() => handleAddToCart(product)} disabled={product.stock === 0}>{product.stock === 0 ? "Out of stock" : "Add to cart"}</button>
    </article>
  );
}
