"use client";
import { SlidersHorizontal, TrendingUp } from "lucide-react";
export function MetricCard({
  title,
  value,
  unit,
  icon,
  foot,
  tone,
}: {
  title: string;
  value: string;
  unit?: string;
  icon: React.ReactNode;
  foot: string;
  tone: string;
}) {
  return (
    <article className={`stat-card stat-${tone}`}>
      <div className="stat-top">
        <span>{title}</span>
        <span className="stat-icon">{icon}</span>
      </div>
      <div className="stat-value">
        {value}
        <small>{unit}</small>
      </div>
      <div className="stat-foot">
        {tone === "green" ? (
          <TrendingUp size={14} />
        ) : (
          <SlidersHorizontal size={13} />
        )}
        {foot}
      </div>
    </article>
  );
}
