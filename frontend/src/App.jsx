import { useEffect, useState } from "react";
import api from "./services/api";
import "./App.css";
import socket from "./services/socket";
import OEE from "./pages/OEE";
import {
    ResponsiveContainer,
    PieChart,
    Pie,
    Cell,
    Tooltip,
    Legend,
    BarChart,
    Bar,
    CartesianGrid,
    XAxis,
    YAxis,
} from "recharts";

import Machines from "./pages/Machines";
import Products from "./pages/Products";
import ProductionPlans from "./pages/ProductionPlans";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Quality from "./pages/Quality";
import Downtime from "./pages/Downtime";
import Inventory from "./pages/Inventory";

const ROLE_PAGES = {
    ADMIN: [
        "dashboard", "machines", "products", "production-plans",
        "quality", "downtime", "inventory","oee"
    ],
    MANAGER: [
        "dashboard", "machines", "products", "production-plans",
        "quality", "downtime", "inventory","oee"
    ],
    SUPERVISOR: [
        "dashboard", "machines", "products", "production-plans",
        "quality", "downtime","oee"
    ],
    OPERATOR: [
        "dashboard", "machines", "products", "production-plans",
        "downtime",
    ],
    QUALITY_INSPECTOR: [
        "dashboard", "machines", "products", "production-plans",
        "quality",
    ],
};

const NAV_ITEMS = [
    { id: "dashboard", label: "Dashboard", icon: "📊" },
    { id: "machines", label: "Machines", icon: "⚙️" },
    { id: "products", label: "Products", icon: "📦" },
    { id: "production-plans", label: "Production Plans", icon: "📝" },
    { id: "quality", label: "Quality", icon: "✅" },
    { id: "downtime", label: "Downtime", icon: "⏱️" },
    { id: "inventory", label: "Inventory", icon: "🏷️" },
    { id: "oee", label: "OEE Analytics", icon: "📈" },

];

const CHART_COLORS = ["#16a34a", "#64748b", "#dc2626", "#d97706"];

function App() {
    const [currentPage, setCurrentPage] = useState("dashboard");

    const [machines, setMachines] = useState([]);
    const [products, setProducts] = useState([]);
    const [productionPlans, setProductionPlans] = useState([]);
    const [qualityInspections, setQualityInspections] = useState([]);
    const [downtimeRecords, setDowntimeRecords] = useState([]);
    const [inventoryItems, setInventoryItems] = useState([]);
    const [notifications, setNotifications] = useState([]);
    const [showNotifications, setShowNotifications] = useState(false);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    // ================= LOGIN STATE =================

    const [user, setUser] = useState(() => {
        try {
            const savedUser = localStorage.getItem("user");
            return savedUser ? JSON.parse(savedUser) : null;
        } catch {
            localStorage.removeItem("user");
            localStorage.removeItem("token");
            return null;
        }
    });
    useEffect(() => {
    if (!user) return;

    const handleConnect = () => {
        console.log("Socket connected:", socket.id);
    };

    const handleError = (error) => {
        console.error("Socket connection error:", error.message);
    };

    socket.on("connect", handleConnect);
    socket.on("connect_error", handleError);

    socket.connect();

    return () => {
        socket.off("connect", handleConnect);
        socket.off("connect_error", handleError);
        socket.disconnect();
    };
}, [user]);
    useEffect(() => {
    if (!user) return;

    const handleNotification = (notification) => {
        console.log("New notification received:", notification);

        setNotifications((previous) => [
            { ...notification, read: false },
            ...previous
        ]);
    };

    socket.on("notification", handleNotification);

    return () => {
        socket.off("notification", handleNotification);
    };
}, [user]);
    const [showRegister, setShowRegister] = useState(false);

    const allowedPages = ROLE_PAGES[user?.role] || ["dashboard"];

    // ================= NAVIGATION =================

    const navigateTo = (page) => {
        if (allowedPages.includes(page)) {
            setCurrentPage(page);
        } else {
            setCurrentPage("dashboard");
        }
    };

    // ================= LOGOUT =================

    const handleLogout = () => {
        localStorage.removeItem("token");
        localStorage.removeItem("user");

        setUser(null);
        setCurrentPage("dashboard");
        setShowRegister(false);
        setError("");
        setLoading(false);
    };

    // ================= FETCH DASHBOARD DATA =================

    useEffect(() => {
        if (!user) {
            return;
        }

        let cancelled = false;

        const fetchDashboardData = async () => {
            setLoading(true);
            setError("");

            try {
                const [
                    machineResponse,
                    productResponse,
                    planResponse,
                ] = await Promise.all([
                    api.get("/machines"),
                    api.get("/products"),
                    api.get("/production-plans"),
                ]);

                if (cancelled) return;

                setMachines(
                    Array.isArray(machineResponse.data)
                        ? machineResponse.data
                        : []
                );

                setProducts(
                    Array.isArray(productResponse.data)
                        ? productResponse.data
                        : []
                );

                setProductionPlans(
                    Array.isArray(planResponse.data)
                        ? planResponse.data
                        : []
                );

                // Load additional module data independently.
                const extraResults = await Promise.allSettled([
                    api.get("/quality-inspections"),
                    api.get("/downtime"),
                    api.get("/inventory"),
                ]);

                if (cancelled) return;

                if (extraResults[0].status === "fulfilled") {
                    const data = extraResults[0].value.data;
                    setQualityInspections(
                        Array.isArray(data) ? data : []
                    );
                }

                if (extraResults[1].status === "fulfilled") {
                    const data = extraResults[1].value.data;
                    setDowntimeRecords(
                        Array.isArray(data) ? data : []
                    );
                }

                if (extraResults[2].status === "fulfilled") {
                    const data = extraResults[2].value.data;
                    setInventoryItems(
                        Array.isArray(data) ? data : []
                    );
                }
            } catch (err) {
                if (cancelled) return;

                console.error(
                    "Dashboard API error:",
                    err.response?.status,
                    err.response?.data || err.message
                );

                if (err.response?.status === 401) {
                    setError(
                        "Your session is invalid or expired. Please log in again."
                    );
                } else if (err.response?.status === 403) {
                    setError(
                        "Access forbidden. Check your account permissions."
                    );
                } else {
                    setError(
                        "Unable to load dashboard data. Check the backend connection."
                    );
                }
            } finally {
                if (!cancelled) {
                    setLoading(false);
                }
            }
        };

        fetchDashboardData();

        return () => {
            cancelled = true;
        };
    }, [user]);

    // ================= PRODUCT NAME =================

    const getProductName = (productId) => {
        if (productId && typeof productId === "object") {
            return productId.productName || productId.name || "Unknown product";
        }

        const product = products.find(
            (item) => item._id === productId
        );

        return product ? product.productName : productId || "Unknown product";
    };

    // ================= MACHINE ANALYTICS =================

    const machineStatusCounts = {
        RUNNING: machines.filter(
            (machine) => machine.status === "RUNNING"
        ).length,
        IDLE: machines.filter(
            (machine) => machine.status === "IDLE"
        ).length,
        DOWN: machines.filter(
            (machine) => machine.status === "DOWN"
        ).length,
        MAINTENANCE: machines.filter(
            (machine) => machine.status === "MAINTENANCE"
        ).length,
    };

    const machineChartData = [
        { name: "Running", value: machineStatusCounts.RUNNING },
        { name: "Idle", value: machineStatusCounts.IDLE },
        { name: "Down", value: machineStatusCounts.DOWN },
        { name: "Maintenance", value: machineStatusCounts.MAINTENANCE },
    ];

    // ================= QUALITY ANALYTICS =================

    const qualityTotals = qualityInspections.reduce(
        (totals, inspection) => ({
            inspected:
                totals.inspected +
                Number(inspection.inspectedQuantity || 0),
            passed:
                totals.passed +
                Number(inspection.passedQuantity || 0),
            rejected:
                totals.rejected +
                Number(inspection.rejectedQuantity || 0),
        }),
        { inspected: 0, passed: 0, rejected: 0 }
    );

    const qualityChartData = [
        { name: "Passed", quantity: qualityTotals.passed },
        { name: "Rejected", quantity: qualityTotals.rejected },
    ];

    // ================= PRODUCTION ANALYTICS =================

    const productionStatusCounts = productionPlans.reduce(
        (counts, plan) => {
            const status = String(
                plan.status || "UNKNOWN"
            ).toUpperCase();

            counts[status] = (counts[status] || 0) + 1;
            return counts;
        },
        {}
    );

    const productionChartData = Object.entries(
        productionStatusCounts
    ).map(([status, count]) => ({
        status,
        count,
    }));

    // ================= INVENTORY ANALYTICS =================

    const lowStockItems = inventoryItems.filter(
        (item) =>
            Number(item.quantity || 0) <=
            Number(item.minimumStock || 0)
    );

    // ================= DOWNTIME ANALYTICS =================

    const totalDowntimeMinutes = downtimeRecords.reduce(
        (total, record) =>
            total + Number(record.durationMinutes || 0),
        0
    );

    // ================= LOGIN CHECK =================

    if (!user) {
        if (showRegister) {
            return (
                <Register
                    onRegisterSuccess={() => {
                        setShowRegister(false);
                    }}
                    onBackToLogin={() => {
                        setShowRegister(false);
                    }}
                />
            );
        }

        return (
            <Login
                onLogin={(loggedInUser) => {
                    setUser(loggedInUser);
                    setCurrentPage("dashboard");
                    setError("");
                }}
                onRegister={() => {
                    setShowRegister(true);
                }}
            />
        );
    }

    // ================= LOADING =================

    if (loading) {
        return (
            <div className="loading-screen">
                <h2>
                    Loading Smart Production Monitoring System...
                </h2>
            </div>
        );
    }

    // ================= ERROR =================

    if (error) {
        return (
            <div className="error-screen">
                <h2>{error}</h2>

                <p>
                    Check the browser console and backend connection.
                </p>

                <button onClick={() => window.location.reload()}>
                    Retry
                </button>

                <button onClick={handleLogout}>
                    Logout
                </button>
            </div>
        );
    }

    // ================= MAIN APPLICATION =================

    return (
        <div className="app">
            {/* SIDEBAR */}
            <aside className="sidebar">
                <div className="logo-section">
                    <div className="logo-icon">SP</div>

                    <div>
                        <h2>Smart Production</h2>
                        <span>Monitoring System</span>
                    </div>
                </div>

                <nav>
                    {NAV_ITEMS.filter((item) =>
                        allowedPages.includes(item.id)
                    ).map((item) => (
                        <button
                            key={item.id}
                            className={`nav-item ${
                                currentPage === item.id ? "active" : ""
                            }`}
                            onClick={() => navigateTo(item.id)}
                        >
                            <span>{item.icon}</span>
                            {item.label}
                        </button>
                    ))}
                </nav>

                <div className="sidebar-footer">
                    <div className="sidebar-user">
                        <span>
                            User: {user.name || user.email || user.role || "User"}
                        </span>
                    </div>

                    <button
                        className="logout-button"
                        onClick={handleLogout}
                    >
                        ⇥ Logout
                    </button>
                </div>
            </aside>

            {/* MAIN CONTENT */}
            <main className="main-content">
                <header className="topbar">
    <div>
        <h1>
            {currentPage === "dashboard"
                ? "Production Dashboard"
                : currentPage === "production-plans"
                ? "Production Plans"
                : NAV_ITEMS.find(
                      (item) => item.id === currentPage
                  )?.label || "Dashboard"}
        </h1>

        <p>
            Real-time overview of manufacturing operations
        </p>
    </div>

    <div className="notification-wrapper">
        <button
            className="notification-bell"
            onClick={() => {
                setShowNotifications((previous) => !previous);

                setNotifications((previous) =>
                    previous.map((item) => ({
                        ...item,
                        read: true
                    }))
                );
            }}
            title="Notifications"
        >
            <svg
    xmlns="http://www.w3.org/2000/svg"
    width="21"
    height="21"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    strokeLinecap="round"
    strokeLinejoin="round"
>
    <path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9" />
    <path d="M10 21h4" />
</svg>

            {notifications.filter((item) => !item.read).length > 0 && (
                <span className="notification-count">
                    {notifications.filter((item) => !item.read).length}
                </span>
            )}
        </button>

        {showNotifications && (
            <div className="notification-dropdown">
                <div className="notification-header">
                    <h3>Notifications</h3>
                    <span>{notifications.length} total</span>
                </div>

                {notifications.length === 0 ? (
                    <p className="no-notifications">
                        No notifications yet.
                    </p>
                ) : (
                    notifications.map((item) => (
                        <div
                            className="notification-item"
                            key={item.id}
                        >
                            <strong>{item.title}</strong>
                            <p>{item.message}</p>
                            <small>
                                {new Date(item.createdAt).toLocaleString()}
                            </small>
                        </div>
                    ))
                )}
            </div>
        )}
    </div>
</header>

                {/* PAGE SWITCHING */}
                {currentPage === "machines" ? (
                    <Machines user={user} />
                ) : currentPage === "products" ? (
                    <Products />
                ) : currentPage === "production-plans" ? (
                    <ProductionPlans />
                ) : currentPage === "quality" ? (
                    <Quality />
                ) : currentPage === "downtime" ? (
                    <Downtime />
                ) : currentPage === "inventory" ? (
                    <Inventory />
                ):  currentPage === "oee"  ?(
                    <OEE/>
                ) : currentPage === "dashboard" ? (
                    <>
                        {/* STATISTICS */}
                        <section className="stats-grid">
                            <div className="stat-card">
                                <div className="stat-icon machine-icon">
                                    ⚙
                                </div>
                                <div>
                                    <p>Total Machines</p>
                                    <h2>{machines.length}</h2>
                                </div>
                            </div>

                            <div className="stat-card">
                                <div className="stat-icon product-icon">
                                    ▣
                                </div>
                                <div>
                                    <p>Total Products</p>
                                    <h2>{products.length}</h2>
                                </div>
                            </div>

                            <div className="stat-card">
                                <div className="stat-icon plan-icon">
                                    ▤
                                </div>
                                <div>
                                    <p>Production Plans</p>
                                    <h2>{productionPlans.length}</h2>
                                </div>
                            </div>

                            <div className="stat-card">
                                <div className="stat-icon running-icon">
                                    ●
                                </div>
                                <div>
                                    <p>Running Machines</p>
                                    <h2>{machineStatusCounts.RUNNING}</h2>
                                </div>
                            </div>

                            <div className="stat-card">
                                <div className="stat-icon product-icon">
                                    ✓
                                </div>
                                <div>
                                    <p>Quality Inspections</p>
                                    <h2>{qualityInspections.length}</h2>
                                </div>
                            </div>

                            <div className="stat-card">
                                <div className="stat-icon plan-icon">
                                    ◷
                                </div>
                                <div>
                                    <p>Downtime Incidents</p>
                                    <h2>{downtimeRecords.length}</h2>
                                </div>
                            </div>

                            <div className="stat-card">
                                <div className="stat-icon machine-icon">
                                    ▤
                                </div>
                                <div>
                                    <p>Inventory Materials</p>
                                    <h2>{inventoryItems.length}</h2>
                                </div>
                            </div>
                        </section>

                        {/* OPERATIONS SUMMARY */}
                        <section className="dashboard-section">
                            <div className="section-header">
                                <div>
                                    <h2>Operations Summary</h2>
                                    <p>
                                        Quick overview of stock and downtime
                                    </p>
                                </div>
                            </div>

                            <div className="stats-grid">
                                <div className="stat-card">
                                    <div className="stat-icon product-icon">
                                        ⚠
                                    </div>
                                    <div>
                                        <p>Low-Stock Materials</p>
                                        <h2>{lowStockItems.length}</h2>
                                    </div>
                                </div>

                                <div className="stat-card">
                                    <div className="stat-icon plan-icon">
                                        ◷
                                    </div>
                                    <div>
                                        <p>Total Downtime</p>
                                        <h2>
                                            {totalDowntimeMinutes.toLocaleString()}{" "}
                                            min
                                        </h2>
                                    </div>
                                </div>
                            </div>
                        </section>

                        {/* DASHBOARD ANALYTICS */}
                        <section className="dashboard-section">
                            <div className="section-header">
                                <div>
                                    <h2>Production Analytics</h2>
                                    <p>
                                        Live breakdown of machines, quality,
                                        and production plans
                                    </p>
                                </div>
                            </div>

                            <div
                                style={{
                                    display: "grid",
                                    gridTemplateColumns:
                                        "repeat(auto-fit, minmax(280px, 1fr))",
                                    gap: "20px",
                                }}
                            >
                                {/* MACHINE STATUS CHART */}
                                <div
                                    className="stat-card"
                                    style={{
                                        display: "block",
                                        minWidth: 0,
                                    }}
                                >
                                    <h3>Machine Status</h3>

                                    <ResponsiveContainer
                                        width="100%"
                                        height={280}
                                    >
                                        <PieChart>
                                            <Pie
                                                data={machineChartData}
                                                dataKey="value"
                                                nameKey="name"
                                                cx="50%"
                                                cy="45%"
                                                innerRadius={55}
                                                outerRadius={90}
                                                paddingAngle={3}
                                                label
                                            >
                                                {machineChartData.map(
                                                    (entry, index) => (
                                                        <Cell
                                                            key={entry.name}
                                                            fill={
                                                                CHART_COLORS[
                                                                    index %
                                                                        CHART_COLORS.length
                                                                ]
                                                            }
                                                        />
                                                    )
                                                )}
                                            </Pie>
                                            <Tooltip />
                                            <Legend />
                                        </PieChart>
                                    </ResponsiveContainer>

                                    <p style={{ textAlign: "center" }}>
                                        Total machines:{" "}
                                        <strong>{machines.length}</strong>
                                    </p>
                                </div>

                                {/* QUALITY RESULTS CHART */}
                                <div
                                    className="stat-card"
                                    style={{
                                        display: "block",
                                        minWidth: 0,
                                    }}
                                >
                                    <h3>Quality Inspection Results</h3>

                                    <p
                                        style={{
                                            color: "#64748b",
                                            margin: "12px 0 0",
                                        }}
                                    >
                                        Total inspected:{" "}
                                        <strong>
                                            {qualityTotals.inspected.toLocaleString()}
                                        </strong>
                                    </p>

                                    <ResponsiveContainer
                                        width="100%"
                                        height={245}
                                    >
                                        <BarChart
                                            data={qualityChartData}
                                            margin={{
                                                top: 20,
                                                right: 8,
                                                left: 0,
                                                bottom: 5,
                                            }}
                                        >
                                            <CartesianGrid strokeDasharray="3 3" />
                                            <XAxis dataKey="name" />
                                            <YAxis allowDecimals={false} />
                                            <Tooltip />
                                            <Legend />
                                            <Bar
                                                dataKey="quantity"
                                                name="Quantity"
                                                fill="#2563eb"
                                                radius={[6, 6, 0, 0]}
                                            />
                                        </BarChart>
                                    </ResponsiveContainer>
                                </div>

                                {/* PRODUCTION PLAN STATUS CHART */}
                                <div
                                    className="stat-card"
                                    style={{
                                        display: "block",
                                        minWidth: 0,
                                    }}
                                >
                                    <h3>Production Plan Status</h3>

                                    {productionChartData.length === 0 ? (
                                        <p style={{ color: "#64748b" }}>
                                            No production plans available.
                                        </p>
                                    ) : (
                                        <ResponsiveContainer
                                            width="100%"
                                            height={280}
                                        >
                                            <BarChart
                                                data={productionChartData}
                                                margin={{
                                                    top: 20,
                                                    right: 8,
                                                    left: 0,
                                                    bottom: 5,
                                                }}
                                            >
                                                <CartesianGrid strokeDasharray="3 3" />
                                                <XAxis
                                                    dataKey="status"
                                                    interval={0}
                                                    angle={-15}
                                                    textAnchor="end"
                                                    height={65}
                                                />
                                                <YAxis allowDecimals={false} />
                                                <Tooltip />
                                                <Legend />
                                                <Bar
                                                    dataKey="count"
                                                    name="Production Plans"
                                                    fill="#7c3aed"
                                                    radius={[6, 6, 0, 0]}
                                                />
                                            </BarChart>
                                        </ResponsiveContainer>
                                    )}
                                </div>
                            </div>
                        </section>

                        {/* MACHINE STATUS CARDS */}
                        <section className="dashboard-section">
                            <div className="section-header">
                                <div>
                                    <h2>Machine Status</h2>
                                    <p>
                                        Current status of production machines
                                    </p>
                                </div>

                                <span className="record-count">
                                    {machines.length} Machines
                                </span>
                            </div>

                            <div className="machine-grid">
                                {machines.slice(0, 6).map((machine) => (
                                    <div
                                        className="machine-card"
                                        key={machine._id}
                                    >
                                        <div className="machine-top">
                                            <div className="machine-symbol">
                                                ⚙
                                            </div>

                                            <span
                                                className={`machine-status ${
                                                    machine.status?.toLowerCase() ||
                                                    "unknown"
                                                }`}
                                            >
                                                {machine.status || "UNKNOWN"}
                                            </span>
                                        </div>

                                        <h3>{machine.machineName}</h3>

                                        <p>
                                            Code: {machine.machineCode || "N/A"}
                                        </p>

                                        <p>
                                            Location: {machine.location || "N/A"}
                                        </p>
                                    </div>
                                ))}

                                {machines.length === 0 && (
                                    <p>No machines found.</p>
                                )}
                            </div>
                        </section>

                        {/* PRODUCTION PLANS TABLE */}
                        <section className="dashboard-section">
                            <div className="section-header">
                                <div>
                                    <h2>Production Plans</h2>
                                    <p>
                                        Recently created production plans
                                    </p>
                                </div>

                                <span className="record-count">
                                    {productionPlans.length} Plans
                                </span>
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
                                        {productionPlans.map((plan) => (
                                            <tr key={plan._id}>
                                                <td>
                                                    <strong>
                                                        {getProductName(
                                                            plan.product
                                                        )}
                                                    </strong>
                                                </td>

                                                <td>
                                                    {plan.plannedQuantity ?? "N/A"}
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
                                                        className={`plan-status ${
                                                            plan.status?.toLowerCase() ||
                                                            "unknown"
                                                        }`}
                                                    >
                                                        {plan.status || "UNKNOWN"}
                                                    </span>
                                                </td>
                                            </tr>
                                        ))}

                                        {productionPlans.length === 0 && (
                                            <tr>
                                                <td colSpan="5">
                                                    No production plans found.
                                                </td>
                                            </tr>
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        </section>
                    </>
                ) : (
                    <section className="dashboard-section">
                        <h2>
                            {NAV_ITEMS.find(
                                (item) => item.id === currentPage
                            )?.label || "Dashboard"}
                        </h2>

                        <p>
                            This section is visible to your role, but its
                            data-entry and reporting API has not been
                            implemented yet.
                        </p>
                    </section>
                )}
            </main>
        </div>
    );
}

export default App;