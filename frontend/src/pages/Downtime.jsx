
import { useCallback, useEffect, useState } from "react";
import api from "../services/api";

const CATEGORIES = [
    { value: "BREAKDOWN", label: "Machine Breakdown" },
    { value: "MAINTENANCE", label: "Maintenance" },
    { value: "MATERIAL_SHORTAGE", label: "Material Shortage" },
    { value: "POWER_FAILURE", label: "Power Failure" },
    { value: "OPERATOR_ISSUE", label: "Operator Issue" },
    { value: "OTHER", label: "Other" }
];

const emptyForm = {
    machine: "",
    startTime: "",
    endTime: "",
    category: "BREAKDOWN",
    reason: ""
};

const inputStyle = {
    width: "100%",
    padding: "11px 12px",
    border: "1px solid #dbe2ea",
    borderRadius: "8px",
    fontSize: "14px",
    background: "#fff",
    boxSizing: "border-box"
};

const labelStyle = {
    display: "block",
    fontWeight: 600,
    fontSize: "13px",
    marginBottom: "7px",
    color: "#334155"
};

function formatDate(value) {
    if (!value) return "—";

    const date = new Date(value);

    return Number.isNaN(date.getTime())
        ? "—"
        : date.toLocaleString();
}

function getDuration(record) {
    const start = new Date(record.startTime);

    if (Number.isNaN(start.getTime())) return 0;

    const end = record.endTime
        ? new Date(record.endTime)
        : new Date();

    if (Number.isNaN(end.getTime()) || end < start) return 0;

    return Math.floor((end - start) / 60000);
}

function formatDuration(minutes) {
    const hours = Math.floor(minutes / 60);
    const remainingMinutes = minutes % 60;

    if (hours === 0) return `${remainingMinutes} min`;

    return `${hours} hr ${remainingMinutes} min`;
}

function getMachineName(machine) {
    if (!machine) return "Unknown machine";

    if (typeof machine === "string") return machine;

    return (
        machine.machineName ||
        machine.name ||
        machine.machineCode ||
        machine.code ||
        "Machine"
    );
}

export default function Downtime() {
    const [records, setRecords] = useState([]);
    const [machines, setMachines] = useState([]);
    const [form, setForm] = useState(emptyForm);
    const [editingId, setEditingId] = useState(null);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    const loadData = useCallback(async () => {
        try {
            const [recordsResponse, machinesResponse] =
                await Promise.all([
                    api.get("/downtime"),
                    api.get("/downtime/machines")
                ]);

            setRecords(
                Array.isArray(recordsResponse.data)
                    ? recordsResponse.data
                    : recordsResponse.data.records || []
            );

            setMachines(
                Array.isArray(machinesResponse.data)
                    ? machinesResponse.data
                    : machinesResponse.data.machines || []
            );
            setError("");
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to load downtime records. Check the backend connection."
            );
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        loadData();
    }, [loadData]);

    const updateField = (event) => {
        const { name, value } = event.target;

        setForm((previous) => ({
            ...previous,
            [name]: value
        }));
    };

    const resetForm = () => {
        setForm(emptyForm);
        setEditingId(null);
    };

    const handleSubmit = async (event) => {
        event.preventDefault();

        setError("");
        setSuccess("");

        if (!form.machine || !form.startTime || !form.reason.trim()) {
            setError(
                "Please select a machine, enter a start time and provide a reason."
            );
            return;
        }

        if (
            form.endTime &&
            new Date(form.endTime) <= new Date(form.startTime)
        ) {
            setError("End time must be later than start time.");
            return;
        }

        const payload = {
            ...form,
            endTime: form.endTime || null,
            reason: form.reason.trim()
        };

        setSaving(true);

        try {
            if (editingId) {
                await api.put(`/downtime/${editingId}`, payload);
                setSuccess("Downtime record updated successfully.");
            } else {
                await api.post("/downtime", payload);
                setSuccess("Downtime record added successfully.");
            }

            resetForm();
            await loadData();
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to save the downtime record."
            );
        } finally {
            setSaving(false);
        }
    };

    const handleEdit = (record) => {
        setEditingId(record._id);

        setForm({
            machine:
                typeof record.machine === "object"
                    ? record.machine?._id || ""
                    : record.machine || "",
            startTime: record.startTime
                ? new Date(record.startTime).toISOString().slice(0, 16)
                : "",
            endTime: record.endTime
                ? new Date(record.endTime).toISOString().slice(0, 16)
                : "",
            category: record.category || "OTHER",
            reason: record.reason || ""
        });

        setError("");
        setSuccess("");

        window.scrollTo({ top: 0, behavior: "smooth" });
    };

    const handleDelete = async (id) => {
        if (!window.confirm("Are you sure you want to delete this downtime record?")) {
            return;
        }

        setError("");
        setSuccess("");

        try {
            await api.delete(`/downtime/${id}`);
            setSuccess("Downtime record deleted successfully.");
            await loadData();
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to delete the downtime record."
            );
        }
    };

    const totalIncidents = records.length;

    const completedRecords = records.filter(
        (record) => record.endTime
    );

    const ongoingRecords = records.filter(
        (record) => !record.endTime
    );

    const completedMinutes = completedRecords.reduce(
        (total, record) => total + getDuration(record),
        0
    );

    const ongoingMinutes = ongoingRecords.reduce(
        (total, record) => total + getDuration(record),
        0
    );

    const summaryCards = [
        {
            label: "Total Incidents",
            value: totalIncidents,
            note: "Recorded downtime events",
            color: "#2563eb",
            background: "#eff6ff"
        },
        {
            label: "Completed Downtime",
            value: formatDuration(completedMinutes),
            note: "Across completed incidents",
            color: "#7c3aed",
            background: "#f5f3ff"
        },
        {
            label: "Ongoing Incidents",
            value: ongoingRecords.length,
            note: "Machines not yet recovered",
            color: "#dc2626",
            background: "#fef2f2"
        },
        {
            label: "Current Downtime",
            value: formatDuration(ongoingMinutes),
            note: "Elapsed time for ongoing incidents",
            color: "#c2410c",
            background: "#fff7ed"
        }
    ];

    return (
        <div style={{
            padding: "24px",
            background: "#f5f7fb",
            minHeight: "100vh",
            color: "#172033"
        }}>
            <div style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                gap: "16px",
                flexWrap: "wrap",
                marginBottom: "24px"
            }}>
                <div>
                    <h1 style={{
                        fontSize: "27px",
                        margin: "0 0 8px",
                        fontWeight: 750
                    }}>
                        Downtime Analysis
                    </h1>

                    <p style={{
                        color: "#64748b",
                        margin: 0,
                        fontSize: "14px"
                    }}>
                        Monitor machine interruptions and track production losses.
                    </p>
                </div>

                <button
                    type="button"
                    onClick={loadData}
                    style={{
                        padding: "10px 16px",
                        border: "1px solid #dbe2ea",
                        borderRadius: "8px",
                        background: "#fff",
                        cursor: "pointer",
                        fontWeight: 600
                    }}
                >
                    ↻ Refresh Records
                </button>
            </div>

            {error && (
                <div role="alert" style={{
                    padding: "12px 15px",
                    background: "#fef2f2",
                    color: "#b91c1c",
                    border: "1px solid #fecaca",
                    borderRadius: "8px",
                    marginBottom: "18px"
                }}>
                    {error}
                </div>
            )}

            {success && (
                <div role="status" style={{
                    padding: "12px 15px",
                    background: "#f0fdf4",
                    color: "#166534",
                    border: "1px solid #bbf7d0",
                    borderRadius: "8px",
                    marginBottom: "18px"
                }}>
                    {success}
                </div>
            )}

            <div style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))",
                gap: "16px",
                marginBottom: "26px"
            }}>
                {summaryCards.map((card) => (
                    <div key={card.label} style={{
                        background: "#fff",
                        border: "1px solid #e5eaf1",
                        borderRadius: "13px",
                        padding: "20px",
                        boxShadow: "0 3px 12px rgba(15, 23, 42, 0.035)"
                    }}>
                        <div style={{
                            fontSize: "13px",
                            color: "#64748b",
                            marginBottom: "12px"
                        }}>
                            {card.label}
                        </div>

                        <div style={{
                            fontSize: "25px",
                            fontWeight: 750,
                            color: card.color,
                            marginBottom: "9px",
                            overflowWrap: "anywhere"
                        }}>
                            {card.value}
                        </div>

                        <div style={{
                            fontSize: "12px",
                            color: "#94a3b8"
                        }}>
                            {card.note}
                        </div>
                    </div>
                ))}
            </div>

            <section style={{
                background: "#fff",
                border: "1px solid #e5eaf1",
                borderRadius: "13px",
                padding: "24px",
                marginBottom: "26px",
                boxShadow: "0 3px 12px rgba(15, 23, 42, 0.035)"
            }}>
                <h2 style={{
                    fontSize: "19px",
                    margin: "0 0 22px"
                }}>
                    {editingId ? "Edit Downtime Record" : "Record Machine Downtime"}
                </h2>

                {machines.length === 0 && !loading && (
                    <p style={{ color: "#b45309", fontSize: "13px" }}>
                        No machines were returned by the API. Add a machine before
                        recording downtime.
                    </p>
                )}

                <form onSubmit={handleSubmit}>
                    <div style={{
                        display: "grid",
                        gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
                        gap: "20px"
                    }}>
                        <div>
                            <label htmlFor="downtime-machine" style={labelStyle}>
                                Machine *
                            </label>

                            <select
                                id="downtime-machine"
                                name="machine"
                                value={form.machine}
                                onChange={updateField}
                                required
                                style={inputStyle}
                            >
                                <option value="">Select a machine</option>

                                {machines.map((machine) => (
                                    <option key={machine._id} value={machine._id}>
                                        {getMachineName(machine)}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div>
                            <label htmlFor="downtime-category" style={labelStyle}>
                                Downtime Category *
                            </label>

                            <select
                                id="downtime-category"
                                name="category"
                                value={form.category}
                                onChange={updateField}
                                required
                                style={inputStyle}
                            >
                                {CATEGORIES.map((category) => (
                                    <option
                                        key={category.value}
                                        value={category.value}
                                    >
                                        {category.label}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div>
                            <label htmlFor="downtime-start" style={labelStyle}>
                                Start Time *
                            </label>

                            <input
                                id="downtime-start"
                                type="datetime-local"
                                name="startTime"
                                value={form.startTime}
                                onChange={updateField}
                                required
                                style={inputStyle}
                            />
                        </div>

                        <div>
                            <label htmlFor="downtime-end" style={labelStyle}>
                                End Time
                            </label>

                            <input
                                id="downtime-end"
                                type="datetime-local"
                                name="endTime"
                                value={form.endTime}
                                onChange={updateField}
                                min={form.startTime || undefined}
                                style={inputStyle}
                            />

                            <small style={{
                                color: "#64748b",
                                display: "block",
                                marginTop: "6px"
                            }}>
                                Leave empty if the machine is still down.
                            </small>
                        </div>

                        <div style={{ gridColumn: "1 / -1" }}>
                            <label htmlFor="downtime-reason" style={labelStyle}>
                                Reason / Description *
                            </label>

                            <textarea
                                id="downtime-reason"
                                name="reason"
                                value={form.reason}
                                onChange={updateField}
                                placeholder="Describe the cause of the machine interruption..."
                                required
                                rows={3}
                                style={{
                                    ...inputStyle,
                                    resize: "vertical"
                                }}
                            />
                        </div>
                    </div>

                    <div style={{
                        display: "flex",
                        gap: "10px",
                        marginTop: "22px",
                        flexWrap: "wrap"
                    }}>
                        <button
                            type="submit"
                            disabled={saving || machines.length === 0}
                            style={{
                                padding: "11px 20px",
                                border: "none",
                                borderRadius: "8px",
                                background: saving ? "#94a3b8" : "#2563eb",
                                color: "#fff",
                                fontWeight: 650,
                                cursor: saving ? "wait" : "pointer"
                            }}
                        >
                            {saving
                                ? "Saving..."
                                : editingId
                                    ? "Update Record"
                                    : "Save Downtime"}
                        </button>

                        {editingId && (
                            <button
                                type="button"
                                onClick={resetForm}
                                style={{
                                    padding: "11px 20px",
                                    border: "1px solid #dbe2ea",
                                    borderRadius: "8px",
                                    background: "#fff",
                                    cursor: "pointer"
                                }}
                            >
                                Cancel Edit
                            </button>
                        )}
                    </div>
                </form>
            </section>

            <section style={{
                background: "#fff",
                border: "1px solid #e5eaf1",
                borderRadius: "13px",
                padding: "24px",
                boxShadow: "0 3px 12px rgba(15, 23, 42, 0.035)"
            }}>
                <div style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    gap: "12px",
                    flexWrap: "wrap",
                    marginBottom: "18px"
                }}>
                    <h2 style={{
                        fontSize: "19px",
                        margin: 0
                    }}>
                        Downtime Records
                    </h2>

                    <span style={{
                        fontSize: "13px",
                        color: "#64748b"
                    }}>
                        {records.length} record(s)
                    </span>
                </div>

                {loading ? (
                    <p style={{ color: "#64748b" }}>Loading downtime records...</p>
                ) : records.length === 0 ? (
                    <div style={{
                        padding: "35px 15px",
                        textAlign: "center",
                        color: "#64748b",
                        background: "#f8fafc",
                        borderRadius: "10px"
                    }}>
                        <div style={{ fontSize: "30px", marginBottom: "10px" }}>
                            ◷
                        </div>
                        <strong>No downtime records found</strong>
                        <p style={{ fontSize: "13px" }}>
                            Record a machine interruption using the form above.
                        </p>
                    </div>
                ) : (
                    <div style={{ overflowX: "auto" }}>
                        <table style={{
                            width: "100%",
                            minWidth: "850px",
                            borderCollapse: "collapse",
                            fontSize: "13px"
                        }}>
                            <thead>
                                <tr style={{
                                    background: "#f8fafc",
                                    textAlign: "left"
                                }}>
                                    {[
                                        "Machine",
                                        "Category",
                                        "Start Time",
                                        "End Time",
                                        "Duration",
                                        "Status",
                                        "Actions"
                                    ].map((heading) => (
                                        <th key={heading} style={{
                                            padding: "13px 12px",
                                            color: "#475569",
                                            fontWeight: 650,
                                            borderBottom: "1px solid #e2e8f0"
                                        }}>
                                            {heading}
                                        </th>
                                    ))}
                                </tr>
                            </thead>

                            <tbody>
                                {records.map((record) => {
                                    const ongoing = !record.endTime;

                                    const categoryLabel =
                                        CATEGORIES.find(
                                            (item) => item.value === record.category
                                        )?.label || record.category || "Other";

                                    return (
                                        <tr key={record._id}>
                                            <td style={{
                                                padding: "14px 12px",
                                                borderBottom: "1px solid #eef2f7",
                                                fontWeight: 600
                                            }}>
                                                {getMachineName(record.machine)}
                                            </td>

                                            <td style={{
                                                padding: "14px 12px",
                                                borderBottom: "1px solid #eef2f7"
                                            }}>
                                                {categoryLabel}
                                            </td>

                                            <td style={{
                                                padding: "14px 12px",
                                                borderBottom: "1px solid #eef2f7"
                                            }}>
                                                {formatDate(record.startTime)}
                                            </td>

                                            <td style={{
                                                padding: "14px 12px",
                                                borderBottom: "1px solid #eef2f7"
                                            }}>
                                                {formatDate(record.endTime)}
                                            </td>

                                            <td style={{
                                                padding: "14px 12px",
                                                borderBottom: "1px solid #eef2f7",
                                                fontWeight: 650
                                            }}>
                                                {formatDuration(getDuration(record))}
                                            </td>

                                            <td style={{
                                                padding: "14px 12px",
                                                borderBottom: "1px solid #eef2f7"
                                            }}>
                                                <span style={{
                                                    display: "inline-block",
                                                    padding: "5px 9px",
                                                    borderRadius: "20px",
                                                    fontSize: "11px",
                                                    fontWeight: 700,
                                                    color: ongoing ? "#b91c1c" : "#166534",
                                                    background: ongoing ? "#fef2f2" : "#f0fdf4"
                                                }}>
                                                    {ongoing ? "ONGOING" : "COMPLETED"}
                                                </span>
                                            </td>

                                            <td style={{
                                                padding: "14px 12px",
                                                borderBottom: "1px solid #eef2f7",
                                                whiteSpace: "nowrap"
                                            }}>
                                                <button
                                                    type="button"
                                                    onClick={() => handleEdit(record)}
                                                    style={{
                                                        border: "1px solid #bfdbfe",
                                                        background: "#eff6ff",
                                                        color: "#1d4ed8",
                                                        padding: "7px 10px",
                                                        borderRadius: "6px",
                                                        cursor: "pointer",
                                                        marginRight: "7px"
                                                    }}
                                                >
                                                    Edit
                                                </button>

                                                <button
                                                    type="button"
                                                    onClick={() => handleDelete(record._id)}
                                                    style={{
                                                        border: "1px solid #fecaca",
                                                        background: "#fef2f2",
                                                        color: "#b91c1c",
                                                        padding: "7px 10px",
                                                        borderRadius: "6px",
                                                        cursor: "pointer"
                                                    }}
                                                >
                                                    Delete
                                                </button>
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
