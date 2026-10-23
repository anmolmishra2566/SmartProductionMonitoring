
import { useCallback, useEffect, useState } from "react";
import api from "../services/api";

function getBatchLabel(batch) {
    if (!batch) return "Unknown batch";

    const id = batch.batchNumber || batch._id;
    const product = batch.product;

    const productName =
        typeof product === "object" && product !== null
            ? product.productName || product.name || ""
            : "";

    return `${id}${productName ? ` — ${productName}` : ""}`;
}

function Quality() {
    const [inspections, setInspections] = useState([]);
    const [batches, setBatches] = useState([]);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");
    const [message, setMessage] = useState("");
    const [editingId, setEditingId] = useState(null);

    const [form, setForm] = useState({
        batch: "",
        inspectedQuantity: "",
        passedQuantity: "",
        rejectedQuantity: "",
        remarks: "",
    });

    const user = (() => {
        try {
            return JSON.parse(localStorage.getItem("user") || "null");
        } catch {
            return null;
        }
    })();

    const canDelete = user?.role === "ADMIN";

    const loadData = useCallback(async () => {
        try {
            const [inspectionResponse, batchResponse] = await Promise.all([
                api.get("/quality-inspections"),
                api.get("/quality-inspections/batches"),
            ]);

            setInspections(
                Array.isArray(inspectionResponse.data)
                    ? inspectionResponse.data
                    : inspectionResponse.data.inspections || []
            );

            setBatches(
                Array.isArray(batchResponse.data)
                    ? batchResponse.data
                    : batchResponse.data.batches || []
            );
            setError("");
        } catch (err) {
            console.error("Quality inspection loading error:", err);
            setError(
                err.response?.data?.message ||
                    "Unable to load quality inspections. Check the backend route and login permissions."
            );
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        loadData();
    }, [loadData]);

    const resetForm = () => {
        setForm({
            batch: "",
            inspectedQuantity: "",
            passedQuantity: "",
            rejectedQuantity: "",
            remarks: "",
        });
        setEditingId(null);
    };

    const handleChange = (event) => {
        const { name, value } = event.target;
        setForm((previous) => ({ ...previous, [name]: value }));
    };

    const handleSubmit = async (event) => {
        event.preventDefault();
        setError("");
        setMessage("");

        const inspected = Number(form.inspectedQuantity);
        const passed = Number(form.passedQuantity);
        const rejected = Number(form.rejectedQuantity);

        if (!form.batch) {
            setError("Please select a production batch.");
            return;
        }

        if (
            !Number.isInteger(inspected) ||
            !Number.isInteger(passed) ||
            !Number.isInteger(rejected) ||
            inspected <= 0 ||
            passed < 0 ||
            rejected < 0
        ) {
            setError(
                "Enter valid whole-number quantities. Inspected quantity must be greater than zero."
            );
            return;
        }

        if (passed + rejected !== inspected) {
            setError(
                "Passed quantity + rejected quantity must equal inspected quantity."
            );
            return;
        }

        const payload = {
            batch: form.batch,
            inspectedQuantity: inspected,
            passedQuantity: passed,
            rejectedQuantity: rejected,
            remarks: form.remarks.trim(),
        };

        setSaving(true);

        try {
            if (editingId) {
                await api.put(
                    `/quality-inspections/${editingId}`,
                    payload
                );
                setMessage("Quality inspection updated successfully.");
            } else {
                await api.post("/quality-inspections", payload);
                setMessage("Quality inspection recorded successfully.");
            }

            resetForm();
            await loadData();
        } catch (err) {
            console.error("Quality inspection save error:", err);
            setError(
                err.response?.data?.message ||
                    "Could not save the inspection. Check the backend validation and model fields."
            );
        } finally {
            setSaving(false);
        }
    };

    const handleEdit = (inspection) => {
        const batchId =
            typeof inspection.batch === "object"
                ? inspection.batch?._id
                : inspection.batch;

        setForm({
            batch: batchId || "",
            inspectedQuantity: inspection.inspectedQuantity ?? "",
            passedQuantity: inspection.passedQuantity ?? "",
            rejectedQuantity: inspection.rejectedQuantity ?? "",
            remarks: inspection.remarks || "",
        });

        setEditingId(inspection._id);
        setError("");
        setMessage("");

        window.scrollTo({ top: 0, behavior: "smooth" });
    };

    const handleDelete = async (id) => {
        if (!canDelete) return;

        if (!window.confirm("Delete this quality inspection?")) {
            return;
        }

        setError("");
        setMessage("");

        try {
            await api.delete(`/quality-inspections/${id}`);
            setMessage("Quality inspection deleted.");
            if (editingId === id) resetForm();
            await loadData();
        } catch (err) {
            setError(
                err.response?.data?.message ||
                    "Unable to delete this inspection."
            );
        }
    };

    const totalInspected = inspections.reduce(
        (sum, item) => sum + Number(item.inspectedQuantity || 0),
        0
    );

    const totalPassed = inspections.reduce(
        (sum, item) => sum + Number(item.passedQuantity || 0),
        0
    );

    const totalRejected = inspections.reduce(
        (sum, item) => sum + Number(item.rejectedQuantity || 0),
        0
    );

    const rejectionRate =
        totalInspected > 0
            ? ((totalRejected / totalInspected) * 100).toFixed(1)
            : "0.0";

    const getStatus = (inspection) => {
        const rejected = Number(inspection.rejectedQuantity || 0);
        const passed = Number(inspection.passedQuantity || 0);

        if (rejected === 0) return "Passed";
        if (passed === 0) return "Rejected";
        return "Partially Rejected";
    };

    const styles = {
        page: { display: "grid", gap: "22px" },
        stats: {
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))",
            gap: "16px",
        },
        card: {
            background: "#fff",
            border: "1px solid #e2e8f0",
            borderRadius: "14px",
            padding: "20px",
            boxShadow: "0 4px 14px rgba(15, 23, 42, 0.04)",
        },
        label: {
            display: "block",
            fontSize: "13px",
            fontWeight: 600,
            marginBottom: "7px",
            color: "#475569",
        },
        input: {
            width: "100%",
            boxSizing: "border-box",
            padding: "11px 12px",
            border: "1px solid #cbd5e1",
            borderRadius: "8px",
            background: "#fff",
            color: "#0f172a",
            font: "inherit",
        },
        primaryButton: {
            background: "#2563eb",
            color: "#fff",
            border: 0,
            borderRadius: "8px",
            padding: "11px 17px",
            fontWeight: 600,
            cursor: "pointer",
        },
        secondaryButton: {
            background: "#f1f5f9",
            color: "#334155",
            border: "1px solid #cbd5e1",
            borderRadius: "8px",
            padding: "10px 14px",
            cursor: "pointer",
        },
        tableWrap: { overflowX: "auto" },
        th: {
            textAlign: "left",
            padding: "13px 12px",
            background: "#f8fafc",
            color: "#475569",
            fontSize: "12px",
            whiteSpace: "nowrap",
        },
        td: {
            padding: "13px 12px",
            borderTop: "1px solid #e2e8f0",
            fontSize: "13px",
            color: "#334155",
            whiteSpace: "nowrap",
        },
    };

    return (
        <div style={styles.page}>
            <section>
                <h2 style={{ margin: "0 0 6px", color: "#0f172a" }}>
                    Quality Inspection
                </h2>
                <p style={{ margin: 0, color: "#64748b" }}>
                    Record batch inspections and monitor accepted and rejected
                    production quantities.
                </p>
            </section>

            {error && (
                <div
                    role="alert"
                    style={{
                        ...styles.card,
                        color: "#b91c1c",
                        background: "#fef2f2",
                        borderColor: "#fecaca",
                    }}
                >
                    {error}
                </div>
            )}

            {message && (
                <div
                    role="status"
                    style={{
                        ...styles.card,
                        color: "#166534",
                        background: "#f0fdf4",
                        borderColor: "#bbf7d0",
                    }}
                >
                    {message}
                </div>
            )}

            <section style={styles.stats}>
                {[
                    ["Inspected Units", totalInspected, "#2563eb"],
                    ["Passed Units", totalPassed, "#15803d"],
                    ["Rejected Units", totalRejected, "#dc2626"],
                    ["Rejection Rate", `${rejectionRate}%`, "#b45309"],
                ].map(([label, value, color]) => (
                    <div key={label} style={styles.card}>
                        <p
                            style={{
                                margin: "0 0 10px",
                                color: "#64748b",
                                fontSize: "13px",
                            }}
                        >
                            {label}
                        </p>
                        <h2
                            style={{
                                margin: 0,
                                color,
                                fontSize: "28px",
                            }}
                        >
                            {value}
                        </h2>
                    </div>
                ))}
            </section>

            <section style={styles.card}>
                <h3 style={{ marginTop: 0 }}>
                    {editingId ? "Edit Inspection" : "Record New Inspection"}
                </h3>

                <form
                    onSubmit={handleSubmit}
                    style={{
                        display: "grid",
                        gridTemplateColumns:
                            "repeat(auto-fit, minmax(200px, 1fr))",
                        gap: "16px",
                    }}
                >
                    <div>
                        <label style={styles.label} htmlFor="quality-batch">
                            Production Batch *
                        </label>
                        <select
                            id="quality-batch"
                            name="batch"
                            value={form.batch}
                            onChange={handleChange}
                            required
                            style={styles.input}
                        >
                            <option value="">Select a batch</option>
                            {batches.map((batch) => (
                                <option key={batch._id} value={batch._id}>
                                    {getBatchLabel(batch)}
                                </option>
                            ))}
                        </select>
                    </div>

                    <div>
                        <label
                            style={styles.label}
                            htmlFor="quality-inspected"
                        >
                            Inspected Quantity *
                        </label>
                        <input
                            id="quality-inspected"
                            name="inspectedQuantity"
                            type="number"
                            min="1"
                            step="1"
                            value={form.inspectedQuantity}
                            onChange={handleChange}
                            required
                            style={styles.input}
                        />
                    </div>

                    <div>
                        <label style={styles.label} htmlFor="quality-passed">
                            Passed Quantity *
                        </label>
                        <input
                            id="quality-passed"
                            name="passedQuantity"
                            type="number"
                            min="0"
                            step="1"
                            value={form.passedQuantity}
                            onChange={handleChange}
                            required
                            style={styles.input}
                        />
                    </div>

                    <div>
                        <label
                            style={styles.label}
                            htmlFor="quality-rejected"
                        >
                            Rejected Quantity *
                        </label>
                        <input
                            id="quality-rejected"
                            name="rejectedQuantity"
                            type="number"
                            min="0"
                            step="1"
                            value={form.rejectedQuantity}
                            onChange={handleChange}
                            required
                            style={styles.input}
                        />
                    </div>

                    <div style={{ gridColumn: "1 / -1" }}>
                        <label style={styles.label} htmlFor="quality-remarks">
                            Remarks (optional)
                        </label>
                        <textarea
                            id="quality-remarks"
                            name="remarks"
                            rows="3"
                            value={form.remarks}
                            onChange={handleChange}
                            placeholder="Describe defects or inspection observations..."
                            style={{ ...styles.input, resize: "vertical" }}
                        />
                    </div>

                    <div
                        style={{
                            gridColumn: "1 / -1",
                            display: "flex",
                            flexWrap: "wrap",
                            gap: "10px",
                        }}
                    >
                        <button
                            type="submit"
                            disabled={saving}
                            style={{
                                ...styles.primaryButton,
                                opacity: saving ? 0.65 : 1,
                            }}
                        >
                            {saving
                                ? "Saving..."
                                : editingId
                                  ? "Update Inspection"
                                  : "Save Inspection"}
                        </button>

                        {editingId && (
                            <button
                                type="button"
                                onClick={resetForm}
                                style={styles.secondaryButton}
                            >
                                Cancel Edit
                            </button>
                        )}

                        <button
                            type="button"
                            onClick={loadData}
                            style={styles.secondaryButton}
                        >
                            Refresh Data
                        </button>
                    </div>
                </form>

                <p style={{ color: "#64748b", fontSize: "12px" }}>
                    Validation: passed quantity + rejected quantity must equal
                    inspected quantity.
                </p>
            </section>

            <section style={styles.card}>
                <div
                    style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        gap: "12px",
                        flexWrap: "wrap",
                    }}
                >
                    <h3 style={{ marginTop: 0 }}>Inspection Records</h3>
                    <span style={{ color: "#64748b", fontSize: "13px" }}>
                        {inspections.length} records
                    </span>
                </div>

                {loading ? (
                    <p>Loading quality inspection records...</p>
                ) : (
                    <div style={styles.tableWrap}>
                        <table
                            style={{
                                width: "100%",
                                borderCollapse: "collapse",
                                minWidth: "850px",
                            }}
                        >
                            <thead>
                                <tr>
                                    {[
                                        "Batch",
                                        "Inspected",
                                        "Passed",
                                        "Rejected",
                                        "Rejection Rate",
                                        "Status",
                                        "Actions",
                                    ].map((heading) => (
                                        <th key={heading} style={styles.th}>
                                            {heading}
                                        </th>
                                    ))}
                                </tr>
                            </thead>

                            <tbody>
                                {inspections.map((item) => {
                                    const inspected = Number(
                                        item.inspectedQuantity || 0
                                    );
                                    const rejected = Number(
                                        item.rejectedQuantity || 0
                                    );
                                    const rate =
                                        inspected > 0
                                            ? (
                                                  (rejected / inspected) *
                                                  100
                                              ).toFixed(1)
                                            : "0.0";
                                    const status = getStatus(item);

                                    return (
                                        <tr key={item._id}>
                                            <td style={styles.td}>
                                                {getBatchLabel(item.batch)}
                                            </td>
                                            <td style={styles.td}>
                                                {inspected}
                                            </td>
                                            <td style={styles.td}>
                                                {item.passedQuantity}
                                            </td>
                                            <td style={styles.td}>
                                                {rejected}
                                            </td>
                                            <td style={styles.td}>
                                                {rate}%
                                            </td>
                                            <td style={styles.td}>
                                                <span
                                                    style={{
                                                        display: "inline-block",
                                                        padding: "5px 8px",
                                                        borderRadius: "20px",
                                                        fontSize: "11px",
                                                        fontWeight: 700,
                                                        color:
                                                            status === "Passed"
                                                                ? "#166534"
                                                                : status ===
                                                                    "Rejected"
                                                                  ? "#991b1b"
                                                                  : "#92400e",
                                                        background:
                                                            status === "Passed"
                                                                ? "#dcfce7"
                                                                : status ===
                                                                    "Rejected"
                                                                  ? "#fee2e2"
                                                                  : "#fef3c7",
                                                    }}
                                                >
                                                    {status}
                                                </span>
                                            </td>
                                            <td style={styles.td}>
                                                <div
                                                    style={{
                                                        display: "flex",
                                                        gap: "8px",
                                                    }}
                                                >
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            handleEdit(item)
                                                        }
                                                        style={
                                                            styles.secondaryButton
                                                        }
                                                    >
                                                        Edit
                                                    </button>

                                                    {canDelete && (
                                                        <button
                                                            type="button"
                                                            onClick={() =>
                                                                handleDelete(
                                                                    item._id
                                                                )
                                                            }
                                                            style={{
                                                                ...styles.secondaryButton,
                                                                color: "#b91c1c",
                                                            }}
                                                        >
                                                            Delete
                                                        </button>
                                                    )}
                                                </div>
                                            </td>
                                        </tr>
                                    );
                                })}

                                {inspections.length === 0 && (
                                    <tr>
                                        <td
                                            colSpan="7"
                                            style={{
                                                ...styles.td,
                                                textAlign: "center",
                                                padding: "28px",
                                            }}
                                        >
                                            No inspection records found. Use
                                            the form above to record the first
                                            inspection.
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                )}
            </section>
        </div>
    );
}

export default Quality;
