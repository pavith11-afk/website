"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "../../lib/supabase";
import "./dashboard.css";

export default function DashboardPage() {
  const router = useRouter();

  // ==========================================
  // GENERAL STATE
  // ==========================================

  const [activeView, setActiveView] = useState("home");
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [wisdomIndex, setWisdomIndex] = useState(0);

  // ==========================================
  // CALENDAR
  // ==========================================

  const now = new Date();

  const [calendarMonth, setCalendarMonth] = useState(now.getMonth());

  const [calendarYear, setCalendarYear] = useState(now.getFullYear());

  // ==========================================
  // PROFILE
  // ONLY PROFILE PICTURE CAN BE CHANGED
  // ==========================================

  const [profile, setProfile] = useState(null);

  const [profileName, setProfileName] = useState("");
  const [profileEmail, setProfileEmail] = useState("");

  const [uploadingAvatar, setUploadingAvatar] = useState(false);

  // ==========================================
  // PROFILE MESSAGE
  // ==========================================

  const [profileMessage, setProfileMessage] = useState("");
  const [profileMessageType, setProfileMessageType] = useState("success");

  // ==========================================
  // WISDOM
  // ==========================================

  const wisdom = [
    {
      text: "Simplicity is the ultimate sophistication. Focus entirely on executing the single most important objective today.",
      author: "— Nexus Core Principle",
    },
    {
      text: "Great systems are built through consistent execution and continuous improvement.",
      author: "— Nexus Core Principle",
    },
    {
      text: "Focus on the signal, reduce the noise, and execute with precision.",
      author: "— Nexus Core Principle",
    },
  ];

  // ==========================================
  // MONTHS
  // ==========================================

  const months = [
    "January",
    "February",
    "March",
    "April",
    "May",
    "June",
    "July",
    "August",
    "September",
    "October",
    "November",
    "December",
  ];

  // ==========================================
  // LOAD PROFILE
  // ==========================================

  useEffect(() => {
    loadProfile();
  }, []);

  async function loadProfile() {
    try {
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError) {
        console.error("SUPABASE AUTH ERROR:", authError);
        return;
      }

      if (!user) {
        router.push("/login");
        return;
      }

      console.log("AUTH USER ID:", user.id);
      console.log("AUTH USER EMAIL:", user.email);

      // ========================================
      // GET PROFILE
      // ========================================

      const { data: profileData, error: profileError } = await supabase
        .from("user_profiles")
        .select("*")
        .eq("email", user.email);

      console.log("PROFILE DATA:", profileData);
      console.log("PROFILE ERROR:", profileError);

      if (profileError) {
        console.error("SUPABASE PROFILE ERROR:", profileError);
        return;
      }

      // ========================================
      // PROFILE FOUND
      // ========================================

      if (profileData && profileData.length > 0) {
        const userProfile = profileData[0];

        setProfile(userProfile);

        setProfileName(userProfile.full_name || "");

        setProfileEmail(userProfile.email || user.email || "");

        console.log("USER PROFILE:", userProfile);
      } else {
        // ========================================
        // NO PROFILE FOUND
        // ========================================

        console.log("NO PROFILE FOUND FOR:", user.email);

        setProfile(null);

        const metadata = user.user_metadata || {};

        setProfileName(metadata.display_name || metadata.full_name || "");

        setProfileEmail(user.email || "");
      }
    } catch (error) {
      console.error("PROFILE LOADING ERROR:", error);
    }
  }

  // ==========================================
  // CHANGE PROFILE PICTURE
  // ONLY AVAILABLE IN PREFERENCES
  // ==========================================

  async function changeProfilePicture(event) {
    const file = event.target.files?.[0];

    if (!file) {
      return;
    }

    // ========================================
    // CHECK IMAGE TYPE
    // ========================================

    if (!file.type.startsWith("image/")) {
      showProfileMessage("Please select a valid image.", "error");

      event.target.value = "";
      return;
    }

    // ========================================
    // CHECK IMAGE SIZE
    // Maximum 5MB
    // ========================================

    if (file.size > 5 * 1024 * 1024) {
      showProfileMessage("Image must be smaller than 5MB.", "error");

      event.target.value = "";
      return;
    }

    try {
      setUploadingAvatar(true);

      // ========================================
      // GET CURRENT USER
      // ========================================

      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError || !user) {
        showProfileMessage(
          "Your session has expired. Please login again.",
          "error",
        );

        return;
      }

      // ========================================
      // FILE EXTENSION
      // ========================================

      const fileExtension = file.name.split(".").pop().toLowerCase();

      // ========================================
      // FILE PATH
      // ========================================

      const filePath = `${user.id}/profile.${fileExtension}`;

      // ========================================
      // UPLOAD IMAGE
      // ========================================

      const { error: uploadError } = await supabase.storage
        .from("avatars")
        .upload(filePath, file, {
          upsert: true,
          contentType: file.type,
        });

      if (uploadError) {
        console.error("AVATAR UPLOAD ERROR:", uploadError);

        showProfileMessage("Failed to upload profile picture.", "error");

        return;
      }

      // ========================================
      // GET PUBLIC URL
      // ========================================

      const { data: publicUrlData } = supabase.storage
        .from("avatars")
        .getPublicUrl(filePath);

      const avatarUrl = publicUrlData.publicUrl;

      // ========================================
      // UPDATE ONLY avatar_url
      // ========================================

      const { data: updatedProfile, error: updateError } = await supabase
        .from("user_profiles")
        .update({
          avatar_url: avatarUrl,
        })
        .eq("email", user.email)
        .select()
        .single();

      if (updateError) {
        console.error("AVATAR DATABASE ERROR:", updateError);

        showProfileMessage(
          "Picture uploaded but database update failed.",
          "error",
        );

        return;
      }

      // ========================================
      // UPDATE SCREEN
      // ========================================

      setProfile(updatedProfile);

      showProfileMessage("Profile picture changed successfully.", "success");
    } catch (error) {
      console.error("PROFILE PICTURE ERROR:", error);

      showProfileMessage("Something went wrong.", "error");
    } finally {
      setUploadingAvatar(false);

      event.target.value = "";
    }
  }

  // ==========================================
  // NAVIGATION
  // ==========================================

  function switchView(view) {
    setActiveView(view);
  }

  function toggleSidebar() {
    setSidebarOpen((value) => !value);
  }

  // ==========================================
  // CALENDAR
  // ==========================================

  function changeMonth(amount) {
    let newMonth = calendarMonth + amount;
    let newYear = calendarYear;

    if (newMonth < 0) {
      newMonth = 11;
      newYear--;
    }

    if (newMonth > 11) {
      newMonth = 0;
      newYear++;
    }

    setCalendarMonth(newMonth);
    setCalendarYear(newYear);
  }

  function getCalendarDays() {
    const firstDay = new Date(calendarYear, calendarMonth, 1);

    const daysInMonth = new Date(calendarYear, calendarMonth + 1, 0).getDate();

    const startingDay = (firstDay.getDay() + 6) % 7;

    const days = [];

    for (let i = 0; i < startingDay; i++) {
      days.push(null);
    }

    for (let day = 1; day <= daysInMonth; day++) {
      days.push(day);
    }

    while (days.length % 7 !== 0) {
      days.push(null);
    }

    return days;
  }

  function isToday(day) {
    if (!day) {
      return false;
    }

    const today = new Date();

    return (
      day === today.getDate() &&
      calendarMonth === today.getMonth() &&
      calendarYear === today.getFullYear()
    );
  }

  // ==========================================
  // WISDOM
  // ==========================================

  function nextWisdom() {
    setWisdomIndex((index) => (index + 1) % wisdom.length);
  }

  // ==========================================
  // LOGOUT
  // ==========================================

  async function disconnectSession() {
    const { error } = await supabase.auth.signOut();

    if (error) {
      console.error("LOGOUT ERROR:", error);
      return;
    }

    router.push("/login");
  }

  // ==========================================
  // PROFILE MESSAGE
  // ==========================================

  function showProfileMessage(message, type = "success") {
    setProfileMessage(message);
    setProfileMessageType(type);

    setTimeout(() => {
      setProfileMessage("");
    }, 4000);
  }

  // ==========================================
  // PROFILE INITIALS
  // ==========================================

  function getInitials() {
    if (!profileName) {
      return "NC";
    }

    return profileName
      .trim()
      .split(" ")
      .map((word) => word[0])
      .join("")
      .slice(0, 2)
      .toUpperCase();
  }

  // ==========================================
  // RETURN
  // ==========================================

  return (
    <>
      {/* ======================================
          SIDEBAR
      ======================================= */}

      <aside className={`sidebar ${sidebarOpen ? "" : "closed"}`}>
        <div>
          <div className="brand">
            <div className="brand-icon">🤖</div>

            <div className="brand-title">
              NEXUS
              <br />
              CONTROL
            </div>
          </div>

          <div className="nav-section-label">Core Modules</div>

          <ul className="nav-menu">
            {/* HOME */}

            <li className={`nav-item ${activeView === "home" ? "active" : ""}`}>
              <a onClick={() => switchView("home")}>
                📊
                <span>Home</span>
              </a>
            </li>

            {/* UPLOAD */}

            <li
              className={`nav-item ${activeView === "upload" ? "active" : ""}`}
            >
              <a onClick={() => switchView("upload")}>
                📁
                <span>Upload Hub</span>
              </a>
            </li>

            {/* ABOUT */}

            <li
              className={`nav-item ${activeView === "about" ? "active" : ""}`}
            >
              <a onClick={() => switchView("about")}>
                ℹ️
                <span>About</span>
              </a>
            </li>
          </ul>

          <div className="nav-section-label">System Control</div>

          <ul className="nav-menu">
            {/* PREFERENCES */}

            <li
              className={`nav-item ${
                activeView === "settings" ? "active" : ""
              }`}
            >
              <a onClick={() => switchView("settings")}>
                ⚙️
                <span>Preferences</span>
              </a>
            </li>
          </ul>
        </div>

        {/* LOGOUT */}

        <div>
          <a
            className="btn-disconnect"
            onClick={disconnectSession}
            style={{
              cursor: "pointer",
            }}
          >
            📙
            <span>Disconnect Session</span>
          </a>
        </div>
      </aside>

      {/* ======================================
          MAIN
      ======================================= */}

      <main className={`main-wrapper ${sidebarOpen ? "" : "full-width"}`}>
        {/* HEADER */}

        <header className="top-header">
          <div className="header-left">
            <button
              className="btn-toggle-sidebar"
              onClick={toggleSidebar}
              title="Toggle Sidebar"
            >
              ☰
            </button>
          </div>

          <div className="header-actions">
            <div className="system-status">● SYSTEM ONLINE</div>
          </div>
        </header>

        {/* ====================================
            HOME
        ===================================== */}

        {activeView === "home" && (
          <div className="app-view active-view">
            <section className="metrics-grid">
              <div className="metric-card">
                <div className="metric-title">Network Latency</div>

                <div className="metric-value">14ms</div>

                <div
                  className="metric-badge"
                  style={{
                    color: "#10b981",
                    background: "rgba(16,185,129,0.1)",
                  }}
                >
                  -2ms
                </div>
              </div>
            </section>

            <section className="middle-pro-grid">
              {/* CALENDAR */}

              <div className="pro-panel calendar-panel">
                <div className="panel-header-title">
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "10px",
                    }}
                  >
                    <button
                      onClick={() => changeMonth(-1)}
                      className="calendar-nav-btn"
                    >
                      ◀
                    </button>

                    <span className="calendar-month-title">
                      {months[calendarMonth]} {calendarYear}
                    </span>

                    <button
                      onClick={() => changeMonth(1)}
                      className="calendar-nav-btn"
                    >
                      ▶
                    </button>
                  </div>

                  <span
                    style={{
                      fontSize: "11px",
                      color: "var(--accent-purple)",
                    }}
                  >
                    Calendar
                  </span>
                </div>

                <div className="calendar-container">
                  <div className="calendar-grid calendar-weekdays">
                    {["MON", "TUE", "WED", "THU", "FRI", "SAT", "SUN"].map(
                      (day) => (
                        <div className="cal-day-name" key={day}>
                          {day}
                        </div>
                      ),
                    )}
                  </div>

                  <div className="calendar-grid calendar-days">
                    {getCalendarDays().map((day, index) => (
                      <div
                        key={index}
                        className={`
                            cal-cell
                            ${!day ? "empty" : ""}
                            ${isToday(day) ? "today" : ""}
                          `}
                      >
                        {day && (
                          <>
                            <span className="calendar-date">{day}</span>

                            {isToday(day) && (
                              <span className="today-label">TODAY</span>
                            )}
                          </>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* WISDOM */}

              <div className="pro-panel">
                <div className="panel-header-title">
                  <span>✨ One Best Thing</span>

                  <span
                    style={{
                      fontSize: "11px",
                      color: "var(--accent-green)",
                    }}
                  >
                    Daily Wisdom
                  </span>
                </div>

                <div className="wisdom-card">
                  <div className="wisdom-quote">
                    "{wisdom[wisdomIndex].text}"
                  </div>

                  <div className="wisdom-author">
                    {wisdom[wisdomIndex].author}
                  </div>
                </div>

                <button className="btn-refresh-wisdom" onClick={nextWisdom}>
                  New Insight 🔄
                </button>
              </div>
            </section>
          </div>
        )}

        {/* ====================================
            UPLOAD HUB
        ===================================== */}

        {activeView === "upload" && (
          <div className="app-view active-view">
            <div className="overview-header">
              <div>
                <h1>Upload Hub</h1>

                <p>Manage system upload and save to database</p>
              </div>
            </div>

            <div className="pro-panel">
              <div className="panel-header-title">
                <span>📁 Upload Manager</span>
              </div>

              <p
                style={{
                  color: "var(--text-muted)",
                  fontSize: "13px",
                  marginBottom: "12px",
                }}
              >
                You can upload your biodata directly to the database via the
                dedicated registration pipeline.
              </p>

              <button
                className="btn-action"
                onClick={() => router.push("/registration")}
              >
                Go to Registration Hub
              </button>
            </div>
          </div>
        )}

        {/* ====================================
            ABOUT
        ===================================== */}

        {activeView === "about" && (
          <div className="app-view active-view">
            <div className="overview-header">
              <div>
                <h1>About Pavithran</h1>

                <p>System specifications and architecture overview</p>
              </div>
            </div>

            <div className="pro-panel">
              <div className="panel-header-title">
                <span>ℹ️ System Specs</span>
              </div>

              <p
                style={{
                  color: "var(--text-muted)",
                  fontSize: "13px",
                }}
              >
                Nexus Control Pro v4.2.0-stable. Designed for real-time
                chronometric telemetry management.
              </p>
            </div>
          </div>
        )}

        {/* ====================================
            PREFERENCES / PROFILE
        ===================================== */}

        {activeView === "settings" && (
          <div className="app-view active-view">
            <div className="overview-header">
              <div>
                <h1>My Profile</h1>

                <p>Profile information submitted during registration.</p>
              </div>
            </div>

            <div className="pro-panel">
              <div className="panel-header-title">
                <span>👤 Profile Information</span>

                <span
                  style={{
                    fontSize: "11px",
                    color: "var(--accent-green)",
                  }}
                >
                  Database Profile
                </span>
              </div>

              {/* =================================
                  PROFILE FOUND
              ================================= */}

              {profile ? (
                <div
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    gap: "20px",
                  }}
                >
                  {/* =================================
                      PROFILE HEADER
                  ================================= */}

                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "18px",
                      paddingBottom: "18px",
                      borderBottom: "1px solid rgba(255,255,255,0.08)",
                    }}
                  >
                    {/* =================================
                        PROFILE IMAGE
                        ONLY EDITABLE FIELD
                    ================================= */}

                    <div
                      style={{
                        display: "flex",
                        flexDirection: "column",
                        alignItems: "center",
                        gap: "12px",
                        flexShrink: 0,
                      }}
                    >
                      {/* AVATAR */}

                      <div
                        className="avatar-preview"
                        style={{
                          overflow: "hidden",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          flexShrink: 0,
                        }}
                      >
                        {profile.avatar_url ? (
                          <img
                            src={`${profile.avatar_url}?t=${Date.now()}`}
                            alt={profile.full_name || "Profile"}
                            style={{
                              width: "100%",
                              height: "100%",
                              objectFit: "cover",
                              borderRadius: "50%",
                            }}
                          />
                        ) : (
                          getInitials()
                        )}
                      </div>

                      {/* CHANGE PICTURE */}

                      <label
                        htmlFor="profile-picture-upload"
                        className="btn-change-picture"
                        style={{
                          cursor: uploadingAvatar ? "not-allowed" : "pointer",

                          opacity: uploadingAvatar ? 0.6 : 1,

                          pointerEvents: uploadingAvatar ? "none" : "auto",

                          whiteSpace: "nowrap",
                        }}
                      >
                        {uploadingAvatar ? "Uploading..." : "📷 Change Picture"}
                      </label>

                      {/* HIDDEN FILE INPUT */}

                      <input
                        id="profile-picture-upload"
                        type="file"
                        accept="image/png,image/jpeg,image/jpg,image/webp"
                        onChange={changeProfilePicture}
                        disabled={uploadingAvatar}
                        style={{
                          display: "none",
                        }}
                      />
                    </div>

                    {/* NAME */}

                    <div>
                      <h2
                        style={{
                          margin: 0,
                          fontSize: "22px",
                          fontWeight: 600,
                        }}
                      >
                        {profile.full_name || "No Name"}
                      </h2>

                      <p
                        style={{
                          marginTop: "5px",
                          marginBottom: 0,
                          color: "var(--text-muted)",
                          fontSize: "12px",
                        }}
                      >
                        Personal Profile
                      </p>
                    </div>
                  </div>

                  {/* =================================
                      PROFILE MESSAGE
                  ================================= */}

                  {profileMessage && (
                    <div
                      style={{
                        padding: "12px 14px",
                        borderRadius: "8px",

                        background:
                          profileMessageType === "error"
                            ? "rgba(239,68,68,0.08)"
                            : "rgba(16,185,129,0.08)",

                        border:
                          profileMessageType === "error"
                            ? "1px solid rgba(239,68,68,0.2)"
                            : "1px solid rgba(16,185,129,0.2)",

                        color:
                          profileMessageType === "error"
                            ? "#ef4444"
                            : "#10b981",

                        fontSize: "12px",
                      }}
                    >
                      {profileMessage}
                    </div>
                  )}

                  {/* =================================
                      PROFILE DETAILS
                      ALL READ-ONLY
                  ================================= */}

                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
                      gap: "14px",
                    }}
                  >
                    {/* FULL NAME */}

                    <div className="form-group">
                      <label>FULL NAME</label>

                      <input
                        type="text"
                        value={profile.full_name || "Not provided"}
                        readOnly
                      />
                    </div>

                    {/* EMAIL */}

                    <div className="form-group">
                      <label>EMAIL ADDRESS</label>

                      <input
                        type="text"
                        value={profile.email || "Not provided"}
                        readOnly
                      />
                    </div>

                    {/* PHONE */}

                    <div className="form-group">
                      <label>PHONE NUMBER</label>

                      <input
                        type="text"
                        value={profile.phone || "Not provided"}
                        readOnly
                      />
                    </div>

                    {/* CREATED */}

                    <div className="form-group">
                      <label>PROFILE CREATED</label>

                      <input
                        type="text"
                        value={
                          profile.created_at
                            ? new Date(profile.created_at).toLocaleDateString()
                            : "Not provided"
                        }
                        readOnly
                      />
                    </div>
                  </div>

                  {/* =================================
                      STATUS
                  ================================= */}

                  <div
                    style={{
                      padding: "12px",
                      borderRadius: "6px",
                      background: "rgba(16,185,129,0.08)",
                      border: "1px solid rgba(16,185,129,0.18)",
                      color: "#10b981",
                      fontSize: "12px",
                    }}
                  >
                    ✓ Profile loaded successfully from{" "}
                    <strong>submission just now...</strong>
                  </div>
                </div>
              ) : (
                /* =================================
                   NO PROFILE
                ================================= */

                <div
                  style={{
                    padding: "40px 20px",
                    textAlign: "center",
                    color: "var(--text-muted)",
                  }}
                >
                  <h3
                    style={{
                      marginBottom: "8px",
                      color: "white",
                    }}
                  >
                    No Profile Found
                  </h3>

                  <p
                    style={{
                      fontSize: "12px",
                      marginBottom: "15px",
                    }}
                  >
                    No submitted profile was found for your logged-in account.
                  </p>

                  <button
                    className="btn-action"
                    onClick={() => router.push("/registration")}
                  >
                    Go to upload hub to submit your profile
                  </button>
                </div>
              )}
            </div>
          </div>
        )}
      </main>
    </>
  );
}
