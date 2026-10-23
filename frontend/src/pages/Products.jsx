import { useEffect, useState } from "react";
import api from "../services/api";

function Products() {
    const [products, setProducts] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        const fetchProducts = async () => {
            try {
                const response = await api.get("/products");
                setProducts(response.data);
            } catch (error) {
                console.error(error);
                setError("Failed to load products");
            } finally {
                setLoading(false);
            }
        };

        fetchProducts();
    }, []);

    if (loading) {
        return (
            <div className="page-message">
                Loading products...
            </div>
        );
    }

    if (error) {
        return (
            <div className="page-message error-message">
                {error}
            </div>
        );
    }

    return (
        <div>
            <div className="page-heading">
                <div>
                    <h1>Products</h1>
                    <p>
                        Manage products manufactured in the production unit
                    </p>
                </div>

                <div className="machine-count">
                    {products.length} Products
                </div>
            </div>

            <div className="machine-page-grid">
                {products.map((product) => (
                    <div
                        className="machine-detail-card"
                        key={product._id}
                    >
                        <div className="machine-detail-top">
                            <div className="large-machine-icon">
                                📦
                            </div>

                            <span className="machine-status running">
                                ACTIVE
                            </span>
                        </div>

                        <h2>
                            {product.productName}
                        </h2>

                        <div className="machine-info">
                            <div>
                                <span>Product Code</span>
                                <strong>
                                    {product.productCode}
                                </strong>
                            </div>

                            <div>
                                <span>Category</span>
                                <strong>
                                    {product.category || "N/A"}
                                </strong>
                            </div>

                            <div>
                                <span>Unit</span>
                                <strong>
                                    {product.unit || "units"}
                                </strong>
                            </div>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
}

export default Products;