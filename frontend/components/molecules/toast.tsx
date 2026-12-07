"use client";
import { X, Check } from "lucide-react";
import { useFarm } from "@/frontend/context/farm-context";
export function Toast() {
  const { toast, setToast } = useFarm();
  return (
    <div className="toast" role="status">
      <Check size={18} />
      {toast}
      <button onClick={() => setToast("")} aria-label="Cerrar aviso">
        <X size={16} />
      </button>
    </div>
  );
}
