import { useState } from "react";
import api from "../services/api";

function Register({ onRegisterSuccess, onBackToLogin }) {

    const [name, setName] = useState("");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");

    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");
    const [loading, setLoading] = useState(false);

    const handleRegister = async (event) => {
        event.preventDefault();

        setError("");
        setSuccess("");

        // Check passwords
        if (password !== confirmPassword) {
            setError("Passwords do not match.");
            return;
        }

        setLoading(true);

        try {

            await api.post("/auth/register", {
                name,
                email,
                password,
                role: "OPERATOR"
            });

            setSuccess(
                "Registration successful! You can now login."
            );

            // Clear form
            setName("");
            setEmail("");
            setPassword("");
            setConfirmPassword("");

            // Go back to login after registration
            setTimeout(() => {
                onRegisterSuccess();
            }, 1500);

        } catch (error) {

            console.error(error);

            setError(
                error.response?.data?.message ||
                "Registration failed. Please try again."
            );

        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="login-page">

            <div className="login-overlay">

                <div className="login-content">

                    {/* Brand */}
                    <div className="login-brand">

                        <div className="login-logo">
                            SPM
                        </div>

                        <div>
                            <h1>Smart Production</h1>
                            <p>Monitoring System</p>
                        </div>

                    </div>


                    {/* Registration Card */}
                    <div className="login-card">

                        <div className="login-intro">

                            <span className="login-tag">
                                NEW USER
                            </span>

                            <h2>Create Account</h2>

                            <p>
                                Register to access the production
                                monitoring system.
                            </p>

                        </div>


                        <form onSubmit={handleRegister}>

                            {/* Name */}
                            <div className="form-group">

                                <label>Full Name</label>

                                <input
                                    type="text"
                                    placeholder="Enter your name"
                                    value={name}
                                    onChange={(e) =>
                                        setName(e.target.value)
                                    }
                                    required
                                />

                            </div>


                            {/* Email */}
                            <div className="form-group">

                                <label>Email</label>

                                <input
                                    type="email"
                                    placeholder="Enter your email"
                                    value={email}
                                    onChange={(e) =>
                                        setEmail(e.target.value)
                                    }
                                    required
                                />

                            </div>


                            {/* Password */}
                            <div className="form-group">

                                <label>Password</label>

                                <input
                                    type="password"
                                    placeholder="Create a password"
                                    value={password}
                                    onChange={(e) =>
                                        setPassword(e.target.value)
                                    }
                                    required
                                />

                            </div>


                            {/* Confirm Password */}
                            <div className="form-group">

                                <label>Confirm Password</label>

                                <input
                                    type="password"
                                    placeholder="Confirm your password"
                                    value={confirmPassword}
                                    onChange={(e) =>
                                        setConfirmPassword(e.target.value)
                                    }
                                    required
                                />

                            </div>


                            {/* Error */}
                            {error && (
                                <div className="login-error">
                                    {error}
                                </div>
                            )}


                            {/* Success */}
                            {success && (
                                <div className="login-success">
                                    {success}
                                </div>
                            )}


                            {/* Register Button */}
                            <button
                                type="submit"
                                className="login-button"
                                disabled={loading}
                            >

                                {loading
                                    ? "Creating Account..."
                                    : "Create Account"
                                }

                            </button>

                        </form>


                        {/* Back to Login */}
                        <div className="register-link">

                            <span>
                                Already have an account?
                            </span>

                            <button
                                type="button"
                                onClick={onBackToLogin}
                            >
                                Back to Login
                            </button>

                        </div>


                        <div className="login-security">
                            🔒 Secure account registration
                        </div>

                    </div>

                </div>

            </div>

        </div>
    );
}

export default Register;