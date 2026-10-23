import { useEffect, useState } from "react";
import api from "../services/api";

function Machines({ user }) {
    const canUpdateMachine = ["ADMIN", "MANAGER", "SUPERVISOR"].includes(user?.role);

    const [machines, setMachines] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const updateMachineStatus = async (id, status) => {
    try {
        await api.put(`/machines/${id}`, {
            status: status
        });

        // Update the UI immediately
        setMachines((previousMachines) =>
            previousMachines.map((machine) =>
                machine._id === id
                    ? { ...machine, status: status }
                    : machine
            )
        );

    } catch (error) {
        console.error(error);
        alert("Failed to update machine status");
    }
};


    useEffect(() => {
       
        const fetchMachines = async () => {

            try {

                const response = await api.get("/machines");

                setMachines(response.data);

            } catch (error) {

                console.error(error);

                setError("Failed to load machines");

            } finally {

                setLoading(false);

            }
        };

        fetchMachines();

    }, []);


    if (loading) {
        return (
            <div className="page-message">
                Loading machines...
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
                    <h1>Machine Monitoring</h1>

                    <p>
                        Monitor the current status of production machines
                    </p>
                </div>

                <div className="machine-count">
                    {machines.length} Machines
                </div>

            </div>


            <div className="machine-page-grid">

                {machines.map((machine) => (

                    <div
                        className="machine-detail-card"
                        key={machine._id}
                    >

                        <div className="machine-detail-top">

                            <div className="large-machine-icon">
                                ⚙
                            </div>

                            <span
                                className={`machine-status ${machine.status?.toLowerCase()}`}
                            >
                                {machine.status}
                            </span>

                        </div>


                        <h2>
                            {machine.machineName}
                        </h2>


                        <div className="machine-info">

                            <div>
                                <span>Machine Code</span>
                                <strong>
                                    {machine.machineCode}
                                </strong>
                            </div>


                            <div>
                                <span>Location</span>
                                <strong>
                                    {machine.location || "N/A"}
                                </strong>
                            </div>


                            <div>
                                <span>Status</span>
                                <strong>
                                    {machine.status}
                                </strong>
                            </div>

                        </div>
                        {canUpdateMachine && (
                            <div className="machine-actions">
                                <label>Change Status</label>
                                <select
                                    value={machine.status}
                                    onChange={(event) =>
                                        updateMachineStatus(machine._id, event.target.value)
                                    }
                                >
                                    <option value="RUNNING">RUNNING</option>
                                    <option value="IDLE">IDLE</option>
                                    <option value="DOWN">DOWN</option>
                                    <option value="MAINTENANCE">MAINTENANCE</option>
                                </select>
                            </div>
                        )}

                    </div>

                ))}

            </div>


        </div>

    );
}

export default Machines;