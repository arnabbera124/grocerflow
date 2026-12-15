import { BrowserRouter, Navigate, Route, Routes, useLocation } from "react-router-dom";
import type { ReactNode } from "react";
import { AuthProvider, useAuth } from "./context/AuthContext";
import { CartProvider } from "./context/CartContext";
import ProtectedRoute from "./components/ProtectedRoute";
import OpsLayout from "./components/OpsLayout";
import Storefront from "./pages/Storefront";
import AuthPage from "./pages/AuthPage";
import CartPage from "./pages/CartPage";
import CheckoutPage from "./pages/CheckoutPage";
import AccountPage from "./pages/AccountPage";
import ChangePasswordPage from "./pages/ChangePasswordPage";
import OpsDashboardPage from "./pages/OpsDashboardPage";
import OpsProductsPage from "./pages/OpsProductsPage";
import OpsInventoryPage from "./pages/OpsInventoryPage";
import OpsOrdersPage from "./pages/OpsOrdersPage";
import OpsTeamPage from "./pages/OpsTeamPage";
import type { Role } from "./types";

const STAFF: Role[] = ["super_admin", "admin", "distributor", "warehouse", "support"];

function RoleGate({ roles, children }: { roles: Role[]; children: ReactNode }) {
  const { user } = useAuth();
  return user && roles.includes(user.role) ? children : <Navigate to="/ops" replace/>;
}

function LegacyAdminRedirect() {
  const location = useLocation();
  const suffix = location.pathname.replace(/^\/admin/, "");
  return <Navigate to={`/ops${suffix}${location.search}${location.hash}`} replace/>;
}

function AppRoutes() {
  return <Routes>
    <Route path="/" element={<Storefront/>}/>
    <Route path="/login" element={<AuthPage mode="login"/>}/>
    <Route path="/register" element={<AuthPage mode="register"/>}/>
    <Route path="/cart" element={<CartPage/>}/>
    <Route element={<ProtectedRoute/>}>
      <Route path="/change-password" element={<ChangePasswordPage/>}/>
    </Route>
    <Route element={<ProtectedRoute roles={["customer"]}/> }>
      <Route path="/account" element={<AccountPage/>}/>
      <Route path="/checkout" element={<CheckoutPage/>}/>
    </Route>
    <Route path="/admin/*" element={<LegacyAdminRedirect/>}/>
    <Route element={<ProtectedRoute roles={STAFF}/> }>
      <Route path="/ops" element={<OpsLayout/>}>
        <Route index element={<OpsDashboardPage/>}/>
        <Route path="products" element={<RoleGate roles={["super_admin", "admin"]}><OpsProductsPage/></RoleGate>}/>
        <Route path="inventory" element={<RoleGate roles={["super_admin", "admin", "warehouse"]}><OpsInventoryPage/></RoleGate>}/>
        <Route path="orders" element={<OpsOrdersPage/>}/>
        <Route path="team" element={<RoleGate roles={["super_admin", "admin"]}><OpsTeamPage/></RoleGate>}/>
        <Route path="*" element={<Navigate to="/ops" replace/>}/>
      </Route>
    </Route>
    <Route path="*" element={<main className="not-found"><span className="eyebrow">404 / NOT ON THIS SHELF</span><h1>We couldn't find that page.</h1><a className="button button-dark" href="/">Back to GrocerFlow</a></main>}/>
  </Routes>;
}

export default function App() {
  return <BrowserRouter><AuthProvider><CartProvider><AppRoutes/></CartProvider></AuthProvider></BrowserRouter>;
}
