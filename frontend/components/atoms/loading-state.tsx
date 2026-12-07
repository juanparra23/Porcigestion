import { LoaderCircle } from "lucide-react";
export function LoadingState({
  message = "Cargando PorciGestión…",
}: {
  message?: string;
}) {
  return (
    <div className="loading-state">
      <LoaderCircle className="spin" size={24} />
      {message}
    </div>
  );
}
