import "./Header.css";
import { Link } from "react-router-dom";
import bakasLogo from "../../assets/bakas-logo-showcase.png";

function Header({
  searchText,
  setSearchText,
  cartItems,
  darkMode,
  ToggleTheme
}) {
  const cartCount = cartItems.reduce(
    (sum, item) => sum + item.quantity,
    0
  );

  return (
    <header className="header">
      <Link to="/" className="store-logo" aria-label="Bakas home">
        <span
          className="store-logo-art"
          style={{ backgroundImage: `url(${bakasLogo})` }}
        />
      </Link>

      <div className="search-container">
        <input
          className="SearchBar"
          type="text"
          value={searchText}
          placeholder="🔍 Search products..."
          onChange={(e) =>
            setSearchText(e.target.value)
          }
        />
      </div>

      <div className="header-actions">
        <Link className="cart-badge" to="/cart">
          🛒 {cartCount}
        </Link>

        <button
          className="theme-btn"
          onClick={ToggleTheme}
        >
          {darkMode
            ? "☀️ Light"
            : "🌙 Dark"}
        </button>
      </div>
    </header>
  );
}

export default Header;
