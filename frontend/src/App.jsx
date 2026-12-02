import { Routes, Route } from "react-router-dom";

import Layout from "./components/Layout";
import ScrollControls from "./components/ScrollControls";
import ProtectedRoute from "./components/ProtectedRoute";

import Home from "./pages/Home";
import Productos from "./pages/Productos";
import DetalleProducto from "./pages/DetalleProducto";
import Carrito from "./pages/Carrito";
import Checkout from "./pages/Checkout";
import CheckoutAutenticado from "./pages/CheckoutAutenticado";
import { useCart } from "./context/useCart";
import ConfirmacionPedido from "./pages/ConfirmacionPedido";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Admin from "./pages/Admin";
import MisPedidos from "./pages/MisPedidos";
import AdminPedidos from "./pages/AdminPedidos";
import AdminProductos from "./pages/AdminProductos";
import AccesoDenegado from "./pages/AccesoDenegado";

function App() {
  const { carritoAutenticado } = useCart();
  return (
    <>
      <Routes>
        <Route element={<Layout />}>
          <Route path="/" element={<Home />} />
          <Route path="/productos" element={<Productos />} />
          <Route path="/productos/:id" element={<DetalleProducto />} />
          <Route path="/carrito" element={<Carrito />} />
          <Route path="/checkout" element={carritoAutenticado ? <CheckoutAutenticado /> : <Checkout />} />
          <Route
            path="/confirmacion"
            element={<ConfirmacionPedido />}
          />
          <Route path="/login" element={<Login />} />
          <Route
            path="/mis-pedidos"
            element={
              <ProtectedRoute rol="customer">
                <MisPedidos />
              </ProtectedRoute>
            }
          />
          <Route path="/registro" element={<Register />} />
          <Route
            path="/acceso-denegado"
            element={<AccesoDenegado />}
          />
          <Route
            path="/admin"
            element={
              <ProtectedRoute rol="admin">
                <Admin />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/productos"
            element={
              <ProtectedRoute rol="admin">
                <AdminProductos />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/pedidos"
            element={
              <ProtectedRoute rol="admin">
                <AdminPedidos />
              </ProtectedRoute>
            }
          />
          <Route
            path="*"
            element={<h2>Página no encontrada</h2>}
          />
        </Route>
      </Routes>

      <ScrollControls />
    </>
  );
}

export default App;
