
import supabase from "../config/supabase.js";

// GET ALL PRODUCTS - Alphabetical order
export const getProducts = async (req, res) => {
    try {
        const { data, error } = await supabase
            .from("products")
            .select("*")
            .order("title", { ascending: true });

        if (error) {
            return res.status(500).json({
                message: error.message
            });
        }

        return res.status(200).json(data);

    } catch (error) {
        return res.status(500).json({
            message: error.message
        });
    }
};


// GET PRODUCT BY ID
export const getProductsById = async (req, res) => {
    try {
        const productId = req.productId;

        const { data, error } = await supabase
            .from("products")
            .select("*")
            .eq("id", productId)
            .maybeSingle();

        if (error) {
            return res.status(500).json({
                message: error.message
            });
        }

        if (!data) {
            return res.status(404).json({
                message: "Product not found"
            });
        }

        return res.status(200).json(data);

    } catch (error) {
        return res.status(500).json({
            message: error.message
        });
    }
};


// CREATE PRODUCT
export const createProducts = async (req, res) => {
    try {
        const {
            title,
            description,
            price,
            category,
            thumbnail,
            images,
            rating,
            stock
        } = req.body;

        if (!title || !price || !category || !description) {
            return res.status(400).json({
                message: "Please fill out the required fields"
            });
        }

        const { data, error } = await supabase
            .from("products")
            .insert([{
                title,
                description,
                price,
                category,
                thumbnail,
                images,
                rating,
                stock
            }])
            .select()
            .single();

        if (error) {
            return res.status(500).json({
                message: error.message
            });
        }

        return res.status(201).json(data);

    } catch (error) {
        return res.status(500).json({
            message: error.message
        });
    }
};


// UPDATE PRODUCT
export const updateProductsById = async (req, res) => {
    try {
        const productId = req.productId;

        const {
            title,
            description,
            price,
            category,
            thumbnail,
            images,
            rating
        } = req.body;

        const { data, error } = await supabase
            .from("products")
            .update({
                title,
                description,
                price,
                category,
                thumbnail,
                images,
                rating
            })
            .eq("id", productId)
            .select()
            .maybeSingle();

        if (error) {
            return res.status(500).json({
                message: error.message
            });
        }

        if (!data) {
            return res.status(404).json({
                message: "Product not found"
            });
        }

        return res.status(200).json(data);

    } catch (error) {
        return res.status(500).json({
            message: error.message
        });
    }
};


// DELETE PRODUCT
export const deleteProductsById = async (req, res) => {
    try {
        const productId = req.productId;

        const { data, error } = await supabase
            .from("products")
            .delete()
            .eq("id", productId)
            .select()
            .maybeSingle();

        if (error) {
            return res.status(500).json({
                message: error.message
            });
        }

        if (!data) {
            return res.status(404).json({
                message: "Product not found"
            });
        }

        return res.status(200).json({
            message: "Product deleted successfully",
            product: data
        });

    } catch (error) {
        return res.status(500).json({
            message: error.message
        });
    }
};
