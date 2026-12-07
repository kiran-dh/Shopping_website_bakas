import "./Header.css";
import { Link } from "react-router-dom";
import bakasLogoLight from "../../assets/bakas-logo-light.png";
import bakasLogoDark from "../../assets/bakas-logo-dark.png";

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
        <img className="store-logo-light" src={bakasLogoLight} alt="Bakas" />
        <img className="store-logo-dark" src={bakasLogoDark} alt="Bakas" />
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
