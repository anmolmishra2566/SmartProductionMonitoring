
import { useEffect, useState } from "react";
import {
    ResponsiveContainer,
    BarChart,
    Bar,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    Legend
} from "recharts";

import api from "../services/api";
import "./OEE.css";

function getTodayDate() {
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, "0");
    const day = String(today.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
}

function OEE() {
    const [date, setDate] = useState(getTodayDate());
    const [oeeData, setOeeData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        let cancelled = false;

        const fetchOEE = async () => {
            setLoading(true);
            setError("");

            try {
                const response = await api.get("/oee", {
                    params: { date }
                });

                if (!cancelled) {
                    setOeeData(response.data);
                }
            } catch (err) {
                if (!cancelled) {
                    setError(
                        err.response?.data?.message ||
                        "Unable to load OEE analytics."
                    );
                }
            } finally {
                if (!cancelled) {
                    setLoading(false);
                }
            }
        };

        fetchOEE();

        return () => {
            cancelled = true;
        };
    }, [date]);

    if (loading) {
        return (
            <div className="oee-message">
                Loading OEE analytics...
            </div>
        );
    }

    if (error) {
        return (
            <div className="oee-error">
                <h3>Unable to load OEE data</h3>
                <p>{error}</p>
                <button onClick={() => setDate(getTodayDate())}>
                    Retry
                </button>
            </div>
        );
    }

    if (!oeeData) {
        return <div className="oee-message">No OEE data available.</div>;
    }

    const overall = oeeData.overall || {};
    const machines = oeeData.machines || [];

    const metrics = [
        {
            title: "Overall OEE",
            value: overall.oee,
            description: "Overall equipment effectiveness",
            color: "#2563eb"
        },
        {
            title: "Availability",
            value: overall.availability,
            description: "Machine operating availability",
            color: "#16a34a"
        },
        {
            title: "Performance",
            value: overall.performance,
            description: "Production speed efficiency",
            color: "#d97706"
        },
        {
            title: "Quality",
            value: overall.quality,
            description: "Good product percentage",
            color: "#7c3aed"
        }
    ];

    const chartData = machines.map((machine) => ({
        name: machine.machineName,
        OEE: machine.oee,
        Availability: machine.availability,
        Performance: machine.performance,
        Quality: machine.quality
    }));

    return (
        <div className="oee-page">

            {/* PAGE HEADER */}
            <div className="oee-heading">
                <div>
                    <h2>OEE Analytics</h2>
                    <p>
                        Monitor machine efficiency and overall factory
                        performance.
                    </p>
                </div>

                <div className="oee-date-filter">
                    <label htmlFor="oee-date">Select Date</label>
                    <input
                        id="oee-date"
                        type="date"
                        value={date}
                        onChange={(e) => setDate(e.target.value)}
                    />
                </div>
            </div>

            {/* OVERALL METRIC CARDS */}
            <section className="oee-metrics">
                {metrics.map((metric) => (
                    <div className="oee-card" key={metric.title}>
                        <div
                            className="oee-card-indicator"
                            style={{ background: metric.color }}
                        />

                        <p>{metric.title}</p>

                        <h2>
                            {Number(metric.value || 0).toFixed(2)}%
                        </h2>

                        <small>{metric.description}</small>
                    </div>
                ))}
            </section>

            {/* PRODUCTION SUMMARY */}
            <section className="oee-summary">
                <div>
                    <span>Total Machines</span>
                    <h3>{overall.totalMachines ?? 0}</h3>
                </div>

                <div>
                    <span>Total Produced</span>
                    <h3>
                        {(overall.totalProduced || 0).toLocaleString()}
                    </h3>
                </div>

                <div>
                    <span>Good Products</span>
                    <h3>
                        {(overall.totalGood || 0).toLocaleString()}
                    </h3>
                </div>

                <div>
                    <span>Rejected Products</span>
                    <h3>
                        {(overall.totalRejected || 0).toLocaleString()}
                    </h3>
                </div>
            </section>

            {/* MACHINE COMPARISON CHART */}
            <section className="oee-section">
                <div className="oee-section-header">
                    <div>
                        <h3>Machine-wise OEE Comparison</h3>
                        <p>
                            Compare availability, performance, quality
                            and OEE across machines.
                        </p>
                    </div>
                </div>

                {chartData.length === 0 ? (
                    <p>No machine data available for this date.</p>
                ) : (
                    <div className="oee-chart">
                        <ResponsiveContainer width="100%" height={350}>
                            <BarChart
                                data={chartData}
                                margin={{
                                    top: 20,
                                    right: 20,
                                    left: 5,
                                    bottom: 65
                                }}
                            >
                                <CartesianGrid strokeDasharray="3 3" />

                                <XAxis
                                    dataKey="name"
                                    angle={-25}
                                    textAnchor="end"
                                    interval={0}
                                    height={85}
                                />

                                <YAxis
                                    domain={[0, "auto"]}
                                    tickFormatter={(value) => `${value}%`}
                                />

                                <Tooltip
                                    formatter={(value) => [
                                        `${Number(value).toFixed(2)}%`
                                    ]}
                                />

                                <Legend />

                                <Bar
                                    dataKey="OEE"
                                    fill="#2563eb"
                                    radius={[5, 5, 0, 0]}
                                />

                                <Bar
                                    dataKey="Availability"
                                    fill="#16a34a"
                                    radius={[5, 5, 0, 0]}
                                />

                                <Bar
                                    dataKey="Performance"
                                    fill="#d97706"
                                    radius={[5, 5, 0, 0]}
                                />

                                <Bar
                                    dataKey="Quality"
                                    fill="#7c3aed"
                                    radius={[5, 5, 0, 0]}
                                />
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                )}
            </section>

            {/* MACHINE OEE TABLE */}
            <section className="oee-section">
                <div className="oee-section-header">
                    <div>
                        <h3>Individual Machine Performance</h3>
                        <p>Detailed OEE breakdown for each machine.</p>
                    </div>

                    <span className="oee-record-count">
                        {machines.length} Machines
                    </span>
                </div>

                <div className="oee-table-container">
                    <table className="oee-table">
                        <thead>
                            <tr>
                                <th>Machine</th>
                                <th>Produced</th>
                                <th>Rejected</th>
                                <th>Downtime</th>
                                <th>Availability</th>
                                <th>Performance</th>
                                <th>Quality</th>
                                <th>OEE</th>
                            </tr>
                        </thead>

                        <tbody>
                            {machines.map((machine) => (
                                <tr key={machine.machineId}>
                                    <td>
                                        <strong>{machine.machineName}</strong>
                                        <small>{machine.machineCode}</small>
                                    </td>

                                    <td>{machine.totalProduced}</td>
                                    <td>{machine.totalRejected}</td>
                                    <td>{machine.downtimeMinutes} min</td>
                                    <td>{machine.availability}%</td>
                                    <td>{machine.performance}%</td>
                                    <td>{machine.quality}%</td>

                                    <td>
                                        <strong className="oee-value">
                                            {machine.oee}%
                                        </strong>
                                    </td>
                                </tr>
                            ))}

                            {machines.length === 0 && (
                                <tr>
                                    <td colSpan="8">
                                        No machine records found.
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </section>

        </div>
    );
}

export default OEE;
