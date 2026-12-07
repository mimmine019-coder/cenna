import { Link } from "react-router-dom";
import { Compass } from "lucide-react";
import { buttonClass } from "../components/ui";

export default function NotFound() {
  return (
    <div className="glass mx-auto mt-10 max-w-md rounded-2xl p-10 text-center">
      <Compass className="mx-auto mb-4 text-neon" size={40} />
      <h1 className="text-2xl font-extrabold text-white">404</h1>
      <p className="mt-2 text-sm text-slate-400">Trang bạn tìm không tồn tại hoặc đã được chuyển đi.</p>
      <Link to="/" className={buttonClass("primary", "md", "mt-6")}>
        Về trang chủ
      </Link>
    </div>
  );
}
