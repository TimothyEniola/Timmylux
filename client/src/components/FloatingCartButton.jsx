import { Link } from "react-router-dom";
import { ShoppingCart } from "lucide-react";
import useCartStore from "../store/cartStore";

export default function FloatingCartButton() {
  const items = useCartStore((state) => state.items);
  const itemCount = items.reduce((total, item) => total + (item.quantity || 1), 0);

  if (itemCount === 0) return null;

  return (
    <Link
      to="/cart"
      aria-label={`Open cart, ${itemCount} ${itemCount === 1 ? "item" : "items"}`}
      className="fixed bottom-6 right-5 z-30 flex h-14 w-14 items-center justify-center rounded-full bg-[#011F5B] text-white shadow-xl ring-2 ring-white transition hover:scale-105 hover:bg-[#0e2c5b] sm:bottom-8 sm:right-8"
    >
      <ShoppingCart size={23} aria-hidden="true" />
      <span className="absolute -right-1 -top-1 flex h-6 min-w-6 items-center justify-center rounded-full bg-red-600 px-1 text-xs font-bold text-white ring-2 ring-white">
        {itemCount}
      </span>
    </Link>
  );
}
