import { LoaderCircle } from "lucide-react";
import "./PageLoader.css";

export default function PageLoader() {
  return (
    <div
      className="page-loader"
      role="status"
      aria-label="Memuat halaman"
    >
      <LoaderCircle size={32} className="animate-spin" />
      <span>Preparing your learning space...</span>
    </div>
  );
}