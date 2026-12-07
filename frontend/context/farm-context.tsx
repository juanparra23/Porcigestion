"use client";
import { createContext, useContext, type ReactNode } from "react";
import { useWorkspaceController } from "@/frontend/features/workspace/hooks/use-workspace-controller";

export type FarmState = ReturnType<typeof useWorkspaceController>;
export const FarmContext = createContext<FarmState | null>(null);

export function FarmProvider({ children }: { children: ReactNode }) {
  const state = useWorkspaceController();
  return <FarmContext.Provider value={state}>{children}</FarmContext.Provider>;
}

export function useFarm(): FarmState {
  const state = useContext(FarmContext);
  if (!state) throw new Error("La pantalla debe estar dentro de FarmProvider.");
  return state;
}
