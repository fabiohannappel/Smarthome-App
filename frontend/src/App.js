import React from "react";
import "@/App.css";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { Toaster } from "@/components/ui/sonner";
import { AuthProvider } from "@/context/AuthContext";
import ProtectedRoute from "@/components/ProtectedRoute";
import AppLayout from "@/components/AppLayout";
import Login from "@/pages/Login";
import Register from "@/pages/Register";
import Dashboard from "@/pages/Dashboard";
import Rooms from "@/pages/Rooms";
import Devices from "@/pages/Devices";
import Scenes from "@/pages/Scenes";
import Activity from "@/pages/Activity";
import Integrations from "@/pages/Integrations";
import MapPage from "@/pages/Map";

function App() {
  return (
    <div className="App font-body bg-obsidian text-white min-h-screen">
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route element={<ProtectedRoute><AppLayout /></ProtectedRoute>}>
              <Route path="/" element={<Navigate to="/dashboard" replace />} />
              <Route path="/dashboard" element={<Dashboard />} />
              <Route path="/rooms" element={<Rooms />} />
              <Route path="/devices" element={<Devices />} />
              <Route path="/scenes" element={<Scenes />} />
              <Route path="/activity" element={<Activity />} />
              <Route path="/integrations" element={<Integrations />} />
              <Route path="/map" element={<MapPage />} />
            </Route>
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
      <Toaster theme="dark" position="top-right" />
    </div>
  );
}

export default App;
