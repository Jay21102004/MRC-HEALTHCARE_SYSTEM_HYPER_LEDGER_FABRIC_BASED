import { useState } from "react";

const roles = ["patient", "doctor", "lab", "pharmacy", "insurance"];

export default function AuthScreen({ onRegister, onLogin, error }) {
  const [registerForm, setRegisterForm] = useState({
    name: "",
    email: "",
    password: "",
    role: "patient"
  });
  const [loginForm, setLoginForm] = useState({ email: "", password: "", otp: "" });

  return (
    <div className="auth-shell">
      <section className="card">
        <h2>Create account</h2>
        <form
          onSubmit={(event) => {
            event.preventDefault();
            onRegister(registerForm);
          }}
        >
          <input placeholder="Name" value={registerForm.name} onChange={(e) => setRegisterForm({ ...registerForm, name: e.target.value })} required />
          <input placeholder="Email" type="email" value={registerForm.email} onChange={(e) => setRegisterForm({ ...registerForm, email: e.target.value })} required />
          <input placeholder="Password" type="password" value={registerForm.password} onChange={(e) => setRegisterForm({ ...registerForm, password: e.target.value })} required />
          <select value={registerForm.role} onChange={(e) => setRegisterForm({ ...registerForm, role: e.target.value })}>
            {roles.map((role) => <option key={role} value={role}>{role}</option>)}
          </select>
          <button type="submit">Register</button>
        </form>
      </section>

      <section className="card">
        <h2>Login</h2>
        <form
          onSubmit={(event) => {
            event.preventDefault();
            onLogin(loginForm);
          }}
        >
          <input placeholder="Email" type="email" value={loginForm.email} onChange={(e) => setLoginForm({ ...loginForm, email: e.target.value })} required />
          <input placeholder="Password" type="password" value={loginForm.password} onChange={(e) => setLoginForm({ ...loginForm, password: e.target.value })} required />
          <input placeholder="MFA OTP (optional)" value={loginForm.otp} onChange={(e) => setLoginForm({ ...loginForm, otp: e.target.value })} />
          <button type="submit">Sign in</button>
        </form>
        {error && <p className="error-text">{error}</p>}
        <p className="success-text">Demo login: patient@test.com / Test@123</p>
      </section>
    </div>
  );
}
