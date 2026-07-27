'use client';

import { useEffect } from 'react';
import { motion } from 'framer-motion';
import { Coffee, ArrowRight, Users, BarChart3, ShoppingBag } from 'lucide-react';
import Link from 'next/link';

export default function HomePage() {
  const features = [
    {
      icon: <BarChart3 className="w-6 h-6" />,
      title: 'Owner Dashboard',
      description: 'Real-time analytics, revenue charts, and business insights',
      href: '/owner',
      color: 'from-purple-500 to-pink-600',
    },
    {
      icon: <ShoppingBag className="w-6 h-6" />,
      title: 'POS Terminal',
      description: 'Fast checkout with multiple payment methods',
      href: '/cashier',
      color: 'from-green-500 to-emerald-600',
    },
    {
      icon: <Users className="w-6 h-6" />,
      title: 'Table Management',
      description: 'Visual table layout and order tracking',
      href: '/waiter',
      color: 'from-blue-500 to-cyan-600',
    },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-primary/5">
      <div className="max-w-6xl mx-auto px-6 py-20">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-16"
        >
          <div className="inline-flex items-center gap-3 px-4 py-2 rounded-full bg-primary/10 text-primary mb-6">
            <Coffee className="w-5 h-5" />
            <span className="font-medium">CafePOS System</span>
          </div>
          <h1 className="text-5xl md:text-6xl font-bold mb-6">
            Modern Cafe
            <br />
            <span className="text-primary">Management System</span>
          </h1>
          <p className="text-xl text-muted-foreground max-w-2xl mx-auto mb-8">
            A complete point-of-sale and management solution for your cafe.
            Complete point-of-sale and management solution.
          </p>
          <div className="flex items-center justify-center gap-4">
            <Link
              href="/owner"
              className="flex items-center gap-2 px-6 py-3 bg-primary text-primary-foreground rounded-xl font-semibold hover:bg-primary/90 transition-colors"
            >
              Get Started
              <ArrowRight className="w-5 h-5" />
            </Link>
            <a
              href="#features"
              className="flex items-center gap-2 px-6 py-3 bg-secondary rounded-xl font-semibold hover:bg-secondary/80 transition-colors"
            >
              Learn More
            </a>
          </div>
        </motion.div>

        <div id="features" className="grid md:grid-cols-3 gap-6 mb-16">
          {features.map((feature, index) => (
            <motion.div
              key={feature.title}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1 }}
            >
              <Link
                href={feature.href}
                className="block p-6 rounded-2xl bg-card border border-border card-hover"
              >
                <div className={`inline-flex p-3 rounded-xl bg-gradient-to-br ${feature.color} text-white mb-4`}>
                  {feature.icon}
                </div>
                <h3 className="text-xl font-semibold mb-2">{feature.title}</h3>
                <p className="text-muted-foreground">{feature.description}</p>
              </Link>
            </motion.div>
          ))}
        </div>

        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.4 }}
          className="text-center p-8 rounded-2xl bg-card border border-border"
        >
          <h2 className="text-2xl font-bold mb-4">6 Integrated Roles</h2>
          <div className="flex flex-wrap justify-center gap-4">
            {[
              { name: 'Owner', color: 'bg-purple-500' },
              { name: 'Cashier', color: 'bg-green-500' },
              { name: 'Waiter', color: 'bg-blue-500' },
              { name: 'Kitchen', color: 'bg-orange-500' },
              { name: 'Inventory', color: 'bg-cyan-500' },
              { name: 'Customer', color: 'bg-pink-500' },
            ].map((role) => (
              <div key={role.name} className="flex items-center gap-2 px-4 py-2 rounded-full bg-secondary">
                <span className={`w-2 h-2 rounded-full ${role.color}`} />
                <span className="font-medium">{role.name}</span>
              </div>
            ))}
          </div>
        </motion.div>
      </div>
    </div>
  );
}
