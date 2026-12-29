"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import {
  UploadCloud,
  CheckCircle2,
  AlertCircle,
  Sparkles,
  ArrowRight,
  ArrowLeft,
  ShieldCheck,
  Box,
  Trash2,
} from "lucide-react";
import ModelViewer from "@/components/3d/ModelViewer";
import { generateRequestNumber } from "@/lib/utils";
import { useAuth } from "@/lib/auth-context";

const MATERIAL_OPTIONS = [
  {
    value: "PLA+ High Precision",
    title: "PLA+ High Precision",
    tag: "Popular",
    tile: "bg-[var(--tile-sage)]",
    note: "Stiff, crisp surface for display & enclosures",
  },
  {
    value: "PETG Industrial Pro",
    title: "PETG Industrial Pro",
    tag: "75°C Tough",
    tile: "bg-[var(--tile-blue)]",
    note: "Impact & weather-resistant functional parts",
  },
  {
    value: "Carbon Fiber PLA",
    title: "Carbon Fiber PLA",
    tag: "Ultra Rigid",
    tile: "bg-[var(--tile-pink)]",
    note: "Matte composite stiffness for brackets",
  },
  {
    value: "8K Monochrome Resin",
    title: "8K Monochrome Resin",
    tag: "0.025mm",
    tile: "bg-[var(--tile-lilac)]",
    note: "Microscopic smoothness for miniatures & masters",
  },
  {
    value: "ABS Tough",
    title: "ABS Tough",
    tag: "Heat Safe",
    tile: "bg-[var(--bg-canvas)]",
    note: "Durable mechanical housing & vapor smoothable",
  },
  {
    value: "Flexible TPU 95A",
    title: "Flexible TPU 95A",
    tag: "Elastic",
    tile: "bg-[var(--bg-canvas)]",
    note: "Rubber-like gaskets, dampers & grips",
  },
];

export default function CustomPrintPage() {
  const { customer } = useAuth();
  const [step, setStep] = useState<1 | 2 | 3>(1);

  const [files, setFiles] = useState<{ name: string; size: number; type: string }[]>([]);
  const [rawFiles, setRawFiles] = useState<File[]>([]);
  const [cadSpecs, setCadSpecs] = useState<{
    x: number;
    y: number;
    z: number;
    volumeCm3: number;
    triangles: number;
  } | null>(null);

  const [projectTitle, setProjectTitle] = useState("");
  const [description, setDescription] = useState("");
  const [intendedUse, setIntendedUse] = useState("Display / Aesthetics");
  const [quantity, setQuantity] = useState(1);
  const [preferredMaterial, setPreferredMaterial] = useState("PLA+ High Precision");
  const [preferredColor, setPreferredColor] = useState("Matte Black");
  const [finish, setFinish] = useState("Standard Cleaned (0.16mm)");
  const [targetBudget, setTargetBudget] = useState("");
  const [deadline] = useState("");
  const [guestName, setGuestName] = useState("");
  const [guestEmail, setGuestEmail] = useState("");
  const [guestPhone, setGuestPhone] = useState("");
  const [shippingAddress, setShippingAddress] = useState("");

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [successRequestId, setSuccessRequestId] = useState<string | null>(null);
  const [quoteNumber, setQuoteNumber] = useState<string | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [stepError, setStepError] = useState<string | null>(null);

  useEffect(() => {
    if (customer) {
      if (customer.name && !guestName) setGuestName(customer.name);
      if (customer.email && !guestEmail) setGuestEmail(customer.email);
      if (customer.phone && !guestPhone) setGuestPhone(customer.phone);
      if ((customer.city || customer.pincode) && !shippingAddress) {
        setShippingAddress(
          [customer.city, customer.pincode].filter(Boolean).join(" - ")
        );
      }
    }
  }, [customer]);

  const handleFileDrop = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFileError(null);
    setStepError(null);
    if (!e.target.files || e.target.files.length === 0) return;

    const fileList = Array.from(e.target.files);
    const newFiles = fileList.map((f) => ({
      name: f.name,
      size: f.size,
      type: f.name.split(".").pop()?.toLowerCase() || "",
    }));

    const invalid = newFiles.some(
      (f) => !["stl", "obj", "3mf", "step", "stp", "pdf", "png", "jpg"].includes(f.type)
    );

    if (invalid) {
      setFileError("Only STL, OBJ, 3MF, STEP, PDF, PNG, and JPG files are supported.");
      return;
    }

    setFiles((prev) => [...prev, ...newFiles]);
    setRawFiles((prev) => [...prev, ...fileList]);
  };

  const removeFile = (index: number) => {
    setFiles((prev) => prev.filter((_, i) => i !== index));
    setRawFiles((prev) => prev.filter((_, i) => i !== index));
  };

  const goToStep = (target: 1 | 2 | 3) => {
    setStepError(null);
    if (target > 1 && files.length === 0) {
      setStepError("Upload at least one 3D CAD file or reference diagram first.");
      return;
    }
    if (target === 3 && (!projectTitle.trim() || !description.trim())) {
      setStepError("Please enter a project title and requirements before continuing.");
      return;
    }
    setStep(target);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setStepError(null);
    if (files.length === 0) {
      setFileError("Please upload at least one 3D CAD file or reference diagram.");
      setStep(1);
      return;
    }

    setIsSubmitting(true);
    const requestNumber = generateRequestNumber();

    const requestData = {
      id: `cpr-${Date.now()}`,
      requestNumber,
      projectTitle,
      description,
      intendedUse,
      quantity,
      preferredMaterial,
      preferredColor,
      finish,
      targetBudget: targetBudget ? Number(targetBudget) : null,
      deadline: deadline || null,
      guestName,
      guestEmail,
      guestPhone,
      shippingAddress,
      status: "SUBMITTED",
      files: files.map((f, idx) => ({
        id: `file-${idx}-${Date.now()}`,
        filename: f.name,
        fileSize: f.size,
        fileType: f.type,
        estimatedVolumeCm3: cadSpecs?.volumeCm3 || Math.round(f.size / 65000),
      })),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    try {
      const existing = JSON.parse(localStorage.getItem("printxo_custom_requests") || "[]");
      localStorage.setItem("printxo_custom_requests", JSON.stringify([requestData, ...existing]));
    } catch (err) {
      console.error(err);
    }

    try {
      const res = await fetch("/api/custom-print", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(requestData),
      });
      if (res.ok) {
        const result = await res.json();
        if (result.quoteNumber) setQuoteNumber(result.quoteNumber);
      }
    } catch (apiErr) {
      console.warn("Backend custom print sync:", apiErr);
    }

    setIsSubmitting(false);
    setSuccessRequestId(requestNumber);
  };

  if (successRequestId) {
    return (
      <div className="max-w-xl mx-auto px-4 py-14 space-y-6">
        <div className="app-card p-7 sm:p-9 text-center space-y-5">
          <div className="w-16 h-16 rounded-full bg-[var(--accent)] text-white flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-8 h-8" />
          </div>
          <div className="space-y-1.5">
            <h1 className="text-2xl sm:text-3xl font-bold text-[var(--ink)]">
              Request sent to studio
            </h1>
            <p className="text-sm text-[var(--ink-muted)] max-w-md mx-auto">
              Our engineers have received{" "}
              <strong className="text-[var(--ink)] font-mono">
                {quoteNumber || `#${successRequestId}`}
              </strong>
              . Your quote is being prepared in our BOS.
            </p>
          </div>

          <div className="p-4 rounded-[18px] bg-[var(--bg-canvas)] text-left text-xs space-y-2.5">
            <div className="flex justify-between">
              <span className="text-[var(--ink-muted)]">Project</span>
              <strong className="text-[var(--ink)]">{projectTitle}</strong>
            </div>
            <div className="flex justify-between">
              <span className="text-[var(--ink-muted)]">Material</span>
              <strong className="text-[var(--ink)]">{preferredMaterial}</strong>
            </div>
            <div className="flex justify-between">
              <span className="text-[var(--ink-muted)]">Quantity</span>
              <strong className="text-[var(--ink)]">{quantity} units</strong>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-[var(--ink-muted)]">Status</span>
              <span className="px-2.5 py-0.5 rounded-full bg-[var(--accent)] text-white font-semibold">
                Submitted
              </span>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-3 pt-2">
            <Link
              href="/account?tab=quotes"
              className="flex-1 min-h-[48px] px-5 rounded-full app-pill-accent text-sm font-semibold flex items-center justify-center"
            >
              Track in account
            </Link>
            <Link
              href="/"
              className="flex-1 min-h-[48px] px-5 rounded-full bg-[var(--bg-canvas)] text-[var(--ink)] text-sm font-semibold flex items-center justify-center"
            >
              Back to home
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const steps = [
    { id: 1 as const, label: "1. Upload" },
    { id: 2 as const, label: "2. Options" },
    { id: 3 as const, label: "3. Quote" },
  ];

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
      {/* Header + Progress Pill Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[var(--ink-muted)]">On-demand manufacturing</p>
          <h1 className="text-2xl sm:text-4xl font-bold text-[var(--ink)] tracking-tight">
            Custom 3D print
          </h1>
        </div>

        {/* Progress State */}
        <div
          role="tablist"
          aria-label="Custom print steps"
          className="inline-flex items-center gap-1.5 p-1.5 rounded-full bg-[var(--bg-surface)] border border-[var(--border-subtle)] self-start"
        >
          {steps.map((s) => {
            const active = step === s.id;
            const done = step > s.id;
            return (
              <button
                key={s.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => goToStep(s.id)}
                className={`min-h-[40px] px-4 rounded-full text-xs font-semibold transition-colors ${
                  active
                    ? "bg-[var(--accent)] text-white"
                    : done
                    ? "bg-[var(--ink)] text-[var(--bg-surface)]"
                    : "text-[var(--ink-muted)] hover:text-[var(--ink)]"
                }`}
              >
                {s.label}
              </button>
            );
          })}
        </div>
      </div>

      {stepError && (
        <div className="p-3.5 rounded-[14px] bg-[#FDECEC] text-[#B42318] text-xs font-medium flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{stepError}</span>
        </div>
      )}

      <form onSubmit={handleSubmit}>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Column on Desktop, Second on Mobile Step 1 so Upload Dropzone appears first */}
          <div
            className={`order-2 lg:order-1 lg:col-span-5 space-y-4 lg:sticky lg:top-24 ${
              step === 1 ? "block" : "hidden lg:block"
            }`}
          >
            <ModelViewer
              file={
                rawFiles.find((f) => f.name.toLowerCase().endsWith(".stl")) ||
                rawFiles[0] ||
                null
              }
              title={files[0]?.name || "3D mesh preview"}
              onModelLoaded={(specs) => setCadSpecs(specs)}
            />

            {cadSpecs && (
              <div className="app-card p-4 grid grid-cols-3 gap-2 text-center text-xs">
                <div className="p-2.5 rounded-[14px] bg-[var(--bg-canvas)]">
                  <span className="text-[var(--ink-muted)] block text-[11px]">Size</span>
                  <strong className="text-[var(--ink)]">
                    {cadSpecs.x}×{cadSpecs.y}×{cadSpecs.z}mm
                  </strong>
                </div>
                <div className="p-2.5 rounded-[14px] bg-[var(--bg-canvas)]">
                  <span className="text-[var(--ink-muted)] block text-[11px]">Est. volume</span>
                  <strong className="text-[var(--ink)]">{cadSpecs.volumeCm3} cm³</strong>
                </div>
                <div className="p-2.5 rounded-[14px] bg-[var(--bg-canvas)]">
                  <span className="text-[var(--ink-muted)] block text-[11px]">Polygons</span>
                  <strong className="text-[var(--ink)]">
                    {cadSpecs.triangles.toLocaleString()}
                  </strong>
                </div>
              </div>
            )}
          </div>

          {/* Right Column: Active Step Flow */}
          <div className="order-1 lg:order-2 lg:col-span-7 space-y-5">
            {/* STEP 1: UPLOAD */}
            {step === 1 && (
              <div className="app-card p-5 sm:p-7 space-y-5">
                <div>
                  <h2 className="text-lg font-bold text-[var(--ink)]">Upload 3D CAD files</h2>
                  <p className="text-xs text-[var(--ink-muted)] mt-0.5">
                    Supports STL, OBJ, 3MF, STEP, and reference PDF/image files up to 50MB.
                  </p>
                </div>

                <div className="relative rounded-[20px] border-2 border-dashed border-[var(--border-strong)] hover:border-[var(--accent)] bg-[var(--bg-canvas)] p-8 text-center transition-colors">
                  <input
                    type="file"
                    multiple
                    accept=".stl,.obj,.3mf,.step,.stp,.pdf,.png,.jpg"
                    onChange={handleFileDrop}
                    aria-label="Upload 3D CAD files"
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                  />
                  <div className="w-14 h-14 rounded-full bg-[var(--accent)] text-white flex items-center justify-center mx-auto mb-3">
                    <UploadCloud className="w-6 h-6" />
                  </div>
                  <p className="text-sm font-semibold text-[var(--ink)]">
                    Tap to choose or drop files here
                  </p>
                  <p className="text-xs text-[var(--ink-muted)] mt-1">
                    Confidential NDA-grade handling
                  </p>
                </div>

                {fileError && (
                  <div className="p-3.5 rounded-[14px] bg-[#FDECEC] text-[#B42318] text-xs flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{fileError}</span>
                  </div>
                )}

                {files.length > 0 && (
                  <div className="space-y-2">
                    <p className="text-xs font-semibold text-[var(--ink)]">
                      Uploaded files ({files.length})
                    </p>
                    {files.map((file, idx) => (
                      <div
                        key={idx}
                        className="p-3 rounded-[14px] bg-[var(--bg-canvas)] flex items-center justify-between gap-3 text-xs"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <Box className="w-4 h-4 text-[var(--ink)] shrink-0" />
                          <span className="font-semibold text-[var(--ink)] truncate">
                            {file.name}
                          </span>
                          <span className="text-[var(--ink-muted)] shrink-0">
                            ({(file.size / 1024).toFixed(0)} KB)
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => removeFile(idx)}
                          aria-label={`Remove ${file.name}`}
                          className="min-w-[44px] min-h-[44px] rounded-full flex items-center justify-center text-[var(--ink-muted)] hover:text-[#B42318]"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* STEP 2: OPTIONS & MATERIAL CARDS */}
            {step === 2 && (
              <div className="space-y-5">
                {/* Material Cards */}
                <div className="app-card p-5 sm:p-7 space-y-4">
                  <div>
                    <h2 className="text-lg font-bold text-[var(--ink)]">Choose material</h2>
                    <p className="text-xs text-[var(--ink-muted)]">
                      Select the polymer or resin suited to your application.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {MATERIAL_OPTIONS.map((mat) => {
                      const selected = preferredMaterial === mat.value;
                      return (
                        <button
                          key={mat.value}
                          type="button"
                          onClick={() => setPreferredMaterial(mat.value)}
                          className={`text-left p-4 rounded-[20px] border-2 transition-all space-y-1.5 ${
                            selected
                              ? "border-[var(--accent)] bg-[var(--bg-surface)] shadow-sm"
                              : `border-transparent ${mat.tile} opacity-90 hover:opacity-100`
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-sm font-bold text-[var(--ink)]">
                              {mat.title}
                            </span>
                            <span
                              className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                                selected
                                  ? "bg-[var(--accent)] text-white"
                                  : "bg-[var(--bg-surface)] text-[var(--ink)]"
                              }`}
                            >
                              {mat.tag}
                            </span>
                          </div>
                          <p className="text-xs text-[var(--ink-muted)]">{mat.note}</p>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Project Specs */}
                <div className="app-card p-5 sm:p-7 space-y-4">
                  <h2 className="text-lg font-bold text-[var(--ink)]">Print specifications</h2>

                  <div className="space-y-3.5 text-sm">
                    <div>
                      <label className="text-xs font-semibold text-[var(--ink)] block mb-1">
                        Project title *
                      </label>
                      <input
                        type="text"
                        required
                        value={projectTitle}
                        onChange={(e) => setProjectTitle(e.target.value)}
                        placeholder="e.g. Drone motor mount or enclosure"
                        className="app-input w-full h-11 px-3.5 text-sm"
                      />
                    </div>

                    <div>
                      <label className="text-xs font-semibold text-[var(--ink)] block mb-1">
                        Requirements &amp; tolerance notes *
                      </label>
                      <textarea
                        required
                        rows={3}
                        value={description}
                        onChange={(e) => setDescription(e.target.value)}
                        placeholder="Describe critical fit tolerances, infill strength, or cosmetic needs."
                        className="app-input w-full p-3.5 text-sm resize-none"
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                      <div>
                        <label className="text-xs font-semibold text-[var(--ink)] block mb-1">
                          Intended use
                        </label>
                        <select
                          value={intendedUse}
                          onChange={(e) => setIntendedUse(e.target.value)}
                          className="app-input w-full h-11 px-3.5 text-sm"
                        >
                          <option value="Mechanical / Functional Prototype">
                            Mechanical / functional prototype
                          </option>
                          <option value="Display / Aesthetics">Display / aesthetics</option>
                          <option value="Tabletop Gaming / Miniature">
                            Tabletop gaming / miniature
                          </option>
                          <option value="Outdoor / High-Temperature Fixture">
                            Outdoor / high-temp fixture
                          </option>
                          <option value="End-Use Consumer Product">
                            End-use consumer product
                          </option>
                        </select>
                      </div>

                      <div>
                        <label className="text-xs font-semibold text-[var(--ink)] block mb-1">
                          Quantity
                        </label>
                        <input
                          type="number"
                          min={1}
                          max={500}
                          value={quantity}
                          onChange={(e) => setQuantity(Math.max(1, Number(e.target.value)))}
                          className="app-input w-full h-11 px-3.5 text-sm"
                        />
                      </div>

                      <div>
                        <label className="text-xs font-semibold text-[var(--ink)] block mb-1">
                          Preferred color
                        </label>
                        <input
                          type="text"
                          value={preferredColor}
                          onChange={(e) => setPreferredColor(e.target.value)}
                          placeholder="Matte Black, White, Red..."
                          className="app-input w-full h-11 px-3.5 text-sm"
                        />
                      </div>

                      <div>
                        <label className="text-xs font-semibold text-[var(--ink)] block mb-1">
                          Surface finish
                        </label>
                        <select
                          value={finish}
                          onChange={(e) => setFinish(e.target.value)}
                          className="app-input w-full h-11 px-3.5 text-sm"
                        >
                          <option value="Standard Cleaned (0.16mm)">
                            Standard cleaned (0.16mm)
                          </option>
                          <option value="Ultra Detail (0.08mm Layer)">
                            Ultra detail (0.08mm layer)
                          </option>
                          <option value="Sanded & Primed">
                            Sanded &amp; primed
                          </option>
                          <option value="Vapor Polished Smooth">
                            Vapor polished smooth
                          </option>
                        </select>
                      </div>
                    </div>

                    <div>
                      <label className="text-xs font-semibold text-[var(--ink)] block mb-1">
                        Target budget in INR (optional)
                      </label>
                      <input
                        type="number"
                        value={targetBudget}
                        onChange={(e) => setTargetBudget(e.target.value)}
                        placeholder="e.g. 2500"
                        className="app-input w-full h-11 px-3.5 text-sm"
                      />
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* STEP 3: QUOTE & CONTACT */}
            {step === 3 && (
              <div className="space-y-5">
                <div className="app-card p-5 sm:p-7 space-y-4">
                  <h2 className="text-lg font-bold text-[var(--ink)]">
                    Contact &amp; delivery location
                  </h2>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-sm">
                    <div>
                      <label className="text-xs font-semibold text-[var(--ink)] block mb-1">
                        Your name *
                      </label>
                      <input
                        type="text"
                        required
                        value={guestName}
                        onChange={(e) => setGuestName(e.target.value)}
                        placeholder="Vikram Sharma"
                        className="app-input w-full h-11 px-3.5 text-sm"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-semibold text-[var(--ink)] block mb-1">
                        Email address *
                      </label>
                      <input
                        type="email"
                        required
                        value={guestEmail}
                        onChange={(e) => setGuestEmail(e.target.value)}
                        placeholder="vikram@example.com"
                        className="app-input w-full h-11 px-3.5 text-sm"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-semibold text-[var(--ink)] block mb-1">
                        Phone number *
                      </label>
                      <input
                        type="tel"
                        required
                        value={guestPhone}
                        onChange={(e) => setGuestPhone(e.target.value)}
                        placeholder="+91 98765 43210"
                        className="app-input w-full h-11 px-3.5 text-sm"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-semibold text-[var(--ink)] block mb-1">
                        City / pincode *
                      </label>
                      <input
                        type="text"
                        required
                        value={shippingAddress}
                        onChange={(e) => setShippingAddress(e.target.value)}
                        placeholder="Bengaluru - 560038"
                        className="app-input w-full h-11 px-3.5 text-sm"
                      />
                    </div>
                  </div>
                </div>

                {/* Request Summary Card */}
                <div className="app-card p-5 sm:p-6 space-y-3 text-xs">
                  <h3 className="text-sm font-bold text-[var(--ink)]">Request summary</h3>
                  <div className="space-y-2">
                    <div className="flex justify-between">
                      <span className="text-[var(--ink-muted)]">Project</span>
                      <strong className="text-[var(--ink)]">{projectTitle}</strong>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[var(--ink-muted)]">Files</span>
                      <strong className="text-[var(--ink)]">
                        {files.length} {files.length === 1 ? "file" : "files"}
                      </strong>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[var(--ink-muted)]">Material &amp; finish</span>
                      <strong className="text-[var(--ink)]">
                        {preferredMaterial} • {finish}
                      </strong>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[var(--ink-muted)]">Quantity &amp; color</span>
                      <strong className="text-[var(--ink)]">
                        {quantity} × {preferredColor}
                      </strong>
                    </div>
                    {targetBudget && (
                      <div className="flex justify-between">
                        <span className="text-[var(--ink-muted)]">Target budget</span>
                        <strong className="text-[var(--ink)]">
                          ₹{Number(targetBudget).toLocaleString("en-IN")}
                        </strong>
                      </div>
                    )}
                  </div>
                  <div className="pt-2 border-t border-[var(--border-subtle)] flex items-center gap-2 text-[var(--ink-muted)]">
                    <ShieldCheck className="w-4 h-4 text-[var(--ink)] shrink-0" />
                    <span>Confidential CAD handling. Official quote sent from PrintX BOS.</span>
                  </div>
                </div>
              </div>
            )}

            {/* Sticky Action Bar */}
            <div className="sticky bottom-[88px] lg:bottom-4 z-20 app-card p-3.5 sm:p-4 flex flex-wrap items-center justify-between gap-3">
              <div className="text-xs min-w-0">
                <span className="text-[var(--ink-muted)] block">
                  {cadSpecs
                    ? `${cadSpecs.x}×${cadSpecs.y}×${cadSpecs.z}mm • ${cadSpecs.volumeCm3} cm³`
                    : `${files.length} CAD ${files.length === 1 ? "file" : "files"} selected`}
                </span>
                <strong className="text-[var(--ink)] truncate block">
                  {preferredMaterial} • {quantity} {quantity === 1 ? "unit" : "units"}
                </strong>
              </div>

              <div className="flex items-center gap-2 ml-auto">
                {step > 1 && (
                  <button
                    type="button"
                    onClick={() => setStep((step - 1) as 1 | 2)}
                    className="min-h-[44px] px-4 rounded-full bg-[var(--bg-canvas)] text-[var(--ink)] text-xs font-semibold inline-flex items-center gap-1.5"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>Back</span>
                  </button>
                )}

                {step < 3 ? (
                  <button
                    type="button"
                    onClick={() => goToStep((step + 1) as 2 | 3)}
                    className="min-h-[44px] px-5 rounded-full app-pill-accent text-xs sm:text-sm font-semibold inline-flex items-center gap-2"
                  >
                    <span>Continue</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                ) : (
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="min-h-[44px] px-5 rounded-full app-pill-accent disabled:opacity-50 text-xs sm:text-sm font-semibold inline-flex items-center gap-2"
                  >
                    <Sparkles className="w-4 h-4" />
                    <span>{isSubmitting ? "Sending..." : "Submit for quote"}</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
}
