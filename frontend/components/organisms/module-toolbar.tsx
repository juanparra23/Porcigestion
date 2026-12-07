"use client";
import { Search, X, Plus, Download, Printer } from "lucide-react";
import { exportCsv } from "@/frontend/services/export-csv";

import { Button } from "@/frontend/components/atoms/button";
import { useFarm } from "@/frontend/context/farm-context";
import { actions } from "@/frontend/config/content";
export function ModuleToolbar() {
  const { view, query, setQuery, canRecord, open, filtered, exportRows } =
    useFarm();
  return (
    <div className="module-toolbar">
      <div className="search-box">
        <Search size={17} />
        <input
          aria-label="Buscar registros"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Buscar en los registros…"
        />
        {query && (
          <button onClick={() => setQuery("")} aria-label="Limpiar búsqueda">
            <X size={14} />
          </button>
        )}
      </div>
      <div className="toolbar-actions">
        {actions[view]
          ?.slice(1)
          .filter(([type]) => canRecord(type))
          .map(([type, label]) => (
            <Button
              key={type}
              variant="outline"
              size="sm"
              onClick={() => open(type)}
            >
              <Plus size={15} />
              {label}
            </Button>
          ))}
        <Button
          variant="outline"
          size="sm"
          onClick={() => exportCsv(filtered(exportRows), view)}
        >
          <Download size={16} />
          Exportar CSV
        </Button>
        <Button
          variant="ghost"
          size="icon"
          aria-label="Imprimir o guardar como PDF"
          onClick={() => window.print()}
        >
          <Printer size={18} />
        </Button>
      </div>
    </div>
  );
}
