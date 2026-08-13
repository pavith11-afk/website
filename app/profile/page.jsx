"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "../../lib/supabase";
import "./profile.css";

export default function ProfilePage() {
  const router = useRouter();

  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    loadProfile();
  }, []);

  // ==========================================
  // LOAD PROFILE
  // ==========================================

  const loadProfile = async () => {
    try {
      setLoading(true);
      setError("");

      // ==========================================
      // GET LOGGED-IN USER
      // ==========================================

      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError) {
        console.error("SUPABASE AUTH ERROR:", authError);

        throw new Error(authError.message);
      }

      if (!user) {
        throw new Error("User is not logged in");
      }

      console.log("AUTH USER ID:", user.id);

      console.log("AUTH USER EMAIL:", user.email);

      // ==========================================
      // GET PROFILE FROM user_profiles
      // ==========================================

      const { data: profileData, error: profileError } = await supabase
        .from("user_profiles")
        .select("*")
        .eq("email", user.email);

      // ==========================================
      // DEBUG
      // ==========================================

      console.log("PROFILE DATA:", profileData);

      console.log("PROFILE ERROR:", profileError);

      // ==========================================
      // DATABASE ERROR
      // ==========================================

      if (profileError) {
        console.error("SUPABASE PROFILE ERROR:", profileError);

        throw new Error(profileError.message || "Unable to load profile");
      }

      // ==========================================
      // NO PROFILE
      // ==========================================

      if (!profileData || profileData.length === 0) {
        console.log("NO PROFILE FOUND FOR EMAIL:", user.email);

        setProfile(null);

        return;
      }

      // ==========================================
      // PROFILE FOUND
      // ==========================================

      setProfile(profileData[0]);
    } catch (error) {
      console.error("PROFILE ERROR:", error);

      setError(error?.message || "Failed to load profile");
    } finally {
      setLoading(false);
    }
  };

  // ==========================================
  // LOADING
  // ==========================================

  if (loading) {
    return (
      <main className="profile-page">
        <section className="profile-card">
          <div className="profile-loading">Loading profile...</div>
        </section>
      </main>
    );
  }

  // ==========================================
  // ERROR
  // ==========================================

  if (error) {
    return (
      <main className="profile-page">
        <section className="profile-card">
          <div className="profile-error">
            <h2>Unable to load profile</h2>

            <p>{error}</p>

            <button type="button" onClick={loadProfile}>
              Try Again
            </button>
          </div>
        </section>
      </main>
    );
  }

  // ==========================================
  // NO PROFILE
  // ==========================================

  if (!profile) {
    return (
      <main className="profile-page">
        <section className="profile-card">
          <div className="profile-error">
            <h2>No profile found</h2>

            <p>
              Your account is logged in, but no profile information was found.
            </p>

            <button type="button" onClick={() => router.push("/dashboard")}>
              ← Back to Dashboard
            </button>
          </div>
        </section>
      </main>
    );
  }

  // ==========================================
  // PROFILE PAGE
  // ==========================================

  return (
    <main className="profile-page">
      <section className="profile-card">
        {/* PROFILE IMAGE */}

        <div className="profile-image-wrapper">
          {profile.avatar_url ? (
            <img
              src={profile.avatar_url}
              alt={profile.full_name || "Profile"}
              className="profile-image"
            />
          ) : (
            <div className="profile-image-empty">No Image</div>
          )}
        </div>

        {/* NAME */}

        <h1 className="profile-name">{profile.full_name || "No Name"}</h1>

        <p className="profile-title">Personal Profile</p>

        {/* USER INFORMATION */}

        <div className="profile-info">
          {/* FULL NAME */}

          <div className="profile-item">
            <span className="profile-label">FULL NAME</span>

            <span className="profile-value">
              {profile.full_name || "Not provided"}
            </span>
          </div>

          {/* EMAIL */}

          <div className="profile-item">
            <span className="profile-label">EMAIL ADDRESS</span>

            <span className="profile-value">
              {profile.email || "Not provided"}
            </span>
          </div>

          {/* PHONE */}

          <div className="profile-item">
            <span className="profile-label">PHONE NUMBER</span>

            <span className="profile-value">
              {profile.phone || "Not provided"}
            </span>
          </div>

          {/* CREATED DATE */}

          <div className="profile-item">
            <span className="profile-label">PROFILE CREATED</span>

            <span className="profile-value">
              {profile.created_at
                ? new Date(profile.created_at).toLocaleDateString()
                : "Not provided"}
            </span>
          </div>
        </div>

        {/* BACK BUTTON */}

        <button
          type="button"
          className="back-button"
          onClick={() => {
            router.push("/dashboard");
          }}
        >
          ← Back to Dashboard
        </button>
      </section>
    </main>
  );
}
