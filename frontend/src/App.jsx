import { Navigate, Route, Routes } from "react-router-dom";
import Layout from "./components/Layout";
import { useAuth } from "./context/AuthContext";
import AdminDashboard from "./pages/AdminDashboard";
import AdminDirectory from "./pages/AdminDirectory";
import AdminServiceHistory from "./pages/AdminServiceHistory";
import AIAdvisor from "./pages/AIAdvisor";
import BookService from "./pages/BookService";
import CustomerDashboard from "./pages/CustomerDashboard";
import Home from "./pages/Home";
import Login from "./pages/Login";
import MyGarage from "./pages/MyGarage";
import Register from "./pages/Register";
import ServiceHistory from "./pages/ServiceHistory";

function Guard({ children, adminOnly = false }) {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  if (adminOnly && user.role !== "admin") return <Navigate to="/dashboard" replace />;
  if (!adminOnly && user.role === "admin") return <Navigate to="/admin" replace />;
  return children;
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route
        element={
          <Guard>
            <Layout />
          </Guard>
        }
      >
        <Route path="/dashboard" element={<CustomerDashboard />} />
        <Route path="/garage" element={<MyGarage />} />
        <Route path="/ai" element={<AIAdvisor />} />
        <Route path="/book" element={<BookService />} />
        <Route path="/history" element={<ServiceHistory />} />
      </Route>
      <Route
        element={
          <Guard adminOnly>
            <Layout />
          </Guard>
        }
      >
        <Route path="/admin" element={<AdminDashboard />} />
        <Route path="/admin/directory" element={<AdminDirectory />} />
        <Route path="/admin/user/:userId/history" element={<AdminServiceHistory />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
