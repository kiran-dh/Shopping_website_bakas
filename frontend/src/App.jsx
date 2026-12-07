
import "./App.css";

import Header from "./components/Header/Header";
import Home from "./pages/Home/Home";
import SideBar from "./components/SideBar/SideBar";
import ProductDetails from "./pages/ProductDetails/ProductDetails";
import Cart from "./pages/Cart/Cart";
import AboutUs from "./pages/AboutUs/AboutUs";
import Privacy from "./pages/Privacy/Privacy";
import Terms from "./pages/Terms/Terms";
import ContactUs from "./pages/ContactUs/ContactUs";
import WishList from "./pages/WishList/WishList";
import Checkout from "./pages/Checkout/Checkout";
import OrderSuccess from "./pages/OrderSuccess/OrderSuccess";
import AdminDashboard from "./pages/AdminDashboard/AdminDashboard";
import AdminOrders from "./pages/AdminOrders/AdminOrders";
import AdminProducts from "./pages/AdminProducts/AdminProducts";
import AdminInventory from "./pages/AdminInventory/AdminInventory";
import AdminCustomers from "./pages/AdminCustomers/AdminCustomers";
import MyOrders from "./pages/MyOrders/MyOrders";
import AdminAddressRequests from "./pages/AdminAddressRequests/AdminAddressRequests";
import AdminReturns from "./pages/AdminReturns/AdminReturns";

import ProtectedRoute from "./components/ProtectedRoute/ProtectedRoute";
import AdminRoute from "./components/AdminRoute/AdminRoute";
import AdminLayout from "./layouts/AdminLayout";

import { useState, useEffect, useCallback } from "react";
import { Routes, Route } from "react-router-dom";
import { api } from "./api/api";
import { auth } from "./firebase";
import { onAuthStateChanged } from "firebase/auth";

function AdminPlaceholder({ title }) {
    return (
        <div>
            <h2>{title}</h2>
            <p>This section is under development.</p>
        </div>
    );
}

function App() {
    const [searchText, setSearchText] = useState("");

    // =========================
    // CART STATE
    // =========================

    const [cartItems, setCartItems] = useState([]);
    const [cartLoading, setCartLoading] = useState(true);

    const fetchCart = useCallback(async () => {
        if (!auth.currentUser) {
            setCartItems([]);
            setCartLoading(false);
            return;
        }

        try {
            setCartLoading(true);

            const response = await api("/cart");

            const rows = Array.isArray(response)
                ? response
                : response.cart || response.items || response.data || [];

            const normalizedItems = rows.map((row) => {
                const product = Array.isArray(row.products)
                    ? row.products[0]
                    : row.products || {};

                return {
                    ...product,
                    id: row.product_id ?? product.id,
                    cartItemId: row.id,
                    quantity: row.quantity
                };
            });

            setCartItems(normalizedItems);
        } catch (error) {
            console.error("Failed to fetch cart:", error);
        } finally {
            setCartLoading(false);
        }
    }, []);

    const handleAddToCart = async (product) => {
        if (!auth.currentUser) {
            alert("Please login to add products to your cart.");
            return;
        }

        try {
            await api("/cart", {
                method: "POST",
                body: JSON.stringify({
                    product_id: product.id,
                    quantity: 1
                })
            });

            await fetchCart();
        } catch (error) {
            console.error("Failed to add product:", error);
            alert(error.message);
        }
    };

    const increaseQuantity = async (item) => {
        try {
            await api(`/cart/${item.cartItemId}`, {
                method: "PATCH",
                body: JSON.stringify({
                    quantity: item.quantity + 1
                })
            });

            await fetchCart();
        } catch (error) {
            console.error("Failed to update quantity:", error);
            alert(error.message);
        }
    };

    const decreaseQuantity = async (item) => {
        try {
            if (item.quantity <= 1) {
                await api(`/cart/${item.cartItemId}`, {
                    method: "DELETE"
                });
            } else {
                await api(`/cart/${item.cartItemId}`, {
                    method: "PATCH",
                    body: JSON.stringify({
                        quantity: item.quantity - 1
                    })
                });
            }

            await fetchCart();
        } catch (error) {
            console.error("Failed to decrease quantity:", error);
            alert(error.message);
        }
    };

    const clearCart = async () => {
        try {
            await api("/cart", {
                method: "DELETE"
            });

            setCartItems([]);
        } catch (error) {
            console.error("Failed to clear cart:", error);
            alert(error.message);
        }
    };

    // =========================
    // WISHLIST STATE
    // =========================

    const [wishList, setWishList] = useState([]);
    const [wishlistLoading, setWishlistLoading] = useState(true);

    const fetchWishlist = useCallback(async () => {
        if (!auth.currentUser) {
            setWishList([]);
            setWishlistLoading(false);
            return;
        }

        try {
            setWishlistLoading(true);

            const response = await api("/wishlist");

            const rows = Array.isArray(response)
                ? response
                : response.wishlist || response.items || response.data || [];

            const normalizedItems = rows.map((row) => {
                const product = Array.isArray(row.products)
                    ? row.products[0]
                    : row.products || {};

                return {
                    ...product,
                    id: row.product_id ?? product.id,
                    wishlistItemId: row.id
                };
            });

            setWishList(normalizedItems);
        } catch (error) {
            console.error("Failed to fetch wishlist:", error);
        } finally {
            setWishlistLoading(false);
        }
    }, []);

    const addToWishlist = async (product) => {
        if (!auth.currentUser) {
            alert("Please login to add products to your wishlist.");
            return;
        }

        try {
            await api("/wishlist", {
                method: "POST",
                body: JSON.stringify({
                    product_id: product.id
                })
            });

            await fetchWishlist();
        } catch (error) {
            console.error("Failed to add to wishlist:", error);
            alert(error.message);
        }
    };

    const removeFromWishlist = async (productId) => {
        try {
            await api(`/wishlist/${productId}`, {
                method: "DELETE"
            });

            setWishList((prev) =>
                prev.filter((item) => item.id !== productId)
            );
        } catch (error) {
            console.error("Failed to remove from wishlist:", error);
            alert(error.message);
        }
    };

    const ToggleWishList = async (product) => {
        if (!auth.currentUser) {
            alert("Please login to manage your wishlist.");
            return;
        }

        const exists = wishList.some(
            (item) => item.id === product.id
        );

        if (exists) {
            await removeFromWishlist(product.id);
        } else {
            await addToWishlist(product);
        }
    };

    const isInWishlist = (productId) => {
        return wishList.some(
            (item) => item.id === productId
        );
    };

    const handleClearWishlist = async () => {
        await api("/wishlist", {
            method: "DELETE",
        });

        setWishList([]);
    };

    // =========================
    // FIREBASE AUTH LISTENER
    // =========================

    useEffect(() => {
        const unsubscribe = onAuthStateChanged(auth, async (user) => {
            if (user) {
                await Promise.all([
                    fetchCart(),
                    fetchWishlist()
                ]);
            } else {
                setCartItems([]);
                setWishList([]);

                setCartLoading(false);
                setWishlistLoading(false);
            }
        });

        return unsubscribe;
    }, [fetchCart, fetchWishlist]);

    // =========================
    // DARK MODE
    // =========================

    const [darkMode, setDarkMode] = useState(() => {
        try {
            const savedTheme = localStorage.getItem("darkMode");
            return savedTheme ? JSON.parse(savedTheme) : false;
        } catch {
            return false;
        }
    });

    useEffect(() => {
        localStorage.setItem("darkMode", JSON.stringify(darkMode));
    }, [darkMode]);

    const ToggleTheme = () => {
        setDarkMode((prev) => !prev);
    };

    // =========================
    // UI / ROUTES
    // =========================

    return (
        <div className={darkMode ? "dark-theme" : "light-theme"}>

            <Routes>

                {/* =========================
                    ADMIN ROUTES
                ========================= */}

                <Route
                    path="/admin"
                    element={
                        <AdminRoute>
                            <AdminLayout
                                darkMode={darkMode}
                                ToggleTheme={ToggleTheme}
                            />
                        </AdminRoute>
                    }
                >
                    <Route
                        index
                        element={<AdminDashboard />}
                    />

                    <Route
                        path="orders"
                        element={<AdminOrders />}
                    />

                    <Route
                        path="returns"
                        element={<AdminReturns />}
                    />

                    <Route
                        path="address-change-requests"
                        element={<AdminAddressRequests />}
                    />

                    <Route
                        path="products"
                        element={<AdminProducts />}
                    />

                    <Route
                        path="inventory"
                        element={<AdminInventory />}
                    />

                    <Route 
                        path="inventory-history" 
                        element={<AdminInventory />} 
                    />

                    <Route 
                        path="customers" 
                        element={<AdminCustomers />} 
                    />

                </Route>

                {/* =========================
                    CUSTOMER ROUTES
                ========================= */}

                <Route
                    path="/*"
                    element={
                        <div className="app">

                            <SideBar />

                            <div className="main-content">

                                <Header
                                    searchText={searchText}
                                    setSearchText={setSearchText}
                                    cartItems={cartItems}
                                    darkMode={darkMode}
                                    ToggleTheme={ToggleTheme}
                                />

                                <Routes>

                                    <Route
                                        path="/"
                                        element={
                                            <Home
                                                searchText={searchText}
                                                setCartItems={setCartItems}
                                                handleAddToCart={handleAddToCart}
                                                ToggleWishList={ToggleWishList}
                                                wishList={wishList}
                                                isInWishlist={isInWishlist}
                                            />
                                        }
                                    />

                                    <Route
                                        path="/products/:id"
                                        element={
                                            <ProductDetails
                                                handleAddToCart={handleAddToCart}
                                                ToggleWishList={ToggleWishList}
                                                wishList={wishList}
                                                isInWishlist={isInWishlist}
                                            />
                                        }
                                    />

                                    <Route
                                        path="/cart"
                                        element={
                                            <ProtectedRoute>
                                                <Cart
                                                    cartItems={cartItems}
                                                    cartLoading={cartLoading}
                                                    increaseQuantity={increaseQuantity}
                                                    decreaseQuantity={decreaseQuantity}
                                                />
                                            </ProtectedRoute>
                                        }

                                        
                                    />

                                    <Route
                                        path="/aboutUs"
                                        element={<AboutUs />}
                                    />

                                    <Route
                                        path="/Privacy"
                                        element={<Privacy />}
                                    />

                                    <Route
                                        path="/terms"
                                        element={<Terms />}
                                    />

                                    <Route
                                        path="/contactUs"
                                        element={<ContactUs />}
                                    />

                                    <Route
                                        path="/wishList"
                                        element={
                                            <ProtectedRoute>
                                                <WishList
                                                    wishList={wishList}
                                                    ToggleWishList={ToggleWishList}
                                                    handleAddToCart={handleAddToCart}
                                                    handleClearWishlist={handleClearWishlist}
                                                    wishlistLoading={wishlistLoading}
                                                />
                                            </ProtectedRoute>
                                        }
                                    />

                                    <Route
                                        path="/checkout"
                                        element={
                                            <ProtectedRoute>
                                                <Checkout
                                                    cartItems={cartItems}
                                                    setCartItems={setCartItems}
                                                    clearCart={clearCart}
                                                />
                                            </ProtectedRoute>
                                        }
                                    />

                                    <Route
                                        path="/orderSuccess"
                                        element={<OrderSuccess />}
                                    />

                                    <Route
                                        path="/my-orders"
                                        element={
                                            <ProtectedRoute>
                                                <MyOrders />
                                            </ProtectedRoute>
                                        }
                                    />

                                </Routes>
                            </div>
                        </div>
                    }
                />

            </Routes>
        </div>
    );
}

export default App;
