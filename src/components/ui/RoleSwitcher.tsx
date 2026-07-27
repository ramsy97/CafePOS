'use client';

import { motion } from 'framer-motion';
import {
  LayoutDashboard,
  ShoppingCart,
  Users,
  ChefHat,
  Package,
  ShoppingBag,
  X,
} from 'lucide-react';
import { useAppStore } from '@/lib/store';
import { cn } from '@/lib/utils';
import type { Role } from '@/types';

const roles: { role: Role; label: string; icon: React.ReactNode; color: string; description: string }[] = [
  { role: 'OWNER', label: 'Owner', icon: <LayoutDashboard className="w-5 h-5 md:w-6 md:h-6" />, color: 'bg-purple-500', description: 'Dashboard & Analytics' },
  { role: 'CASHIER', label: 'Cashier', icon: <ShoppingCart className="w-5 h-5 md:w-6 md:h-6" />, color: 'bg-green-500', description: 'POS Terminal' },
  { role: 'WAITER', label: 'Waiter', icon: <Users className="w-5 h-5 md:w-6 md:h-6" />, color: 'bg-blue-500', description: 'Tables & Orders' },
  { role: 'KITCHEN', label: 'Kitchen', icon: <ChefHat className="w-5 h-5 md:w-6 md:h-6" />, color: 'bg-orange-500', description: 'Kitchen Display' },
  { role: 'INVENTORY', label: 'Inventory', icon: <Package className="w-5 h-5 md:w-6 md:h-6" />, color: 'bg-cyan-500', description: 'Stock Management' },
  { role: 'CUSTOMER', label: 'Customer', icon: <ShoppingBag className="w-5 h-5 md:w-6 md:h-6" />, color: 'bg-pink-500', description: 'QR Menu' },
];

interface RoleSwitcherProps {
  onClose: () => void;
}

export function RoleSwitcher({ onClose }: RoleSwitcherProps) {
  const { activeRole, setActiveRole } = useAppStore();

  const handleRoleSelect = (role: Role) => {
    setActiveRole(role);
    const roleRoutes: Record<Role, string> = {
      OWNER: '/owner',
      CASHIER: '/cashier',
      WAITER: '/waiter',
      KITCHEN: '/kitchen',
      INVENTORY: '/inventory',
      CUSTOMER: '/customer',
    };
    window.location.href = roleRoutes[role];
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4"
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.9, opacity: 0 }}
        className="w-full max-w-lg p-4 md:p-6 bg-card rounded-2xl shadow-2xl border border-border"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-4 md:mb-6">
          <div>
            <h2 className="text-lg md:text-xl font-bold">Quick Role Switch</h2>
            <p className="text-xs md:text-sm text-muted-foreground">
              Select a role to switch perspectives
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-lg hover:bg-secondary"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2 md:gap-3">
          {roles.map(({ role, label, icon, color, description }) => (
            <button
              key={role}
              onClick={() => handleRoleSelect(role)}
              className={cn(
                'flex items-center gap-3 md:gap-4 p-3 md:p-4 rounded-xl border-2 transition-all',
                activeRole === role
                  ? 'border-primary bg-primary/5'
                  : 'border-border hover:border-primary/50 hover:bg-secondary/50'
              )}
            >
              <div className={cn('p-2 md:p-3 rounded-xl text-white shrink-0', color)}>
                {icon}
              </div>
              <div className="text-left min-w-0">
                <p className="font-semibold text-sm md:text-base">{label}</p>
                <p className="text-[10px] md:text-xs text-muted-foreground truncate">{description}</p>
              </div>
            </button>
          ))}
        </div>
      </motion.div>
    </motion.div>
  );
}
