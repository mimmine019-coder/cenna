import { Routes, Route } from "react-router-dom";
import AppShell from "./components/AppShell";
import { ProtectedRoute } from "./components/ProtectedRoute";
import Landing from "./pages/Landing";
import { Login, Register, ForgotPassword, ResetPassword } from "./pages/AuthPages";
import PublicProfile from "./pages/PublicProfile";
import Dashboard from "./pages/Dashboard";
import Editor from "./pages/Editor";
import Decorations from "./pages/Decorations";
import Badges from "./pages/Badges";
import Banners from "./pages/Banners";
import MusicPage from "./pages/MusicPage";
import WidgetsPage from "./pages/WidgetsPage";
import Templates from "./pages/Templates";
import ImageHost from "./pages/ImageHost";
import Analytics from "./pages/Analytics";
import SettingsPage from "./pages/SettingsPage";
import Admin from "./pages/Admin";
import NotFound from "./pages/NotFound";

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/forgot-password" element={<ForgotPassword />} />
      <Route path="/reset-password" element={<ResetPassword />} />
      <Route path="/u/:username" element={<PublicProfile />} />

      <Route
        path="/dashboard"
        element={
          <ProtectedRoute>
            <AppShell />
          </ProtectedRoute>
        }
      >
        <Route index element={<Dashboard />} />
        <Route path="editor" element={<Editor />} />
        <Route path="decorations" element={<Decorations />} />
        <Route path="badges" element={<Badges />} />
        <Route path="banners" element={<Banners />} />
        <Route path="music" element={<MusicPage />} />
        <Route path="widgets" element={<WidgetsPage />} />
        <Route path="templates" element={<Templates />} />
        <Route path="images" element={<ImageHost />} />
        <Route path="analytics" element={<Analytics />} />
        <Route path="settings" element={<SettingsPage />} />
      </Route>

      <Route
        path="/admin"
        element={
          <ProtectedRoute admin>
            <AppShell />
          </ProtectedRoute>
        }
      >
        <Route index element={<Admin />} />
      </Route>

      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}
