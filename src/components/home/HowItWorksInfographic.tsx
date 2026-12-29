"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";

const STAGES = [
  {
    num: "01",
    title: "UPLOAD CAD",
    subtitle: "STL • OBJ • STEP • 3MF",
    desc: "Drop CAD meshes into the live WebGL inspector for automatic watertightness & volume analysis.",
    accent: "#22D3EE",
    animClass: "anim-stage-1",
  },
  {
    num: "02",
    title: "SLICING & QUOTE",
    subtitle: "INFILL • MATERIAL • COST",
    desc: "Geometry slices into calibrated layers with gyroid infill & instant polymer quotation.",
    accent: "#3B82F6",
    animClass: "anim-stage-2",
  },
  {
    num: "03",
    title: "ADDITIVE PRINT",
    subtitle: "COREXY • 8K RESIN",
    desc: "High-speed extruders and UV arrays construct each layer at 0.025–0.16mm precision.",
    accent: "#8B5CF6",
    animClass: "anim-stage-3",
  },
  {
    num: "04",
    title: "OPTICAL QC & SHIP",
    subtitle: "±0.05MM • DISPATCH",
    desc: "Optical laser scan & caliper check verify tolerances before cushioned express shipping.",
    accent: "#10B981",
    animClass: "anim-stage-4",
  },
];

function StageArtwork01() {
  return (
    <svg viewBox="0 0 260 210" className="w-full h-auto" aria-hidden="true">
      <defs>
        <filter id="glowCyan1" x="-30%" y="-30%" width="160%" height="160%">
          <feGaussianBlur stdDeviation="3" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      {/* Isometric Base Platform */}
      <polygon
        points="130,145 230,175 130,202 30,175"
        fill="#0B1224"
        stroke="#22D3EE"
        strokeOpacity="0.35"
        strokeWidth="1.2"
      />
      <polygon
        points="130,152 210,175 130,196 50,175"
        fill="none"
        stroke="#3B82F6"
        strokeOpacity="0.25"
        strokeDasharray="3 3"
      />

      {/* Floating CAD Viewport Window */}
      <g>
        <rect
          x="22"
          y="14"
          width="216"
          height="138"
          rx="12"
          fill="#070D1D"
          fillOpacity="0.88"
          stroke="#22D3EE"
          strokeOpacity="0.45"
          strokeWidth="1.2"
        />
        {/* Window HUD Header */}
        <line x1="22" y1="36" x2="238" y2="36" stroke="#22D3EE" strokeOpacity="0.2" />
        <circle cx="35" cy="25" r="2.5" fill="#22D3EE" />
        <circle cx="45" cy="25" r="2.5" fill="#3B82F6" />
        <circle cx="55" cy="25" r="2.5" fill="#8B5CF6" />
        <text
          x="226"
          y="28"
          textAnchor="end"
          fill="#22D3EE"
          fontSize="8"
          fontFamily="monospace"
          letterSpacing="1"
        >
          MESH // WATERTIGHT
        </text>

        {/* Rotating 3D Wireframe Isometric Geometry */}
        <g className="anim-cad-spin" filter="url(#glowCyan1)">
          {/* Outer isometric hexagon / cube wireframe */}
          <polygon
            points="130,48 168,68 168,112 130,132 92,112 92,68"
            fill="#22D3EE"
            fillOpacity="0.06"
            stroke="#22D3EE"
            strokeWidth="1.6"
          />
          {/* Internal triangulated mesh facets */}
          <polyline
            points="92,68 130,89 168,68"
            fill="none"
            stroke="#38BDF8"
            strokeWidth="1.2"
          />
          <line x1="130" y1="89" x2="130" y2="132" stroke="#38BDF8" strokeWidth="1.2" />
          <line x1="92" y1="112" x2="130" y2="89" stroke="#8B5CF6" strokeWidth="1" strokeDasharray="3 2" />
          <line x1="168" y1="112" x2="130" y2="89" stroke="#8B5CF6" strokeWidth="1" strokeDasharray="3 2" />
          <line x1="130" y1="48" x2="130" y2="89" stroke="#22D3EE" strokeWidth="1" strokeOpacity="0.7" />
          {/* Mesh Vertex Nodes */}
          <circle cx="130" cy="48" r="2.8" fill="#22D3EE" />
          <circle cx="168" cy="68" r="2.5" fill="#22D3EE" />
          <circle cx="92" cy="68" r="2.5" fill="#22D3EE" />
          <circle cx="130" cy="89" r="3" fill="#FFFFFF" />
          <circle cx="130" cy="132" r="2.5" fill="#3B82F6" />
        </g>

        {/* Format Chips */}
        {[
          { label: "STL", x: 34 },
          { label: "OBJ", x: 76 },
          { label: "STEP", x: 118 },
          { label: "3MF", x: 164 },
        ].map((chip) => (
          <g key={chip.label}>
            <rect
              x={chip.x}
              y="128"
              width="36"
              height="16"
              rx="8"
              fill="#0E172F"
              stroke="#22D3EE"
              strokeOpacity="0.6"
              strokeWidth="1"
            />
            <text
              x={chip.x + 18}
              y="139"
              textAnchor="middle"
              fill="#E0F2FE"
              fontSize="8"
              fontFamily="monospace"
              fontWeight="700"
            >
              {chip.label}
            </text>
          </g>
        ))}
      </g>
    </svg>
  );
}

function StageArtwork02() {
  return (
    <svg viewBox="0 0 260 210" className="w-full h-auto" aria-hidden="true">
      <defs>
        <filter id="glowBlue2" x="-30%" y="-30%" width="160%" height="160%">
          <feGaussianBlur stdDeviation="2.5" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      {/* Base */}
      <polygon
        points="115,152 215,180 115,204 15,180"
        fill="#0B1224"
        stroke="#3B82F6"
        strokeOpacity="0.35"
        strokeWidth="1.2"
      />

      {/* Exploded Slicing Horizontal Layers with Gyroid Infill Lattice */}
      <g filter="url(#glowBlue2)">
        {/* Bottom slice */}
        <g>
          <polygon
            points="115,126 175,146 115,166 55,146"
            fill="#1D4ED8"
            fillOpacity="0.22"
            stroke="#3B82F6"
            strokeWidth="1.4"
          />
          <polyline
            points="75,146 95,138 115,146 135,138 155,146"
            fill="none"
            stroke="#22D3EE"
            strokeWidth="1"
            strokeOpacity="0.8"
          />
        </g>

        {/* Middle slice (animated vertical separation) */}
        <g
          className="anim-slice-layer"
          style={{ ["--slice-offset" as string]: "-10px" }}
        >
          <polygon
            points="115,96 175,116 115,136 55,116"
            fill="#3B82F6"
            fillOpacity="0.25"
            stroke="#60A5FA"
            strokeWidth="1.4"
          />
          {/* Hex / Gyroid Infill */}
          <path
            d="M78,116 L95,108 L115,116 L135,108 L152,116 M86,122 L115,110 L144,122"
            fill="none"
            stroke="#22D3EE"
            strokeWidth="1.1"
          />
        </g>

        {/* Upper slice */}
        <g
          className="anim-slice-layer"
          style={{ ["--slice-offset" as string]: "-22px" }}
        >
          <polygon
            points="115,66 175,86 115,106 55,86"
            fill="#8B5CF6"
            fillOpacity="0.25"
            stroke="#A78BFA"
            strokeWidth="1.5"
          />
          <polygon
            points="115,74 150,86 115,98 80,86"
            fill="none"
            stroke="#22D3EE"
            strokeWidth="1"
            strokeDasharray="3 2"
          />
        </g>

        {/* Top shell */}
        <g
          className="anim-slice-layer"
          style={{ ["--slice-offset" as string]: "-32px" }}
        >
          <polygon
            points="115,38 170,57 115,76 60,57"
            fill="#22D3EE"
            fillOpacity="0.2"
            stroke="#22D3EE"
            strokeWidth="1.5"
          />
        </g>
      </g>

      {/* Floating Quotation HUD Interface */}
      <g>
        <rect
          x="152"
          y="16"
          width="96"
          height="78"
          rx="10"
          fill="#070D1D"
          fillOpacity="0.92"
          stroke="#3B82F6"
          strokeWidth="1.2"
        />
        <text x="162" y="33" fill="#60A5FA" fontSize="8" fontFamily="monospace" fontWeight="700">
          INSTANT QUOTE
        </text>
        <line x1="162" y1="39" x2="238" y2="39" stroke="#3B82F6" strokeOpacity="0.3" />
        <text x="162" y="53" fill="#E2E8F0" fontSize="11" fontFamily="monospace" fontWeight="700">
          0.16mm // 25%
        </text>
        <text x="162" y="68" fill="#22D3EE" fontSize="9" fontFamily="monospace">
          PLA+ / PETG / 8K
        </text>
        <rect x="162" y="75" width="76" height="12" rx="6" fill="#3B82F6" fillOpacity="0.25" />
        <text x="200" y="84" textAnchor="middle" fill="#93C5FD" fontSize="7.5" fontFamily="monospace">
          SLICED READY
        </text>
      </g>
    </svg>
  );
}

function StageArtwork03() {
  return (
    <svg viewBox="0 0 260 210" className="w-full h-auto" aria-hidden="true">
      <defs>
        <filter id="glowViolet3" x="-30%" y="-30%" width="160%" height="160%">
          <feGaussianBlur stdDeviation="2.5" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      {/* Isometric Heated Print Bed */}
      <polygon
        points="130,142 224,172 130,200 36,172"
        fill="#0A1022"
        stroke="#8B5CF6"
        strokeWidth="1.4"
      />
      <polygon
        points="130,149 204,172 130,193 56,172"
        fill="#1E1B4B"
        fillOpacity="0.35"
        stroke="#22D3EE"
        strokeOpacity="0.45"
        strokeDasharray="4 3"
      />

      {/* Isometric FDM Gantry Pillars & Top Crossbeam */}
      <g stroke="#60A5FA" strokeWidth="2.2" strokeLinecap="round" fill="none">
        <line x1="56" y1="168" x2="56" y2="34" />
        <line x1="204" y1="168" x2="204" y2="34" />
        <line x1="56" y1="34" x2="204" y2="34" stroke="#8B5CF6" strokeWidth="3" />
      </g>

      {/* X-Carriage Rail */}
      <line
        x1="56"
        y1="72"
        x2="204"
        y2="72"
        stroke="#22D3EE"
        strokeOpacity="0.7"
        strokeWidth="2"
      />

      {/* Moving Extruder Nozzle + Laser Beam */}
      <g className="anim-nozzle" filter="url(#glowViolet3)">
        <rect
          x="96"
          y="60"
          width="24"
          height="24"
          rx="4"
          fill="#0F172A"
          stroke="#22D3EE"
          strokeWidth="1.5"
        />
        <polygon points="103,84 113,84 108,96" fill="#22D3EE" />
        {/* Illuminated extrusion beam */}
        <line
          x1="108"
          y1="96"
          x2="108"
          y2="132"
          stroke="#22D3EE"
          strokeWidth="2.2"
          strokeDasharray="3 2"
        />
        <circle cx="108" cy="132" r="3.5" fill="#22D3EE" />
      </g>

      {/* Object Being Constructed Layer by Layer */}
      <g className="anim-print-deposit" filter="url(#glowViolet3)">
        <polygon
          points="130,122 172,138 172,168 130,184 88,168 88,138"
          fill="#8B5CF6"
          fillOpacity="0.28"
          stroke="#A78BFA"
          strokeWidth="1.5"
        />
        <polyline
          points="88,138 130,154 172,138"
          fill="none"
          stroke="#22D3EE"
          strokeWidth="1.4"
        />
        <line x1="130" y1="154" x2="130" y2="184" stroke="#22D3EE" strokeWidth="1.3" />
        {/* Horizontal layer striations */}
        <line x1="94" y1="149" x2="130" y2="163" stroke="#22D3EE" strokeOpacity="0.55" />
        <line x1="94" y1="158" x2="130" y2="172" stroke="#22D3EE" strokeOpacity="0.45" />
      </g>

      {/* Telemetry HUD */}
      <g>
        <rect
          x="146"
          y="12"
          width="96"
          height="26"
          rx="8"
          fill="#070D1D"
          stroke="#8B5CF6"
          strokeOpacity="0.6"
        />
        <text x="194" y="28" textAnchor="middle" fill="#C4B5FD" fontSize="8.5" fontFamily="monospace">
          NOZZLE 215°C • OK
        </text>
      </g>
    </svg>
  );
}

function StageArtwork04() {
  return (
    <svg viewBox="0 0 260 210" className="w-full h-auto" aria-hidden="true">
      <defs>
        <filter id="glowGreen4" x="-30%" y="-30%" width="160%" height="160%">
          <feGaussianBlur stdDeviation="2.5" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      {/* Inspection Pad */}
      <polygon
        points="92,150 170,174 92,198 14,174"
        fill="#0B1224"
        stroke="#10B981"
        strokeOpacity="0.45"
        strokeWidth="1.2"
      />

      {/* Finished Component + Caliper Jaws */}
      <g filter="url(#glowGreen4)">
        <polygon
          points="92,98 128,113 128,154 92,169 56,154 56,113"
          fill="#10B981"
          fillOpacity="0.18"
          stroke="#34D399"
          strokeWidth="1.5"
        />
        <polyline
          points="56,113 92,128 128,113"
          fill="none"
          stroke="#22D3EE"
          strokeWidth="1.3"
        />
        <line x1="92" y1="128" x2="92" y2="169" stroke="#22D3EE" strokeWidth="1.3" />

        {/* Digital Caliper Measurement Bars */}
        <path
          d="M44,86 L140,86 M44,82 L44,120 M140,82 L140,120"
          fill="none"
          stroke="#22D3EE"
          strokeWidth="1.3"
        />
        <rect x="66" y="72" width="52" height="14" rx="4" fill="#070D1D" stroke="#22D3EE" />
        <text x="92" y="82" textAnchor="middle" fill="#6EE7B7" fontSize="8" fontFamily="monospace">
          ±0.05mm
        </text>
      </g>

      {/* Optical Laser Scanning Beam */}
      <g className="anim-optical-scan">
        <line x1="42" y1="126" x2="142" y2="126" stroke="#10B981" strokeWidth="2.4" />
        <rect x="42" y="122" width="100" height="8" fill="#10B981" fillOpacity="0.22" />
      </g>

      {/* QC Pass Badge */}
      <g>
        <rect
          x="140"
          y="16"
          width="104"
          height="30"
          rx="15"
          fill="#064E3B"
          fillOpacity="0.7"
          stroke="#10B981"
          strokeWidth="1.3"
        />
        <circle cx="156" cy="31" r="6" fill="#10B981" />
        <polyline
          points="153,31 155.5,33.5 160,28.5"
          fill="none"
          stroke="#052E16"
          strokeWidth="1.8"
          strokeLinecap="round"
        />
        <text x="168" y="34" fill="#D1FAE5" fontSize="9.5" fontFamily="monospace" fontWeight="700">
          QC PASS ✓
        </text>
      </g>

      {/* Isometric Shipping Parcel Box */}
      <g>
        <polygon
          points="196,112 240,128 240,168 196,184 152,168 152,128"
          fill="#0F172A"
          stroke="#3B82F6"
          strokeWidth="1.4"
        />
        <polyline
          points="152,128 196,144 240,128"
          fill="none"
          stroke="#22D3EE"
          strokeWidth="1.3"
        />
        <line x1="196" y1="144" x2="196" y2="184" stroke="#22D3EE" strokeWidth="1.3" />
        <polygon points="172,120 216,136 222,133 178,117" fill="#10B981" fillOpacity="0.65" />
      </g>
    </svg>
  );
}

export default function HowItWorksInfographic() {
  return (
    <section id="how-it-works" className="scroll-mt-24">
      <div className="relative overflow-hidden rounded-[24px] bg-[#050814] border border-[#1E293B] text-white p-5 sm:p-8 lg:p-10 shadow-2xl">
        {/* Technical Grid & Subtle Radial Bloom */}
        <div
          aria-hidden="true"
          className="absolute inset-0 pointer-events-none opacity-35"
          style={{
            backgroundImage:
              "linear-gradient(to right, rgba(56, 189, 248, 0.08) 1px, transparent 1px), linear-gradient(to bottom, rgba(56, 189, 248, 0.08) 1px, transparent 1px)",
            backgroundSize: "36px 36px",
          }}
        />
        <div
          aria-hidden="true"
          className="absolute -top-24 left-1/4 w-96 h-72 bg-cyan-500/10 blur-[110px] rounded-full pointer-events-none"
        />
        <div
          aria-hidden="true"
          className="absolute -bottom-24 right-1/4 w-96 h-72 bg-violet-600/15 blur-[110px] rounded-full pointer-events-none"
        />

        {/* Section Header */}
        <div className="relative z-10 flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-950/70 border border-cyan-400/30 text-[11px] font-mono tracking-wider text-cyan-300">
              <span className="w-2 h-2 rounded-full bg-cyan-400 animate-pulse" />
              <span>DIGITAL MANUFACTURING PIPELINE</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
              How custom 3D printing works
            </h2>
          </div>

          <Link
            href="/custom-print"
            className="min-h-[44px] px-5 rounded-full bg-cyan-400/15 hover:bg-cyan-400/25 border border-cyan-400/40 text-cyan-200 text-xs font-semibold inline-flex items-center gap-2 self-start sm:self-auto transition-colors"
          >
            <span>Launch 3D uploader</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        {/* DESKTOP & TABLET: Continuous Horizontal Connected Pipeline */}
        <div className="relative z-10 hidden md:block">
          {/* Continuous Glowing Curved SVG Pathway + Travelling Particle */}
          <svg
            viewBox="0 0 1200 120"
            preserveAspectRatio="none"
            aria-hidden="true"
            className="w-full h-24 mb-2 overflow-visible"
          >
            <defs>
              <linearGradient id="pipeGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#22D3EE" />
                <stop offset="35%" stopColor="#3B82F6" />
                <stop offset="68%" stopColor="#8B5CF6" />
                <stop offset="100%" stopColor="#10B981" />
              </linearGradient>
              <filter id="particleGlow" x="-100%" y="-100%" width="300%" height="300%">
                <feGaussianBlur stdDeviation="4" result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
            </defs>

            {/* Dim background track */}
            <path
              id="mfgPipeDesktop"
              d="M 110,60 C 230,15 310,105 430,60 C 550,15 650,105 770,60 C 890,15 970,105 1090,60"
              fill="none"
              stroke="url(#pipeGrad)"
              strokeOpacity="0.35"
              strokeWidth="2.5"
            />
            {/* Dashed telemetry overlay */}
            <path
              d="M 110,60 C 230,15 310,105 430,60 C 550,15 650,105 770,60 C 890,15 970,105 1090,60"
              fill="none"
              stroke="#E0F2FE"
              strokeOpacity="0.25"
              strokeWidth="1"
              strokeDasharray="6 8"
            />

            {/* Stage Junction Nodes */}
            {[
              { cx: 110, color: "#22D3EE" },
              { cx: 430, color: "#3B82F6" },
              { cx: 770, color: "#8B5CF6" },
              { cx: 1090, color: "#10B981" },
            ].map((node, idx) => (
              <g key={idx}>
                <circle
                  cx={node.cx}
                  cy="60"
                  r="10"
                  fill="#050814"
                  stroke={node.color}
                  strokeWidth="2"
                />
                <circle cx={node.cx} cy="60" r="4" fill={node.color} />
              </g>
            ))}

            {/* Travelling Glowing Particle */}
            <circle r="7" fill="#FFFFFF" filter="url(#particleGlow)">
              <animateMotion
                dur="12s"
                repeatCount="indefinite"
                path="M 110,60 C 230,15 310,105 430,60 C 550,15 650,105 770,60 C 890,15 970,105 1090,60"
              />
            </circle>
          </svg>

          {/* 4 Engineering Stages Grid */}
          <div className="grid grid-cols-4 gap-4 lg:gap-6 items-start">
            {STAGES.map((st, idx) => (
              <div key={st.num} className={`space-y-3 ${st.animClass}`}>
                <div className="space-y-1">
                  <div className="flex items-center gap-2 font-mono text-xs">
                    <span
                      className="px-2 py-0.5 rounded bg-white/10 font-bold"
                      style={{ color: st.accent }}
                    >
                      {st.num}
                    </span>
                    <span className="text-slate-400 tracking-wider text-[10px]">
                      {st.subtitle}
                    </span>
                  </div>
                  <h3 className="text-sm lg:text-base font-bold tracking-wide text-white font-mono">
                    {st.title}
                  </h3>
                  <p className="text-xs text-slate-300/85 leading-relaxed">
                    {st.desc}
                  </p>
                </div>

                {/* Large Isometric Engineering SVG */}
                <div className="pt-1">
                  {idx === 0 && <StageArtwork01 />}
                  {idx === 1 && <StageArtwork02 />}
                  {idx === 2 && <StageArtwork03 />}
                  {idx === 3 && <StageArtwork04 />}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* MOBILE: Vertical Connected Manufacturing Journey */}
        <div className="relative z-10 md:hidden pl-7 space-y-8">
          {/* Vertical Glowing SVG Pathway + Particle */}
          <svg
            viewBox="0 0 24 800"
            preserveAspectRatio="none"
            aria-hidden="true"
            className="absolute left-0 top-2 bottom-2 w-6 h-[calc(100%-16px)] overflow-visible"
          >
            <defs>
              <linearGradient id="pipeGradMob" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#22D3EE" />
                <stop offset="35%" stopColor="#3B82F6" />
                <stop offset="68%" stopColor="#8B5CF6" />
                <stop offset="100%" stopColor="#10B981" />
              </linearGradient>
            </defs>
            <path
              d="M 12,16 C 22,120 2,220 12,320 C 22,420 2,560 12,784"
              fill="none"
              stroke="url(#pipeGradMob)"
              strokeOpacity="0.45"
              strokeWidth="2.5"
            />
            <circle r="5" fill="#FFFFFF" filter="url(#particleGlow)">
              <animateMotion
                dur="10s"
                repeatCount="indefinite"
                path="M 12,16 C 22,120 2,220 12,320 C 22,420 2,560 12,784"
              />
            </circle>
          </svg>

          {STAGES.map((st, idx) => (
            <div key={st.num} className={`space-y-3 ${st.animClass}`}>
              <div className="space-y-1">
                <div className="flex items-center gap-2 font-mono text-xs">
                  <span
                    className="px-2 py-0.5 rounded bg-white/10 font-bold"
                    style={{ color: st.accent }}
                  >
                    {st.num}
                  </span>
                  <span className="text-slate-400 text-[10px] tracking-wider">
                    {st.subtitle}
                  </span>
                </div>
                <h3 className="text-base font-bold text-white font-mono">{st.title}</h3>
                <p className="text-xs text-slate-300/85 leading-relaxed">{st.desc}</p>
              </div>

              <div className="max-w-[300px]">
                {idx === 0 && <StageArtwork01 />}
                {idx === 1 && <StageArtwork02 />}
                {idx === 2 && <StageArtwork03 />}
                {idx === 3 && <StageArtwork04 />}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
