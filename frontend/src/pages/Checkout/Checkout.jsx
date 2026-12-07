
import { useState } from "react";
import "./Checkout.css";
import { useNavigate } from "react-router-dom";
import { api } from "../../api/api";

export default function Checkout({ cartItems, setCartItems }) {
    const navigate = useNavigate();

    const [name, setName] = useState("");
    const [email, setEmail] = useState("");
    const [phone, setPhone] = useState("");
    const [address, setAddress] = useState("");
    const [loading, setLoading] = useState(false);

    const subtotal = cartItems.reduce(
        (sum, item) => sum + item.price * item.quantity,
        0
    );

    const tax = subtotal * 0.05;
    const shipping = 10;
    const total = subtotal + tax + shipping;

    const handlePlaceOrder = async () => {
        if (!name.trim() || !email.trim() || !phone.trim() || !address.trim()) {
            alert("Please fill all fields");
            return;
        }

        if (cartItems.length === 0) {
            alert("Your cart is empty");
            return;
        }

        try {
            setLoading(true);

            // Create order in backend
            const orderResponse = await api("/orders", {
                method: "POST",
                body: JSON.stringify({
                    customer_name: name.trim(),
                    email: email.trim(),
                    phone: phone.trim(),
                    address: address.trim(),
                    items: cartItems.map((item) => ({
                        product_id: item.id,
                        quantity: item.quantity
                    }))
                })
            });

            console.log("Order created:", orderResponse.order);

            // Order is successfully created. Now clear backend cart.
            try {
                await api("/cart", {
                    method: "DELETE"
                });

                setCartItems([]);
            } catch (cartError) {
                console.error("Order created, but cart clearing failed:", cartError);
                alert("Your order was placed, but we couldn't clear your cart. Please refresh it.");
            }

            navigate("/orderSuccess", {
                state: {
                    order: orderResponse.order
                }
            });

        } catch (error) {
            console.error("Order creation failed:", error);
            alert(error.message || "Failed to place order. Please try again.");
        } finally {
            setLoading(false);
        }
    };

    if (cartItems.length === 0) {
        return (
            <div className="checkout-container">
                <h2>Your cart is empty</h2>
            </div>
        );
    }

    return (
        <div className="checkout-container">
            <h1>Order Summary</h1>

            {cartItems.map((item) => (
                <div
                    key={item.cartItemId || item.id}
                    className="checkout-item"
                >
                    <div>
                        <h3>{item.title}</h3>
                        <p>
                            ${item.price} × {item.quantity}
                        </p>
                    </div>

                    <div>
                        ${(item.price * item.quantity).toFixed(2)}
                    </div>
                </div>
            ))}

            <div className="checkout-summary">
                <div>
                    <span>Subtotal:</span>
                    <span>${subtotal.toFixed(2)}</span>
                </div>

                <div>
                    <span>Tax (5%):</span>
                    <span>${tax.toFixed(2)}</span>
                </div>

                <div>
                    <span>Shipping:</span>
                    <span>${shipping.toFixed(2)}</span>
                </div>

                <hr />

                <div className="checkout-total">
                    <span>Total:</span>
                    <span>${total.toFixed(2)}</span>
                </div>
            </div>

            <div className="customer-info">
                <h2>Customer Information</h2>

                <input
                    type="text"
                    placeholder="Full Name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                />

                <input
                    type="email"
                    placeholder="Email Address"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                />

                <input
                    type="tel"
                    placeholder="Phone Number"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                />

                <textarea
                    placeholder="Delivery Address"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    rows="4"
                />
            </div>

            <button
                className="place-order-btn"
                onClick={handlePlaceOrder}
                disabled={loading}
            >
                {loading ? "Placing Order..." : "Place Order"}
            </button>
        </div>
    );
}
