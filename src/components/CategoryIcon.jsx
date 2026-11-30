import {
  Briefcase,
  Laptop,
  PiggyBank,
  Utensils,
  ShoppingCart,
  Car,
  ShoppingBag,
  Home,
  Zap,
  HeartPulse,
  Film,
  GraduationCap,
  Wallet,
  Plane,
  Gift,
  Smartphone,
  Wifi,
  Fuel,
  Coffee,
  Dumbbell,
  Baby,
  PawPrint,
  Shirt,
  Landmark,
  TrendingUp,
  Receipt,
  Bus,
  Gamepad2,
  Target,
  Shield,
} from "lucide-react";

// Icons the user can pick for a category or goal. Stored by name.
export const ICONS = {
  Wallet,
  Briefcase,
  Laptop,
  PiggyBank,
  TrendingUp,
  Landmark,
  Utensils,
  Coffee,
  ShoppingCart,
  ShoppingBag,
  Shirt,
  Car,
  Bus,
  Fuel,
  Plane,
  Home,
  Zap,
  Wifi,
  Smartphone,
  Receipt,
  HeartPulse,
  Dumbbell,
  Shield,
  Film,
  Gamepad2,
  GraduationCap,
  Baby,
  PawPrint,
  Gift,
  Target,
};

// Older transactions from the first version of the dashboard used these names.
const LEGACY = { Transportation: "Car", Utilities: "Zap", Healthcare: "HeartPulse", Salary: "Briefcase", Rent: "Home" };

export default function CategoryIcon({ category, categoryByName = {}, size = 18 }) {
  const c = categoryByName[category];
  const Icon = ICONS[c?.icon] || ICONS[LEGACY[category]] || Wallet;
  const color = c?.color;
  return (
    <div
      className="transaction-icon"
      style={color ? { color, background: `${color}22` } : undefined}
    >
      <Icon size={size} />
    </div>
  );
}

export function IconByName({ name, size = 18 }) {
  const Icon = ICONS[name] || Wallet;
  return <Icon size={size} />;
}
