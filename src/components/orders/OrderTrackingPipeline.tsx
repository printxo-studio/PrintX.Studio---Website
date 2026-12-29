"use client";

import React, { useState } from "react";
import {
  CheckCircle2,
  Truck,
  Package,
  Layers,
  ChevronDown,
  ChevronUp,
  ExternalLink,
} from "lucide-react";

interface OrderTrackingPipelineProps {
  order: any;
  shipment?: any;
}

export default function OrderTrackingPipeline({ order, shipment }: OrderTrackingPipelineProps) {
  const [showFlowchart, setShowFlowchart] = useState(false);

  const isDelivered =
    order.overallStatus === "COMPLETED" ||
    order.shippingStatus === "DELIVERED" ||
    shipment?.status === "DELIVERED";

  const isShipped =
    isDelivered ||
    order.shippingStatus === "SHIPPED" ||
    shipment?.status === "SHIPPED" ||
    shipment?.status === "IN_TRANSIT";

  const isPrinted =
    isShipped ||
    order.productionStatus === "COMPLETED" ||
    order.productionStatus === "IN_PROGRESS";

  let currentStageIndex = 0;
  if (isDelivered) currentStageIndex = 3;
  else if (isShipped) currentStageIndex = 2;
  else if (isPrinted) currentStageIndex = 1;
  else currentStageIndex = 0;

  const stages = [
    {
      id: "confirmed",
      label: "Confirmed",
      desc: "Queued for print",
      icon: CheckCircle2,
      done: true,
      active: currentStageIndex === 0,
    },
    {
      id: "farm",
      label: "Printing",
      desc: "Slicing & extrusion",
      icon: Layers,
      done: currentStageIndex >= 1,
      active: currentStageIndex === 1,
    },
    {
      id: "shipped",
      label: "Shipped",
      desc: shipment?.courierName || "In transit",
      icon: Truck,
      done: currentStageIndex >= 2,
      active: currentStageIndex === 2,
    },
    {
      id: "delivered",
      label: "Delivered",
      desc: "Quality verified",
      icon: Package,
      done: currentStageIndex >= 3,
      active: currentStageIndex === 3,
    },
  ];

  const progressPercent = (currentStageIndex / 3) * 100;

  return (
    <div className="space-y-3 pt-3 border-t border-[var(--border-subtle)]">
      <div className="p-4 sm:p-5 rounded-[18px] bg-[var(--bg-canvas)] space-y-4">
        <div className="relative">
          <div className="absolute top-5 left-8 right-8 h-1 bg-[var(--border-subtle)] rounded-full">
            <div
              className="h-full bg-[var(--accent)] transition-all duration-700 rounded-full"
              style={{ width: `${progressPercent}%` }}
            />
          </div>

          <div className="relative grid grid-cols-4 gap-2">
            {stages.map((st) => {
              const Icon = st.icon;
              return (
                <div key={st.id} className="flex flex-col items-center text-center">
                  <div
                    className={`w-10 h-10 rounded-full flex items-center justify-center z-10 border transition-colors ${
                      st.active
                        ? "bg-[var(--accent)] text-white border-[var(--accent)]"
                        : st.done
                        ? "bg-[var(--ink)] text-[var(--bg-surface)] border-[var(--ink)]"
                        : "bg-[var(--bg-surface)] text-[var(--ink-muted)] border-[var(--border-subtle)]"
                    }`}
                  >
                    <Icon className="w-4 h-4" strokeWidth={1.75} />
                  </div>
                  <p
                    className={`text-xs font-semibold mt-2 ${
                      st.done || st.active ? "text-[var(--ink)]" : "text-[var(--ink-muted)]"
                    }`}
                  >
                    {st.label}
                  </p>
                  <p className="text-[11px] text-[var(--ink-muted)] hidden sm:block truncate max-w-[110px]">
                    {st.desc}
                  </p>
                </div>
              );
            })}
          </div>
        </div>

        <div className="pt-3 border-t border-[var(--border-subtle)] flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="text-[var(--ink-muted)]">
            Status:{" "}
            <strong className="text-[var(--ink)]">
              {isDelivered
                ? "Delivered"
                : isShipped
                ? `In transit (${shipment?.courierName || "Express"})`
                : isPrinted
                ? "Printing in farm"
                : "Confirmed & queued"}
            </strong>
          </span>

          <button
            type="button"
            onClick={() => setShowFlowchart(!showFlowchart)}
            className="min-h-[44px] px-3 rounded-full bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[var(--ink)] font-semibold flex items-center gap-1 hover:border-[var(--border-strong)] transition-colors"
          >
            <span>{showFlowchart ? "Hide details" : "Logistics details"}</span>
            {showFlowchart ? (
              <ChevronUp className="w-3.5 h-3.5" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5" />
            )}
          </button>
        </div>
      </div>

      {showFlowchart && (
        <div className="p-4 rounded-[18px] bg-[var(--bg-surface)] border border-[var(--border-subtle)] space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-5 gap-2.5 text-xs">
            {[
              { step: "01", title: "Order placed", status: "Done", active: true },
              {
                step: "02",
                title: "Slicing & print",
                status: currentStageIndex >= 1 ? "Done" : "Queued",
                active: currentStageIndex >= 1,
              },
              {
                step: "03",
                title: "Quality check",
                status: currentStageIndex >= 2 ? "Done" : "Pending",
                active: currentStageIndex >= 2,
              },
              {
                step: "04",
                title: "Dispatch",
                status: isShipped ? "Active" : "Pending",
                active: isShipped,
              },
              {
                step: "05",
                title: "Delivered",
                status: isDelivered ? "Done" : "Destination",
                active: isDelivered,
              },
            ].map((node) => (
              <div
                key={node.step}
                className="p-3 rounded-[14px] bg-[var(--bg-canvas)] space-y-1"
              >
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold text-[var(--ink-muted)]">
                    {node.step}
                  </span>
                  <span
                    className={`text-[10px] px-2 py-0.5 rounded-full font-semibold ${
                      node.active
                        ? "bg-[var(--accent)] text-white"
                        : "bg-[var(--bg-surface)] text-[var(--ink-muted)]"
                    }`}
                  >
                    {node.status}
                  </span>
                </div>
                <p className="font-semibold text-[var(--ink)]">{node.title}</p>
              </div>
            ))}
          </div>

          {shipment && (
            <div className="p-3 rounded-[14px] bg-[var(--bg-canvas)] flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-3 flex-wrap">
                <span>
                  Courier: <strong>{shipment.courierName || "Express"}</strong>
                </span>
                {shipment.trackingNumber && (
                  <span>
                    AWB: <strong className="font-mono">{shipment.trackingNumber}</strong>
                  </span>
                )}
              </div>
              {shipment.trackingUrl && (
                <a
                  href={shipment.trackingUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="font-semibold text-[var(--ink)] underline flex items-center gap-1"
                >
                  <span>Track consignment</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
