
import supabase from "../config/supabase.js";

const requireAdmin = async (req, res, next) => {
    try {
        const firebaseUid = req.user.uid;

        const { data: user, error } = await supabase
            .from("users")
            .select("id, role")
            .eq("firebase_uid", firebaseUid)
            .single();

        if (error || !user) {
            return res.status(404).json({                                                                                                                                                                           
                message: "User not found"
            });
        }

        if (user.role !== "admin") {
            return res.status(403).json({
                message: "Admin access required"
            });
        }

        req.databaseUser = user;
        next();
    } catch (error) {
        console.error("Admin authorization error:", error);

        res.status(500).json({
            message: "Authorization failed"
        });
    }
};

export default requireAdmin;
