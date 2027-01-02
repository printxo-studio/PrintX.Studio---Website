"use client";

import React, { useState } from "react";
import { X, Lock, Mail, User, Phone, MapPin, Building, AlertCircle, ArrowRight } from "lucide-react";
import { useAuth } from "@/lib/auth-context";

export default function AuthModal() {
  const { isAuthModalOpen, closeAuthModal, authMode, setAuthMode, login, register } = useAuth();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [company, setCompany] = useState("");
  const [address, setAddress] = useState("");
  const [city, setCity] = useState("Bengaluru");
  const [state, setState] = useState("Karnataka");
  const [pincode, setPincode] = useState("560001");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isAuthModalOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      if (authMode === "login") {
        const res = await login(email, password);
        if (!res.success) {
          setError(res.error || "Login failed");
        }
      } else {
        const res = await register({
          name,
          email,
          password,
          phone,
          company,
          address,
          city,
          state,
          pincode,
        });
        if (!res.success) {
          setError(res.error || "Registration failed");
        }
      }
    } catch (err: any) {
      setError(err.message || "An unexpected error occurred");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55 backdrop-blur-xs">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="auth-modal-title"
        className="relative w-full max-w-md max-h-[90vh] overflow-y-auto p-6 sm:p-8 app-card space-y-5"
      >
        <button
          type="button"
          onClick={closeAuthModal}
          aria-label="Close sign in dialog"
          className="absolute top-4 right-4 min-w-[44px] min-h-[44px] rounded-full bg-[var(--bg-canvas)] text-[var(--ink)] hover:bg-[var(--bg-subtle)] flex items-center justify-center transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="space-y-1.5 pr-10">
          <span className="inline-flex items-center px-3 py-1 rounded-full bg-[var(--accent)] text-white text-xs font-semibold">
            Layers<sup className="text-[0.7em] font-extrabold ml-0.5">3D</sup>&nbsp;account
          </span>
          <h2 id="auth-modal-title" className="text-2xl font-bold text-[var(--ink)]">
            {authMode === "login" ? "Welcome back" : "Create your account"}
          </h2>
          <p className="text-xs text-[var(--ink-muted)]">
            {authMode === "login"
              ? "Sign in to view orders, custom print quotes, and invoices."
              : "Save delivery details, track prints, and access custom quotes."}
          </p>
        </div>

        {error && (
          <div className="p-3.5 rounded-[14px] bg-red-500/15 flex items-start gap-2.5 text-xs text-[var(--accent)]">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3.5 text-sm">
          {authMode === "register" && (
            <>
              <div>
                <label className="block text-xs font-semibold text-[var(--ink)] mb-1">
                  Full name *
                </label>
                <div className="relative">
                  <User className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--ink-muted)]" />
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Vikram Sharma"
                    className="app-input w-full h-11 pl-10 pr-4 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[var(--ink)] mb-1">
                    Phone number
                  </label>
                  <div className="relative">
                    <Phone className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--ink-muted)]" />
                    <input
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+91 98765 43210"
                      className="app-input w-full h-11 pl-10 pr-3 text-sm"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[var(--ink)] mb-1">
                    Company (optional)
                  </label>
                  <div className="relative">
                    <Building className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--ink-muted)]" />
                    <input
                      type="text"
                      value={company}
                      onChange={(e) => setCompany(e.target.value)}
                      placeholder="Maker Lab"
                      className="app-input w-full h-11 pl-10 pr-3 text-sm"
                    />
                  </div>
                </div>
              </div>
            </>
          )}

          <div>
            <label className="block text-xs font-semibold text-[var(--ink)] mb-1">
              Email address *
            </label>
            <div className="relative">
              <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--ink-muted)]" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.com"
                className="app-input w-full h-11 pl-10 pr-4 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[var(--ink)] mb-1">
              Password *
            </label>
            <div className="relative">
              <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--ink-muted)]" />
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="app-input w-full h-11 pl-10 pr-4 text-sm"
              />
            </div>
            {authMode === "register" && (
              <p className="text-[11px] text-[var(--ink-muted)] mt-1">Minimum 6 characters</p>
            )}
          </div>

          {authMode === "register" && (
            <div className="space-y-2">
              <label className="block text-xs font-semibold text-[var(--ink)]">
                Shipping address
              </label>
              <div className="relative">
                <MapPin className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--ink-muted)]" />
                <input
                  type="text"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="Street, building, flat / unit"
                  className="app-input w-full h-11 pl-10 pr-4 text-sm"
                />
              </div>
              <div className="grid grid-cols-3 gap-2">
                <input
                  type="text"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="City"
                  className="app-input h-11 px-3 text-xs"
                />
                <input
                  type="text"
                  value={state}
                  onChange={(e) => setState(e.target.value)}
                  placeholder="State"
                  className="app-input h-11 px-3 text-xs"
                />
                <input
                  type="text"
                  value={pincode}
                  onChange={(e) => setPincode(e.target.value)}
                  placeholder="PIN"
                  className="app-input h-11 px-3 text-xs"
                />
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full min-h-[48px] py-3 px-5 app-pill-accent disabled:opacity-50 text-sm font-semibold flex items-center justify-center gap-2 transition-colors mt-2"
          >
            {loading ? (
              <span>Please wait...</span>
            ) : (
              <>
                <span>{authMode === "login" ? "Sign in" : "Create account"}</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </form>

        <div className="text-center pt-3 border-t border-[var(--border-subtle)] text-xs text-[var(--ink-muted)]">
          {authMode === "login" ? (
            <span>
              New to Layers<sup className="text-[0.7em] font-bold ml-0.5">3D</sup>?{" "}
              <button
                type="button"
                onClick={() => {
                  setError(null);
                  setAuthMode("register");
                }}
                className="text-[var(--ink)] font-semibold underline ml-1 min-h-[44px] inline-flex items-center"
              >
                Create account
              </button>
            </span>
          ) : (
            <span>
              Already have an account?{" "}
              <button
                type="button"
                onClick={() => {
                  setError(null);
                  setAuthMode("login");
                }}
                className="text-[var(--ink)] font-semibold underline ml-1 min-h-[44px] inline-flex items-center"
              >
                Sign in
              </button>
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
