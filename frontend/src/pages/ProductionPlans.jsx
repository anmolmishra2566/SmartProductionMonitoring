import { useEffect, useState } from "react";
import api from "../services/api";

function ProductionPlans() {

    const [plans, setPlans] = useState([]);
    const [products, setProducts] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {

        const fetchData = async () => {

            try {

                const [planResponse, productResponse] =
                    await Promise.all([
                        api.get("/production-plans"),
                        api.get("/products")
                    ]);

                setPlans(planResponse.data);
                setProducts(productResponse.data);

            } catch (error) {

                console.error(error);
                setError("Failed to load production plans");

            } finally {

                setLoading(false);

            }
        };

        fetchData();

    }, []);

    const getProductName = (productId) => {

        const product = products.find(
            (item) => item._id === productId
        );

        return product
            ? product.productName
            : "Unknown Product";
    };

    if (loading) {

        return (
            <div className="page-message">
                Loading production plans...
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
                    <h1>Production Plans</h1>

                    <p>
                        Plan and monitor scheduled production activities
                    </p>
                </div>

                <div className="machine-count">
                    {plans.length} Plans
                </div>

            </div>


            <div className="table-container">

                <table>

                    <thead>

                        <tr>
                            <th>Product</th>
                            <th>Planned Quantity</th>
                            <th>Start Date</th>
                            <th>End Date</th>
                            <th>Status</th>
                        </tr>

                    </thead>


                    <tbody>

                        {plans.map((plan) => (

                            <tr key={plan._id}>

                                <td>
                                    <strong>
                                        {getProductName(plan.product)}
                                    </strong>
                                </td>

                                <td>
                                    {plan.plannedQuantity}
                                </td>

                                <td>
                                    {plan.startDate
                                        ? new Date(
                                              plan.startDate
                                          ).toLocaleDateString()
                                        : "N/A"}
                                </td>

                                <td>
                                    {plan.endDate
                                        ? new Date(
                                              plan.endDate
                                          ).toLocaleDateString()
                                        : "N/A"}
                                </td>

                                <td>

                                    <span
                                        className={`plan-status ${plan.status?.toLowerCase()}`}
                                    >
                                        {plan.status}
                                    </span>

                                </td>

                            </tr>

                        ))}

                    </tbody>

                </table>

            </div>

        </div>
    );
}

export default ProductionPlans;