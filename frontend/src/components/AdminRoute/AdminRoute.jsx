
import { Navigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";

export default function AdminRoute({ children }) {
    const { user, role, loading, profile } = useAuth();

    if (loading) {
        return <h2>Loading...</h2>;
    }

    if (!user) {
        return <Navigate to="/" replace />;
    }

    if (!profile) {
        return <h2>Unable to verify your account. Please try again.</h2>;
    }

    if (role !== "admin") {
        return <Navigate to="/" replace />;
    }

    return children;
}
