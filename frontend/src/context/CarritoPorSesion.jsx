import { useAuth } from "./useAuth";
import { CartProvider } from "./CartContext";
import { CarritoAutenticado } from "./CarritoAutenticado";

export function CarritoPorSesion({ children }) {
  const { usuario, token, isAuthenticated, authHabilitada } =
    useAuth();

  if (authHabilitada && isAuthenticated && usuario && token) {
    return (
      <CarritoAutenticado key={usuario.id}>
        {children}
      </CarritoAutenticado>
    );
  }

  return (
    <CartProvider>
      {children}
    </CartProvider>
  );
}
