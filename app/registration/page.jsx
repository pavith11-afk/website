"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "../../lib/supabase";
import "./registration.css";

export default function RegistrationPage() {
  const router = useRouter();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [pic, setPic] = useState(null);
  const [preview, setPreview] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  // ==========================================
  // GET LOGGED-IN USER
  // ==========================================

  useEffect(() => {
    const loadUser = async () => {
      const {
        data: { user },
        error,
      } = await supabase.auth.getUser();

      if (error) {
        console.error("AUTH ERROR:", error);

        setMessage("Unable to get logged-in user.");

        return;
      }

      if (!user) {
        setMessage("Please login before creating your profile.");

        return;
      }

      // Automatically use Supabase Auth email
      setEmail(user.email || "");

      console.log("LOGGED-IN USER:", user.id);

      console.log("LOGGED-IN EMAIL:", user.email);
    };

    loadUser();
  }, []);

  // ==========================================
  // IMAGE SELECT
  // ==========================================

  function handleImageChange(event) {
    const file = event.target.files?.[0];

    if (!file) {
      return;
    }

    if (!file.type.startsWith("image/")) {
      setMessage("Please select an image file.");

      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setMessage("Image must be smaller than 5MB.");

      return;
    }

    setPic(file);

    setPreview(URL.createObjectURL(file));

    setMessage("");
  }

  // ==========================================
  // SUBMIT REGISTRATION
  // ==========================================

  async function handleSubmit(event) {
    event.preventDefault();

    setLoading(true);
    setMessage("");

    try {
      // ========================================
      // GET AUTH USER
      // ========================================

      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError) {
        throw new Error(authError.message);
      }

      if (!user) {
        throw new Error("Please login before creating your profile.");
      }

      if (!user.email) {
        throw new Error("Your account does not have an email address.");
      }

      // ========================================
      // CHECK IMAGE
      // ========================================

      if (!pic) {
        throw new Error("Please select your picture.");
      }

      // ========================================
      // USE AUTH EMAIL
      // ========================================

      const userEmail = user.email;

      setEmail(userEmail);

      console.log("PROFILE EMAIL:", userEmail);

      // ========================================
      // CREATE UNIQUE FILE NAME
      // ========================================

      const extension = pic.name.split(".").pop()?.toLowerCase() || "jpg";

      const fileName = `${crypto.randomUUID()}.${extension}`;

      console.log("Uploading:", fileName);

      // ========================================
      // UPLOAD IMAGE
      // ========================================

      const { error: uploadError } = await supabase.storage
        .from("avatar")
        .upload(fileName, pic, {
          cacheControl: "3600",
          upsert: false,
          contentType: pic.type,
        });

      if (uploadError) {
        console.error("STORAGE ERROR:", uploadError);

        throw new Error(`Image upload failed: ${uploadError.message}`);
      }

      // ========================================
      // GET PUBLIC IMAGE URL
      // ========================================

      const { data: publicUrlData } = supabase.storage
        .from("avatar")
        .getPublicUrl(fileName);

      const avatarUrl = publicUrlData?.publicUrl;

      if (!avatarUrl) {
        throw new Error("Could not create image URL.");
      }

      console.log("AVATAR URL:", avatarUrl);

      // ========================================
      // CHECK EXISTING PROFILE
      // ========================================

      const { data: existingProfile, error: existingError } = await supabase
        .from("user_profiles")
        .select("id")
        .eq("email", userEmail);

      if (existingError) {
        throw new Error(`Profile check failed: ${existingError.message}`);
      }

      // ========================================
      // UPDATE EXISTING PROFILE
      // ========================================

      if (existingProfile && existingProfile.length > 0) {
        const { data, error: updateError } = await supabase
          .from("user_profiles")
          .update({
            full_name: name,
            phone: phone,
            avatar_url: avatarUrl,
          })
          .eq("email", userEmail)
          .select();

        if (updateError) {
          throw new Error(`Profile update failed: ${updateError.message}`);
        }

        console.log("UPDATED PROFILE:", data);
      }

      // ========================================
      // CREATE NEW PROFILE
      // ========================================
      else {
        const { data, error: databaseError } = await supabase
          .from("user_profiles")
          .insert([
            {
              full_name: name,
              email: userEmail,
              phone: phone,
              avatar_url: avatarUrl,
            },
          ])
          .select();

        if (databaseError) {
          console.error("DATABASE ERROR:", databaseError);

          throw new Error(`Database insert failed: ${databaseError.message}`);
        }

        console.log("REGISTERED PROFILE:", data);
      }

      // ========================================
      // SUCCESS
      // ========================================

      setMessage("Submission successful!");

      setTimeout(() => {
        router.push("/profile");
      }, 500);
    } catch (error) {
      console.error("SUBMISSION ERROR:", error);

      setMessage(error?.message || "Submission failed.");
    } finally {
      setLoading(false);
    }
  }

  // ==========================================
  // PAGE
  // ==========================================

  return (
    <main className="registration-page">
      <section className="registration-layout">
        {/* LEFT */}

        <div className="registration-intro">
          <button
            type="button"
            className="brand-mark"
            onClick={() => router.push("/dashboard")}
            aria-label="Back to Dashboard"
            title="Back to Dashboard"
          >
            <span></span>
            <span></span>
            <span></span>
          </button>

          <p className="eyebrow">ACCOUNT CREATION</p>

          <h1>
            Create your
            <br />
            <span>profile.</span>
          </h1>

          <p className="intro-text">
            Set up your profile and keep your information connected in one
            place.
          </p>

          <div className="intro-footer">
            <span className="status-dot"></span>
            Secure profile registration
          </div>
        </div>

        {/* RIGHT */}

        <form id="userForm" onSubmit={handleSubmit}>
          <div className="form-header">
            <div>
              <span className="form-step">STEP 01 / 01</span>

              <h2>Personal details</h2>

              <p>Complete the information below to create your profile.</p>
            </div>

            <div className="form-number">01</div>
          </div>

          {/* NAME */}

          <div className="input-group">
            <label htmlFor="name">Full Name</label>

            <div className="input-wrapper">
              <span className="input-number">01</span>

              <input
                type="text"
                id="name"
                placeholder="John Doe"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>
          </div>

          {/* EMAIL */}

          <div className="input-group">
            <label htmlFor="email">Email Address</label>

            <div className="input-wrapper">
              <span className="input-number">02</span>

              <input type="email" id="email" value={email} readOnly required />
            </div>
          </div>

          {/* PHONE */}

          <div className="input-group">
            <label htmlFor="phone">Phone Number</label>

            <div className="input-wrapper">
              <span className="input-number">03</span>

              <input
                type="tel"
                id="phone"
                placeholder="+60 123 456 789"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                required
              />
            </div>
          </div>

          {/* IMAGE */}

          <div className="input-group">
            <label htmlFor="pic">Profile Picture</label>

            <div className="file-dropzone">
              <div className="upload-content">
                <div className="upload-icon">
                  {preview ? (
                    <img
                      id="avatarPreview"
                      className="preview-img"
                      src={preview}
                      alt="Preview"
                    />
                  ) : (
                    <svg viewBox="0 0 24 24" aria-hidden="true">
                      <path
                        d="M4 16.5V19a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-2.5"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.5"
                      />

                      <path
                        d="M12 15V4m0 0-4 4m4-4 4 4"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  )}
                </div>

                <div className="upload-text">
                  <strong>{pic ? pic.name : "Upload your photo"}</strong>

                  <span>PNG, JPG or WEBP · Max 5MB</span>
                </div>
              </div>

              <span className="upload-action">Browse</span>

              <input
                type="file"
                id="pic"
                accept="image/*"
                onChange={handleImageChange}
                required
              />
            </div>
          </div>

          {/* ACTION */}

          <div className="form-action">
            <div className="action-info">
              <span className="action-dot"></span>

              <span>Your information is securely processed</span>
            </div>

            <button type="submit" id="submitBtn" disabled={loading}>
              <span>{loading ? "Uploading..." : "Create Profile"}</span>

              {!loading && <span className="button-arrow">→</span>}
            </button>
          </div>

          {/* MESSAGE */}

          {message && (
            <p
              className={
                message.includes("successful")
                  ? "form-message success"
                  : "form-message error"
              }
            >
              {message}
            </p>
          )}
        </form>
      </section>
    </main>
  );
}
