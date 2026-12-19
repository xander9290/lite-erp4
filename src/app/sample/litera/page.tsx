import { Suspense } from "react";
import LiteraPreview from "./LiteraPreview";

export default function LiteraPage() {
  return <Suspense fallback={<p className="p-6">Cargando propuesta visual…</p>}><LiteraPreview /></Suspense>;
}
