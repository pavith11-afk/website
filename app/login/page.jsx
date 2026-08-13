"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "../../lib/supabase";
import "./login.css";

export default function LoginPage() {
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

async function handleLogin(event) {
  event.preventDefault();

  setLoading(true);
  setMessage("");

  const cleanEmail = email.trim();

  try {
    // ==========================================
    // STEP 1: TRY LOGIN
    // ==========================================

    const { data: loginData, error: loginError } =
      await supabase.auth.signInWithPassword({
        email: cleanEmail,
        password: password,
      });

    // ==========================================
    // STEP 2: LOGIN SUCCESS
    // ==========================================

    if (!loginError && loginData?.user) {
      console.log("LOGIN SUCCESS:", loginData.user);

      setMessage("Login successful!");

      router.push("/dashboard");
      return;
    }

    // ==========================================
    // STEP 3: LOGIN FAILED
    // ==========================================

    console.log("LOGIN FAILED:", loginError);

    // Try to create the account.
    // If the email already exists, Supabase will
    // return "User already registered".
    const { data: signupData, error: signupError } =
      await supabase.auth.signUp({
        email: cleanEmail,
        password: password,
      });

    // ==========================================
    // STEP 4: EMAIL ALREADY EXISTS
    // ==========================================

    if (signupError) {
      const errorMessage = signupError.message?.toLowerCase() || "";

      if (
        errorMessage.includes("already registered") ||
        errorMessage.includes("user already registered") ||
        errorMessage.includes("already exists")
      ) {
        setMessage("Incorrect email or password.");
        return;
      }

      throw signupError;
    }

    // ==========================================
    // STEP 5: NEW ACCOUNT CREATED
    // ==========================================

    console.log("NEW ACCOUNT CREATED:", signupData);

    // ==========================================
    // STEP 6: EMAIL CONFIRMATION REQUIRED
    // ==========================================

    if (signupData?.user && !signupData?.session) {
      setMessage(
        "Account created successfully. Please confirm your email before logging in."
      );

      return;
    }

    // ==========================================
    // STEP 7: NEW ACCOUNT AUTO LOGIN
    // ==========================================

    if (signupData?.session) {
      console.log("NEW ACCOUNT LOGIN SUCCESS");

      setMessage("Account created and logged in!");

      router.push("/dashboard");
      return;
    }

    throw new Error(
      "Account created, but automatic login could not be completed."
    );
  } catch (error) {
    console.error("LOGIN ERROR:", error);

    setMessage(
      error?.message ||
        "Login failed. Please check your email and password."
    );
  } finally {
    setLoading(false);
  }
}
  return (
    <main className="login-page">
      <div className="login-card">
        <div className="login-header">
          <div className="login-icon">🔐</div>

          <h1>Welcome Back</h1>

          <p>Sign in to your account</p>
        </div>

        <form className="login-form" onSubmit={handleLogin}>
          {/* EMAIL */}

          <div className="input-group">
            <label htmlFor="email">Email Address</label>

            <input
              type="email"
              id="email"
              placeholder="john@domain.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              autoComplete="email"
            />
          </div>

          {/* PASSWORD */}

          <div className="input-group">
            <label htmlFor="password">Password</label>

            <div className="password-wrapper">
              <input
                type={showPassword ? "text" : "password"}
                id="password"
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                autoComplete="current-password"
              />

              <button
                type="button"
                className="password-toggle"
                onClick={() => setShowPassword(!showPassword)}
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? "🙈" : "👁️"}
              </button>
            </div>
          </div>

          {/* LOGIN BUTTON */}

          <button type="submit" className="login-button" disabled={loading}>
            {loading ? "Checking account..." : "Sign In"}
          </button>

          {/* MESSAGE */}

          {message && (
            <p
              className={
                message.includes("successful") || message.includes("created")
                  ? "login-message success"
                  : "login-message error"
              }
            >
              {message}
            </p>
          )}
        </form>

        {/* REGISTER */}

        <div className="register-link"></div>
      </div>
    </main>
  );
}
