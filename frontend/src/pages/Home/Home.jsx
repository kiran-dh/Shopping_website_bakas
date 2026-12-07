
import "./Home.css";
import ProductCard from "../../components/ProductCard/ProductCard";
import { useEffect, useState } from "react";
import { api } from "../../api/api.js";

function Home({
    searchText,
    setCartItems,
    handleAddToCart,
    ToggleWishList,
    wishList
}) {
    const [products, setProducts] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [selectedCategory, setSelectedCategory] = useState("All");
    const [sortOption, setSortOption] = useState("default");
    const [rating, setRating] = useState("all");

    const categories = [
        "All",
        ...new Set(products.map(product => product.category))
    ];

    // Filter products
    const filteredList = products.filter((product) => {
        const matchSearch = product.title
            .toLowerCase()
            .includes(searchText.toLowerCase());

        const matchCategory =
            selectedCategory === "All" ||
            product.category === selectedCategory;

        const matchRating =
            rating === "all" ||
            (rating === "4star" && product.rating >= 4) ||
            (rating === "3star" && product.rating >= 3) ||
            (rating === "2star" && product.rating >= 2);

        return matchCategory && matchSearch && matchRating;
    });

    // Sort products
    const sortedList = [...filteredList];

    if (sortOption === "default") {
        sortedList.sort((a, b) =>
            a.title.localeCompare(b.title)
        );
    }

    if (sortOption === "lowToHigh") {
        sortedList.sort((a, b) => a.price - b.price);
    }

    if (sortOption === "highToLow") {
        sortedList.sort((a, b) => b.price - a.price);
    }

    if (sortOption === "rating") {
        sortedList.sort((a, b) => b.rating - a.rating);
    }

    // Fetch products
    useEffect(() => {
        const fetchProducts = async () => {
            try {
                const data = await api("/products");
                setProducts(data);
            } catch (error) {
                console.error("Error fetching products:", error);
            } finally {
                setIsLoading(false);
            }
        };

        fetchProducts();
    }, []);

    if (isLoading) {
        return <div className="catalog-state">Loading the collection…</div>;
    }

    if (sortedList.length === 0) {
        return <div className="catalog-state">No products match these filters.</div>;
    }

    return (
        <div className="home">
            <div className="catalog-intro">
                <div>
                    <p className="eyebrow">Thoughtfully selected</p>
                    <h1>Everyday, elevated.</h1>
                    <p>Discover products chosen for the details that make a difference.</p>
                </div>
                <span className="product-count">{sortedList.length} products</span>
            </div>
            <div className="filters">
                <select
                    value={selectedCategory}
                    onChange={(e) => setSelectedCategory(e.target.value)}
                >
                    {categories.map((category) => (
                        <option key={category} value={category}>
                            {category}
                        </option>
                    ))}
                </select>

                <select
                    value={sortOption}
                    onChange={(e) => setSortOption(e.target.value)}
                >
                    <option value="default">Alphabetical (A-Z)</option>
                    <option value="lowToHigh">Price Low → High</option>
                    <option value="highToLow">Price High → Low</option>
                    <option value="rating">Highest Rated</option>
                </select>

                <select
                    value={rating}
                    onChange={(e) => setRating(e.target.value)}
                >
                    <option value="all">All Rating</option>
                    <option value="4star">4★ & Above</option>
                    <option value="3star">3★ & Above</option>
                    <option value="2star">2★ & Above</option>
                </select>
            </div>

            <div className="products-container">
                {sortedList.map((product) => (
                    <ProductCard
                        key={product.id}
                        product={product}
                        setCartItems={setCartItems}
                        handleAddToCart={handleAddToCart}
                        ToggleWishList={ToggleWishList}
                        wishList={wishList}
                    />
                ))}
            </div>
        </div>
    );
}

export default Home;
