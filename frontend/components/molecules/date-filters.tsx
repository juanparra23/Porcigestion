"use client";
import { CalendarDays } from "lucide-react";
import { useFarm } from "@/frontend/context/farm-context";
export function DateFilters() {
  const { dateFrom, setDateFrom, dateTo, setDateTo } = useFarm();
  return (
    <div className="date-filters">
      <CalendarDays size={16} />
      <label>
        Desde
        <input
          type="date"
          value={dateFrom}
          onChange={(e) => setDateFrom(e.target.value)}
        />
      </label>
      <label>
        Hasta
        <input
          type="date"
          value={dateTo}
          min={dateFrom}
          onChange={(e) => setDateTo(e.target.value)}
        />
      </label>
      {(dateFrom || dateTo) && (
        <button
          className="text-button"
          onClick={() => {
            setDateFrom("");
            setDateTo("");
          }}
        >
          Limpiar fechas
        </button>
      )}
    </div>
  );
}
