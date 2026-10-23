import { useState } from "react";
import api from "../services/api";
import backgroundImage from "../assets/production-login-bg.png";

function Login({ onLogin, onRegister }) {

    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

    const handleLogin = async (event) => {

        event.preventDefault();

        setError("");
        setLoading(true);

        try {

            const response = await api.post(
                "/auth/login",
                {
                    email,
                    password
                }
            );

            const { token, user } = response.data;
            console.log("LOGIN RESPONSE:", response.data);
            console.log("USER OBJECT:", user);

            localStorage.setItem("token", token);
            localStorage.setItem(
                "user",
                JSON.stringify(user)
            );
            console.log("Calling onLogin...");
            onLogin(user);

        } catch (error) {

            console.error(error);

            setError(
                error.response?.data?.message ||
                "Login failed. Please try again."
            );

        } finally {

            setLoading(false);

        }

    };


    return (

        <div
            className="login-page"
            style={{
                backgroundImage: `url(${backgroundImage})`
            }}
        >

            <div className="login-overlay"></div>


            <div className="login-content">


                {/* BRAND */}

                <div className="login-brand">

                    <div className="login-logo">
                        SP
                    </div>

                    <div>

                        <h1>
                            Smart Production
                        </h1>

                        <span>
                            MONITORING SYSTEM
                        </span>

                    </div>

                </div>


                {/* INTRODUCTION */}

                <div className="login-intro">

                    <p className="login-tag">
                        PRODUCTION CONTROL CENTER
                    </p>

                    <h2>
                        Smarter Monitoring.
                        <br />

                        <span>
                            Higher Productivity.
                        </span>
                    </h2>

                    <p className="login-description">
                        Monitor machines, production plans and
                        manufacturing operations from one
                        centralized platform.
                    </p>


                    <div className="login-status">

                        <span className="online-dot"></span>

                        SYSTEM ONLINE

                        <span className="status-divider">
                            |
                        </span>

                        DEEJAY FOOD PROCESSING

                    </div>

                </div>



                {/* LOGIN CARD */}

                <div className="login-card">

                    <div className="login-card-header">

                        <div>

                            <span className="login-small-title">
                                SECURE ACCESS
                            </span>

                            <h3>
                                Welcome Back
                            </h3>

                            <p>
                                Sign in to access your production dashboard.
                            </p>

                        </div>

                    </div>


                    <form onSubmit={handleLogin}>


                        <label>
                            Email Address
                        </label>

                        <input
                            type="email"
                            placeholder="Enter your email"
                            value={email}
                            onChange={(event) =>
                                setEmail(event.target.value)
                            }
                            required
                        />


                        <label>
                            Password
                        </label>

                        <input
                            type="password"
                            placeholder="Enter your password"
                            value={password}
                            onChange={(event) =>
                                setPassword(event.target.value)
                            }
                            required
                        />


                        {error && (

                            <div className="login-error">
                                {error}
                            </div>

                        )}


                        <button
                            type="submit"
                            disabled={loading}
                        >

                            {loading
                                ? "AUTHENTICATING..."
                                : "SIGN IN TO SYSTEM"
                            }

                            <span>
                                →
                            </span>

                        </button>


                    </form>


                    {/* REGISTER LINK */}

                    <div className="register-link">

                        <span>
                            Don't have an account?
                        </span>

                        <button
                            type="button"
                            onClick={onRegister}
                        >
                            Create Account
                        </button>

                    </div>


                    <div className="login-security">

                        <span>
                            🔒 Secure Authentication
                        </span>

                        <span>
                            JWT Protected
                        </span>

                    </div>

                </div>


                {/* BOTTOM FEATURES */}

                <div className="login-features">

                    <div>
                        <strong>01</strong>
                        <span>Machine Monitoring</span>
                    </div>

                    <div>
                        <strong>02</strong>
                        <span>Production Tracking</span>
                    </div>

                    <div>
                        <strong>03</strong>
                        <span>Operational Insights</span>
                    </div>

                </div>


            </div>

        </div>

    );
}

export default Login;