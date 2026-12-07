import express from "express"
import productRoutes from "./routes/productRoutes.js";
import dotenv from "dotenv"
import cors from "cors"
import orderRoutes from "./routes/orderRoutes.js"
import userRoutes from "./routes/userRoutes.js"
import cartRoutes from "./routes/cartRoutes.js";
import wishlistRoutes from "./routes/wishlistRoutes.js";
import inventoryRoutes from "./routes/inventoryRoutes.js";
import adminRoutes from "./routes/adminRoutes.js";
import returnRoutes from "./routes/returnRoutes.js"


dotenv.config();

const Port=process.env.Port

const app = express();

app.use(
    cors({
        origin:"http://localhost:5173",
    })
);

app.use(express.json());

app.use("/api/wishlist", wishlistRoutes);

app.use("/api/inventory", inventoryRoutes);

app.use("/api/users",userRoutes)

app.use("/api/products",productRoutes)

app.use("/api/orders",orderRoutes)

app.use("/api/cart",cartRoutes)

app.use("/api/admin", adminRoutes);

app.use("/api/returns", returnRoutes);

app.listen(Port,()=>{
    console.log(`Server is running in port ${Port}`)
})
