import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  Menu,
  X,
  Heart,
  ShoppingCart,
  Home,
  Info,
  ClipboardList,
  Package,
  GraduationCap,
  ChevronLeft,
  ChevronRight,
  User,
  Bell,
  Store,
  Search,
  Images,
  MapPin,
} from "lucide-react";

import { useState, useEffect } from "react";

import useCartStore from "../store/cartStore";
import useWishlistStore from "../store/wishlistStore";
import useNotificationStore from "../store/notificationStore";
import useAuthStore from "../store/authStore";

import logo from "../assets/logo.png";

import ProfileDropdown from "./ProfileDropdown";

export default function UserSidebar({ collapsed, setCollapsed }) {
  const [openForPath, setOpenForPath] = useState(null);
  const [search, setSearch] = useState("");

  const navigate = useNavigate();
  const location = useLocation();
  const open = openForPath === location.pathname;
  const setOpen = (nextOpen) =>
    setOpenForPath(nextOpen ? location.pathname : null);

  const { items: cartItems } = useCartStore();
  const { items: wishlistItems } = useWishlistStore();
  const { getUnreadCount } = useNotificationStore();
  const { isAuthenticated } = useAuthStore();

  const cartCount =
    cartItems?.reduce((total, item) => total + (item.quantity || 1), 0) || 0;

  const wishlistCount = wishlistItems?.length || 0;

  const unreadCount = getUnreadCount();

  // Lock body scroll on mobile sidebar open
  useEffect(() => {
    if (open) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }

    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  const handleMobileSearch = (e) => {
    e.preventDefault();

    const query = search.trim();

    setOpen(false);

    navigate(query ? `/products?q=${encodeURIComponent(query)}` : "/products");
  };

  const navItems = [
    { path: "/", label: "Home", icon: Home },
    { path: "/products", label: "Shop", icon: Store },
    { path: "/academy", label: "Academy", icon: GraduationCap },
    { path: "/about", label: "About", icon: Info },
    { path: "/locations", label: "Locations", icon: MapPin },
    {
      path: "/custom-request",
      label: "Custom Request",
      icon: ClipboardList,
    },
    { path: "/track-order", label: "Track Order", icon: Package },
    { path: "/gallery", label: "Gallery", icon: Images },
  ];

  return (
    <>
      {/* MOBILE TOP BAR */}
      <div className="xl:hidden flex items-center justify-between bg-[#011F5B] text-white px-4 h-16">
        <img src={logo} alt="TimmyLux" className="h-12 w-auto object-contain" />

        <button aria-label="Open navigation menu" onClick={() => setOpen(true)}>
          <Menu size={24} />
        </button>
      </div>

      {/* OVERLAY */}
      {open && (
        <div
          className="fixed inset-0 bg-black/50 z-40 xl:hidden"
          onClick={() => setOpen(false)}
        />
      )}

      {/* SIDEBAR */}
      <aside
        className={`fixed top-0 left-0 h-full bg-[#011F5B] text-white z-50 transform transition-all duration-300
        ${open ? "translate-x-0" : "-translate-x-full"}
        xl:translate-x-0
        ${collapsed ? "xl:w-16" : "xl:w-64"}`}
      >
        <div className="flex h-full flex-col">
          {/* HEADER */}
          <div className="flex items-center justify-between px-4 h-16 border-b border-[#D4AF37]/30">
            {(!collapsed || open) && <img src={logo} alt="TimmyLux" className="h-12 w-auto object-contain" />}

            <div className="flex items-center gap-2">
              <button
                onClick={() => setCollapsed(!collapsed)}
                className="hidden xl:inline-flex p-2 hover:bg-[#D4AF37]/20 rounded transition"
              >
                {collapsed ? (
                  <ChevronRight size={20} />
                ) : (
                  <ChevronLeft size={20} />
                )}
              </button>

              <button
                aria-label="Close navigation menu"
                className="xl:hidden"
                onClick={() => setOpen(false)}
              >
                <X size={22} />
              </button>
            </div>
          </div>

          {/* MOBILE SEARCH */}
          <div className="xl:hidden px-4 py-3 border-b border-white/10">
            <form
              onSubmit={handleMobileSearch}
              className="flex items-center bg-white rounded-lg overflow-hidden"
            >
              <input
                type="text"
                placeholder="Search products..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="flex-1 pl-3 pr-1 py-2 outline-none text-sm text-black placeholder:text-gray-400"
              />

              <button
                type="submit"
                className="bg-[#D4AF37] px-3 py-2 flex items-center justify-center hover:bg-[#c09c2f] transition-colors"
              >
                <Search size={17} className="text-white" />
              </button>
            </form>
          </div>

          {/* MOBILE QUICK ACTIONS */}
          <div className="xl:hidden px-3 py-3 border-b border-white/10 grid grid-cols-3 gap-2">
            {isAuthenticated ? (
              <>
                {/* Notifications */}
                <Link
                  to="/notifications"
                  className="relative flex min-w-0 flex-col items-center gap-1 rounded-lg px-1 py-2 text-[10px] hover:text-[#D4AF37] transition"
                >
                  <Bell size={20} />
                  <span>Notifications</span>
                  {unreadCount > 0 && (
                    <span className="absolute -top-2 -right-2 bg-red-500 text-[10px] px-1.5 min-w-[16px] h-4 flex items-center justify-center rounded-full">
                      {unreadCount}
                    </span>
                  )}
                </Link>

                {/* Wishlist */}
                <Link
                  to="/wishlist"
                  className="relative flex min-w-0 flex-col items-center gap-1 rounded-lg px-1 py-2 text-[10px] hover:text-[#D4AF37] transition"
                >
                  <Heart size={20} />
                  <span>Wishlist</span>
                  {wishlistCount > 0 && (
                    <span className="absolute -top-2 -right-2 bg-[#D4AF37] text-black text-[10px] px-1.5 min-w-[16px] h-4 flex items-center justify-center rounded-full">
                      {wishlistCount}
                    </span>
                  )}
                </Link>

                {/* Cart */}
                <Link
                  to="/cart"
                  className="relative flex min-w-0 flex-col items-center gap-1 rounded-lg px-1 py-2 text-[10px] hover:text-[#D4AF37] transition"
                >
                  <ShoppingCart size={20} />
                  <span>Cart</span>
                  {cartCount > 0 && (
                    <span className="absolute -top-2 -right-2 bg-[#D4AF37] text-black text-[10px] px-1.5 min-w-[16px] h-4 flex items-center justify-center rounded-full">
                      {cartCount}
                    </span>
                  )}
                </Link>
              </>
            ) : (
              <div className="col-span-3 flex w-full items-center justify-end gap-3">
                <Link
                  to="/signin"
                  onClick={() => setOpen(false)}
                  className="text-sm font-medium hover:text-[#D4AF37] transition"
                >
                  Sign In
                </Link>
                <Link
                  to="/signup"
                  onClick={() => setOpen(false)}
                  className="bg-[#D4AF37] text-[#011F5B] px-4 py-1.5 rounded-full text-sm font-semibold hover:bg-[#b8942a] transition"
                >
                  Sign Up
                </Link>
              </div>
            )}
          </div>

          {/* NAV ITEMS */}
          <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-2 pb-4">
            {navItems.map((item) => {
              const Icon = item.icon;

              const isActive = location.pathname === item.path;

              return (
                <Link
                  key={item.path}
                  to={item.path}
                  className={`flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition
                  ${collapsed ? "justify-center" : ""}
                  ${
                    isActive
                      ? "bg-[#D4AF37] text-[#011F5B]"
                      : "hover:bg-[#D4AF37]/20"
                  }`}
                >
                  <Icon size={18} />

                  {(!collapsed || open) && item.label}
                </Link>
              );
            })}
          </nav>

          {/* PROFILE / AUTH FOOTER */}
          <div className="border-t border-[#D4AF37]/30 p-4 flex-shrink-0">
            {isAuthenticated ? (
              <>
                <div className="xl:hidden">
                  <ProfileDropdown />
                </div>
                <div className="hidden xl:block">
                  {!collapsed ? (
                    <ProfileDropdown />
                  ) : (
                    <ProfileDropdown compact />
                  )}
                </div>
              </>
            ) : (
              <Link
                to="/signin"
                onClick={() => setOpen(false)}
                className={`flex items-center justify-center gap-3 w-full py-2.5 bg-[#D4AF37] text-[#011F5B] font-semibold rounded-lg hover:bg-[#b8942a] transition
                ${collapsed ? "px-0" : "px-4"}`}
              >
                <User size={18} />
                {!collapsed && "Sign In"}
              </Link>
            )}
          </div>
        </div>
      </aside>
    </>
  );
}
