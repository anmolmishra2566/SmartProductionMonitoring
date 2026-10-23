
import { useEffect, useMemo, useState } from "react";
import api from "../services/api";

const emptyForm = {
    materialName: "",
    materialCode: "",
    category: "",
    quantity: 0,
    unit: "kg",
    minimumStock: 0,
};

function Inventory() {
    const [items, setItems] = useState([]);
    const [form, setForm] = useState(emptyForm);
    const [editingId, setEditingId] = useState(null);
    const [search, setSearch] = useState("");
    const [stockFilter, setStockFilter] = useState("ALL");
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    const loadInventory = async () => {
        try {
            const response = await api.get("/inventory");
            setItems(Array.isArray(response.data) ? response.data : []);
            setError("");
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to load inventory. Check your backend connection."
            );
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadInventory();
    }, []);

    const lowStock = (item) =>
        Number(item.quantity || 0) <= Number(item.minimumStock || 0);

    const stats = useMemo(() => {
        const low = items.filter(lowStock).length;
        const totalQuantity = items.reduce(
            (sum, item) => sum + Number(item.quantity || 0),
            0
        );

        return {
            totalItems: items.length,
            lowStock: low,
            healthyStock: items.length - low,
            totalQuantity,
        };
    }, [items]);

    const filteredItems = useMemo(() => {
        const term = search.trim().toLowerCase();

        return items.filter((item) => {
            const matchesSearch = [
                item.materialName,
                item.materialCode,
                item.category,
                item.unit,
            ].some((value) => String(value || "").toLowerCase().includes(term));

            const matchesStock =
                stockFilter === "ALL" ||
                (stockFilter === "LOW" && lowStock(item)) ||
                (stockFilter === "HEALTHY" && !lowStock(item));

            return matchesSearch && matchesStock;
        });
    }, [items, search, stockFilter]);

    const handleChange = (event) => {
        const { name, value } = event.target;
        setForm((previous) => ({ ...previous, [name]: value }));
    };

    const resetForm = () => {
        setForm(emptyForm);
        setEditingId(null);
    };

    const handleSubmit = async (event) => {
        event.preventDefault();
        setError("");
        setSuccess("");

        if (!form.materialName.trim()) {
            setError("Please enter a material name.");
            return;
        }

        if (
            form.quantity === "" ||
            form.minimumStock === "" ||
            !Number.isFinite(Number(form.quantity)) ||
            !Number.isFinite(Number(form.minimumStock)) ||
            Number(form.quantity) < 0 ||
            Number(form.minimumStock) < 0
        ) {
            setError("Quantity and minimum stock must be valid non-negative numbers.");
            return;
        }

        const payload = {
            materialName: form.materialName.trim(),
            materialCode: form.materialCode.trim() || undefined,
            category: form.category.trim(),
            quantity: Number(form.quantity),
            unit: form.unit.trim(),
            minimumStock: Number(form.minimumStock),
        };

        try {
            setSaving(true);

            if (editingId) {
                await api.put(`/inventory/${editingId}`, payload);
                setSuccess("Inventory item updated successfully.");
            } else {
                await api.post("/inventory", payload);
                setSuccess("Inventory item added successfully.");
            }

            resetForm();
            await loadInventory();
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to save inventory item."
            );
        } finally {
            setSaving(false);
        }
    };

    const handleEdit = (item) => {
        setEditingId(item._id);
        setForm({
            materialName: item.materialName || "",
            materialCode: item.materialCode || "",
            category: item.category || "",
            quantity: item.quantity ?? 0,
            unit: item.unit || "",
            minimumStock: item.minimumStock ?? 0,
        });

        setError("");
        setSuccess("");
        window.scrollTo({ top: 0, behavior: "smooth" });
    };

    const handleDelete = async (item) => {
        const confirmed = window.confirm(
            `Delete "${item.materialName}" from inventory?`
        );

        if (!confirmed) return;

        setError("");
        setSuccess("");

        try {
            await api.delete(`/inventory/${item._id}`);

            if (editingId === item._id) resetForm();

            setSuccess("Inventory item deleted successfully.");
            await loadInventory();
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to delete inventory item."
            );
        }
    };

    const styles = {
        page: {
            padding: "24px",
            background: "#f4f7fb",
            minHeight: "100vh",
            color: "#172033",
        },
        heading: {
            fontSize: "28px",
            fontWeight: 800,
            margin: "0 0 6px",
        },
        muted: { color: "#64748b", margin: "0 0 22px" },
        grid: {
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))",
            gap: "16px",
            marginBottom: "24px",
        },
        card: {
            background: "#fff",
            padding: "20px",
            borderRadius: "14px",
            border: "1px solid #e3eaf3",
            boxShadow: "0 4px 14px rgba(15, 23, 42, 0.04)",
        },
        section: {
            background: "#fff",
            padding: "22px",
            borderRadius: "14px",
            border: "1px solid #e3eaf3",
            marginBottom: "22px",
            overflow: "hidden",
        },
        label: {
            display: "block",
            fontSize: "13px",
            fontWeight: 650,
            marginBottom: "6px",
            color: "#475569",
        },
        input: {
            width: "100%",
            boxSizing: "border-box",
            padding: "11px 12px",
            borderRadius: "8px",
            border: "1px solid #cbd5e1",
            fontSize: "14px",
            background: "#fff",
        },
        button: {
            padding: "10px 16px",
            border: "none",
            borderRadius: "8px",
            cursor: "pointer",
            fontWeight: 700,
            fontSize: "13px",
        },
        primary: { background: "#1d4ed8", color: "#fff" },
        secondary: {
            background: "#e8eef7",
            color: "#334155",
        },
        tableWrap: { overflowX: "auto", width: "100%" },
        table: {
            width: "100%",
            borderCollapse: "collapse",
            fontSize: "13px",
            minWidth: "800px",
        },
        th: {
            textAlign: "left",
            padding: "13px 12px",
            background: "#f8fafc",
            color: "#64748b",
            borderBottom: "1px solid #e2e8f0",
            whiteSpace: "nowrap",
        },
        td: {
            padding: "14px 12px",
            borderBottom: "1px solid #edf1f6",
            verticalAlign: "middle",
        },
    };

    const field = (name, label, options = {}) => (
        <div key={name}>
            <label style={styles.label} htmlFor={`inventory-${name}`}>
                {label}
            </label>

            {options.choices ? (
                <select
                    id={`inventory-${name}`}
                    name={name}
                    value={form[name]}
                    onChange={handleChange}
                    style={styles.input}
                >
                    {options.choices.map((choice) => (
                        <option key={choice} value={choice}>
                            {choice || "Select category"}
                        </option>
                    ))}
                </select>
            ) : (
                <input
                    id={`inventory-${name}`}
                    name={name}
                    type={options.type || "text"}
                    min={options.type === "number" ? "0" : undefined}
                    step={options.type === "number" ? "any" : undefined}
                    required={options.required}
                    value={form[name]}
                    onChange={handleChange}
                    placeholder={options.placeholder || ""}
                    style={styles.input}
                />
            )}
        </div>
    );

    return (
        <div style={styles.page}>
            <h1 style={styles.heading}>Inventory Management</h1>
            <p style={styles.muted}>
                Track raw materials, monitor stock levels, and identify materials
                that need replenishment.
            </p>

            {error && (
                <div role="alert" style={{
                    padding: "12px 15px",
                    marginBottom: "16px",
                    borderRadius: "9px",
                    background: "#fee2e2",
                    color: "#991b1b",
                }}>
                    {error}
                </div>
            )}

            {success && (
                <div role="status" style={{
                    padding: "12px 15px",
                    marginBottom: "16px",
                    borderRadius: "9px",
                    background: "#dcfce7",
                    color: "#166534",
                }}>
                    {success}
                </div>
            )}

            <div style={styles.grid}>
                {[
                    {
                        title: "Total Materials",
                        value: stats.totalItems,
                        note: "Distinct inventory records",
                        color: "#1d4ed8",
                    },
                    {
                        title: "Low Stock",
                        value: stats.lowStock,
                        note: "At or below minimum level",
                        color: "#dc2626",
                    },
                    {
                        title: "Healthy Stock",
                        value: stats.healthyStock,
                        note: "Above minimum level",
                        color: "#15803d",
                    },
                    {
                        title: "Total Quantity",
                        value: stats.totalQuantity.toLocaleString(),
                        note: "Sum of recorded quantities",
                        color: "#7c3aed",
                    },
                ].map((stat) => (
                    <div key={stat.title} style={styles.card}>
                        <div style={{
                            fontSize: "13px",
                            color: "#64748b",
                            fontWeight: 650,
                        }}>
                            {stat.title}
                        </div>
                        <div style={{
                            fontSize: "30px",
                            fontWeight: 800,
                            margin: "10px 0 5px",
                            color: stat.color,
                        }}>
                            {stat.value}
                        </div>
                        <div style={{ fontSize: "12px", color: "#94a3b8" }}>
                            {stat.note}
                        </div>
                    </div>
                ))}
            </div>

            <section style={styles.section}>
                <h2 style={{ margin: "0 0 6px", fontSize: "20px" }}>
                    {editingId ? "Edit Material" : "Add New Material"}
                </h2>
                <p style={{ ...styles.muted, fontSize: "13px", marginBottom: "20px" }}>
                    Enter the material details and stock thresholds.
                </p>

                <form onSubmit={handleSubmit}>
                    <div style={{
                        display: "grid",
                        gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
                        gap: "16px",
                    }}>
                        {field("materialName", "Material Name *", {
                            required: true,
                            placeholder: "e.g. Wheat Flour",
                        })}
                        {field("materialCode", "Material Code", {
                            placeholder: "e.g. RM-001",
                        })}
                        {field("category", "Category", {
                            choices: ["", "Raw Material", "Packaging", "Ingredient", "Spare Part", "Other"],
                        })}
                        {field("quantity", "Current Quantity *", { type: "number", required: true })}
                        {field("unit", "Unit of Measurement", {
                            choices: ["kg", "g", "litre", "ml", "pieces", "packets", "boxes", "tonnes", "other"],
                        })}
                        {field("minimumStock", "Minimum Stock Level *", { type: "number", required: true })}
                    </div>

                    <div style={{
                        display: "flex",
                        flexWrap: "wrap",
                        gap: "10px",
                        marginTop: "20px",
                    }}>
                        <button
                            type="submit"
                            disabled={saving}
                            style={{
                                ...styles.button,
                                ...styles.primary,
                                opacity: saving ? 0.7 : 1,
                            }}
                        >
                            {saving
                                ? "Saving..."
                                : editingId
                                    ? "Update Material"
                                    : "Add Material"}
                        </button>

                        {editingId && (
                            <button
                                type="button"
                                onClick={resetForm}
                                style={{ ...styles.button, ...styles.secondary }}
                            >
                                Cancel Edit
                            </button>
                        )}
                    </div>
                </form>
            </section>

            <section style={styles.section}>
                <div style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    flexWrap: "wrap",
                    gap: "12px",
                    marginBottom: "18px",
                }}>
                    <div>
                        <h2 style={{ margin: "0 0 5px", fontSize: "20px" }}>
                            Inventory Records
                        </h2>
                        <p style={{ margin: 0, color: "#64748b", fontSize: "13px" }}>
                            {filteredItems.length} of {items.length} materials
                        </p>
                    </div>

                    <button
                        onClick={loadInventory}
                        type="button"
                        style={{ ...styles.button, ...styles.secondary }}
                    >
                        Refresh
                    </button>
                </div>

                <div style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
                    gap: "12px",
                    marginBottom: "18px",
                }}>
                    <input
                        value={search}
                        onChange={(event) => setSearch(event.target.value)}
                        placeholder="Search name, code, category..."
                        aria-label="Search inventory"
                        style={styles.input}
                    />

                    <select
                        value={stockFilter}
                        onChange={(event) => setStockFilter(event.target.value)}
                        aria-label="Filter by stock level"
                        style={styles.input}
                    >
                        <option value="ALL">All Stock Levels</option>
                        <option value="LOW">Low Stock Only</option>
                        <option value="HEALTHY">Healthy Stock Only</option>
                    </select>
                </div>

                {loading ? (
                    <p style={{ color: "#64748b" }}>Loading inventory...</p>
                ) : filteredItems.length === 0 ? (
                    <div style={{
                        padding: "35px 15px",
                        textAlign: "center",
                        color: "#64748b",
                        background: "#f8fafc",
                        borderRadius: "10px",
                    }}>
                        <div style={{ fontSize: "28px", marginBottom: "8px" }}>📦</div>
                        <strong>No inventory records found</strong>
                        <p style={{ fontSize: "13px" }}>
                            Add a material above or adjust your search/filter.
                        </p>
                    </div>
                ) : (
                    <div style={styles.tableWrap}>
                        <table style={styles.table}>
                            <thead>
                                <tr>
                                    {[
                                        "Material",
                                        "Code",
                                        "Category",
                                        "Quantity",
                                        "Minimum Stock",
                                        "Stock Status",
                                        "Actions",
                                    ].map((heading) => (
                                        <th key={heading} style={styles.th}>{heading}</th>
                                    ))}
                                </tr>
                            </thead>

                            <tbody>
                                {filteredItems.map((item) => {
                                    const isLow = lowStock(item);

                                    return (
                                        <tr key={item._id}>
                                            <td style={styles.td}>
                                                <strong>{item.materialName}</strong>
                                                <div style={{
                                                    fontSize: "12px",
                                                    color: "#94a3b8",
                                                    marginTop: "4px",
                                                }}>
                                                    Unit: {item.unit || "Not specified"}
                                                </div>
                                            </td>

                                            <td style={styles.td}>{item.materialCode || "—"}</td>
                                            <td style={styles.td}>{item.category || "—"}</td>
                                            <td style={styles.td}>
                                                <strong>{Number(item.quantity || 0).toLocaleString()}</strong>{" "}
                                                {item.unit || ""}
                                            </td>
                                            <td style={styles.td}>
                                                {Number(item.minimumStock || 0).toLocaleString()}{" "}
                                                {item.unit || ""}
                                            </td>
                                            <td style={styles.td}>
                                                <span style={{
                                                    display: "inline-block",
                                                    padding: "5px 9px",
                                                    borderRadius: "20px",
                                                    fontSize: "11px",
                                                    fontWeight: 800,
                                                    whiteSpace: "nowrap",
                                                    background: isLow ? "#fee2e2" : "#dcfce7",
                                                    color: isLow ? "#b91c1c" : "#166534",
                                                }}>
                                                    {isLow ? "LOW STOCK" : "IN STOCK"}
                                                </span>
                                            </td>
                                            <td style={styles.td}>
                                                <div style={{
                                                    display: "flex",
                                                    gap: "7px",
                                                }}>
                                                    <button
                                                        type="button"
                                                        onClick={() => handleEdit(item)}
                                                        style={{
                                                            ...styles.button,
                                                            background: "#dbeafe",
                                                            color: "#1d4ed8",
                                                            padding: "7px 10px",
                                                        }}
                                                    >
                                                        Edit
                                                    </button>

                                                    <button
                                                        type="button"
                                                        onClick={() => handleDelete(item)}
                                                        style={{
                                                            ...styles.button,
                                                            background: "#fee2e2",
                                                            color: "#b91c1c",
                                                            padding: "7px 10px",
                                                        }}
                                                    >
                                                        Delete
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                )}
            </section>
        </div>
    );
}

export default Inventory;
