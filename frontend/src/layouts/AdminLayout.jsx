
import { useCallback, useEffect, useState } from "react";
import {
    NavLink,
    Outlet,
    useNavigate,
    useLocation
} from "react-router-dom";

import { useAuth } from "../context/AuthContext";
import { api } from "../api/api";
import bakasLogo from "../assets/bakas-logo-showcase.png";
import "./AdminLayout.css";

export default function AdminLayout({ darkMode, ToggleTheme }) {
    const { logout, user } = useAuth();
    const navigate = useNavigate();
    const location = useLocation();

    const [pendingAddressRequests, setPendingAddressRequests] = useState(0);
    const [pendingReturnRequests, setPendingReturnRequests] = useState(0);

    const handleLogout = async () => {
        await logout();
        navigate("/");
    };

    // Fetch pending address requests
    const fetchPendingAddressRequests = useCallback(async () => {
        try {
            const response = await api(
                "/admin/address-change-requests?status=Pending&limit=1"
            );

            const count =
                response.pagination?.total ??
                response.requests?.filter(
                    (request) => request.status === "Pending"
                ).length ??
                0;

            setPendingAddressRequests(count);
        } catch (error) {
            console.error(
                "Failed to fetch pending address requests:",
                error
            );
        }
    }, []);

    // Fetch pending return requests
    const fetchPendingReturnRequests = useCallback(async () => {
        try {
            const response = await api(
                "/admin/returns?status=Pending"
            );

            const requests = Array.isArray(response)
                ? response
                : response.requests || [];

            setPendingReturnRequests(
                requests.filter(
                    (request) => request.status === "Pending"
                ).length
            );
        } catch (error) {
            console.error(
                "Failed to fetch pending return requests:",
                error
            );
        }
    }, []);

    // Refresh notification counts when navigating
    useEffect(() => {
        fetchPendingAddressRequests();
        fetchPendingReturnRequests();
    }, [
        fetchPendingAddressRequests,
        fetchPendingReturnRequests,
        location.pathname
    ]);

    const navItems = [
        {
            label: "Dashboard",
            path: "/admin",
            icon: "📊"
        },
        {
            label: "Orders",
            path: "/admin/orders",
            icon: "📦"
        },
        {
            label: "Address Requests",
            path: "/admin/address-change-requests",
            icon: "📍",
            badge: pendingAddressRequests
        },
        {
            label: "Returns",
            path: "/admin/returns",
            icon: "↩️",
            badge: pendingReturnRequests
        },
        {
            label: "Products",
            path: "/admin/products",
            icon: "🛍️"
        },
        {
            label: "Inventory",
            path: "/admin/inventory",
            icon: "📋"
        },
        {
            label: "Inventory History",
            path: "/admin/inventory-history",
            icon: "📈"
        },
        {
            label: "Customers",
            path: "/admin/customers",
            icon: "👥"
        }
    ];

    return (
        <div className="admin-layout">

            <aside className="admin-sidebar">

                <div className="admin-brand">
                    <div
                        className="admin-brand-logo"
                        style={{ backgroundImage: `url(${bakasLogo})` }}
                        aria-label="Bakas"
                    />
                    <span>Store Management</span>
                </div>

                <nav className="admin-nav">
                    {navItems.map((item) => (
                        <NavLink
                            key={item.path}
                            to={item.path}
                            end={item.path === "/admin"}
                            className={({ isActive }) =>
                                `admin-nav-link ${isActive ? "active" : ""}`
                            }
                        >
                            <span>{item.icon}</span>

                            {item.label}

                            {item.badge > 0 && (
                                <span className="admin-nav-count">
                                    {item.badge > 99
                                        ? "99+"
                                        : item.badge}
                                </span>
                            )}
                        </NavLink>
                    ))}
                </nav>

                <button
                    className="admin-logout"
                    onClick={handleLogout}
                >
                    ↪ Logout
                </button>

                <NavLink to="/" className="admin-home-link">
                    Go to home
                </NavLink>

            </aside>

            <main className="admin-main">

                <header className="admin-header">
                    <div>
                        <h3>Store Administration</h3>
                        <p>Manage your store and operations</p>
                    </div>

                    <div className="admin-header-actions">

                        <button
                            className="admin-theme-toggle"
                            onClick={ToggleTheme}
                            aria-label="Toggle light and dark theme"
                            title="Toggle theme"
                        >
                            {darkMode ? "☀️ Light Mode" : "🌙 Dark Mode"}
                        </button>

                        <div className="admin-user">
                            <span>
                                {user?.displayName || user?.email}
                            </span>

                            <div className="admin-avatar">
                                {(user?.displayName || user?.email || "A")
                                    .charAt(0)
                                    .toUpperCase()}
                            </div>
                        </div>

                    </div>
                </header>

                <section className="admin-content">
                    <Outlet />
                </section>

            </main>
        </div>
    );
}
