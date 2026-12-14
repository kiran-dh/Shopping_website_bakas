
import "./SideBar.css";
import { NavLink } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";

export default function Sidebar() {
    const { user, loginWithGoogle, logout } = useAuth();

    return (
        <aside className="sidebar">
            <NavLink to="/" end>Home</NavLink>
            <hr />

            <NavLink to="/cart">Cart</NavLink>
            <hr />

            <NavLink to="/wishList">WishList</NavLink>
            <hr />

            {user && (
                <>
                    <NavLink to="/my-orders">My Orders</NavLink>
                    <hr />
                </>
            )}

            <NavLink to="/aboutUs">About Us</NavLink>
            <hr />

            <NavLink to="/privacy">Privacy Policy</NavLink>
            <hr />

            <NavLink to="/terms">Terms & Conditions</NavLink>
            <hr />

            <NavLink to="/contactUs">Contact Us</NavLink>

            <div className="user-section">
                {user ? (
                    <div>
                        <div className="user-name">
                            👤 {user.displayName}
                        </div>

                        <button
                            className="logout-btn"
                            onClick={logout}
                        >
                            Logout
                        </button>
                    </div>
                ) : (
                    <button
                        className="login-btn"
                        onClick={loginWithGoogle}
                    >
                        Login With Google
                    </button>
                )}
            </div>
        </aside>
    );
}
