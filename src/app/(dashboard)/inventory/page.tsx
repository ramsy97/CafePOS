'use client';

import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
  Package,
  AlertTriangle,
  Plus,
  TrendingUp,
  ArrowUpDown,
  X,
} from 'lucide-react';
import { useAppStore } from '@/lib/store';
import { formatCurrency, formatDate } from '@/lib/utils';
import type { StockMovementType } from '@/types';

export default function InventoryPage() {
  const {
    ingredients,
    recipes,
    products,
    stockMovements,
    addMovementAndUpdateStock,
    getLowStockIngredients,
  } = useAppStore();

  const [activeTab, setActiveTab] = useState<'stock' | 'recipes' | 'movements'>('stock');
  const [showAddMovement, setShowAddMovement] = useState(false);
  const [selectedIngredient, setSelectedIngredient] = useState<string>('');
  const [movementType, setMovementType] = useState<StockMovementType>('IN');
  const [movementQuantity, setMovementQuantity] = useState('');
  const [movementNotes, setMovementNotes] = useState('');

  const lowStockIngredients = getLowStockIngredients();

  const getIngredientRecipes = (productId: string) => {
    return recipes
      .filter((r) => r.productId === productId)
      .map((r) => ({
        ...r,
        product: products.find((p) => p.id === r.productId),
        ingredient: ingredients.find((i) => i.id === r.ingredientId),
      }));
  };

  const handleAddMovement = () => {
    if (!selectedIngredient || !movementQuantity) return;

    const ingredient = ingredients.find((i) => i.id === selectedIngredient);
    if (!ingredient) return;

    const quantity = parseFloat(movementQuantity);
    if (isNaN(quantity) || quantity <= 0) return;

    const adjustedQuantity = movementType === 'IN' ? quantity : -quantity;

    addMovementAndUpdateStock(selectedIngredient, ingredient.stock + adjustedQuantity, {
      ingredientId: selectedIngredient,
      type: movementType,
      quantity: adjustedQuantity,
      notes: movementNotes,
    });

    setShowAddMovement(false);
    setSelectedIngredient('');
    setMovementQuantity('');
    setMovementNotes('');
  };

  useEffect(() => {
    if (!showAddMovement) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowAddMovement(false);
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [showAddMovement]);

  return (
    <div className="space-y-4 md:space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold">Inventory</h1>
          <p className="text-sm md:text-base text-muted-foreground">Manage raw materials and recipes</p>
        </div>
        <button
          onClick={() => setShowAddMovement(true)}
          className="flex items-center gap-2 px-3 md:px-4 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 text-sm"
        >
          <Plus className="w-4 h-4" />
          Add Movement
        </button>
      </div>

      {lowStockIngredients.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="p-3 md:p-4 rounded-xl bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800"
        >
          <div className="flex items-center gap-2 mb-2">
            <AlertTriangle className="w-4 h-4 md:w-5 md:h-5 text-red-600" />
            <span className="font-semibold text-red-600 text-sm md:text-base">Low Stock Alert</span>
          </div>
          <div className="flex flex-wrap gap-2">
            {lowStockIngredients.map((ing) => (
              <span
                key={ing.id}
                className="px-2 md:px-3 py-1 bg-red-100 dark:bg-red-900/50 text-red-700 dark:text-red-300 rounded-full text-xs"
              >
                {ing.name}: {ing.stock} {ing.unit}
              </span>
            ))}
          </div>
        </motion.div>
      )}

      <div className="flex gap-2 overflow-x-auto pb-2">
        {[
          { key: 'stock' as const, label: 'Stock', icon: <Package className="w-4 h-4" /> },
          { key: 'recipes' as const, label: 'Recipes', icon: <ArrowUpDown className="w-4 h-4" /> },
          { key: 'movements' as const, label: 'Movements', icon: <TrendingUp className="w-4 h-4" /> },
        ].map(({ key, label, icon }) => (
          <button
            key={key}
            onClick={() => setActiveTab(key)}
            className={`flex items-center gap-2 px-3 md:px-4 py-2 rounded-lg font-medium text-sm whitespace-nowrap transition-colors ${
              activeTab === key
                ? 'bg-primary text-primary-foreground'
                : 'bg-secondary hover:bg-secondary/80'
            }`}
          >
            {icon}
            {label}
          </button>
        ))}
      </div>

      {activeTab === 'stock' && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="rounded-2xl bg-card border border-border overflow-hidden"
        >
          <div className="overflow-x-auto">
            <table className="w-full min-w-[600px]">
              <thead>
                <tr className="bg-secondary/50">
                  <th className="text-left py-3 px-4 font-medium text-muted-foreground text-sm">Name</th>
                  <th className="text-left py-3 px-4 font-medium text-muted-foreground text-sm">Unit</th>
                  <th className="text-left py-3 px-4 font-medium text-muted-foreground text-sm">Stock</th>
                  <th className="text-left py-3 px-4 font-medium text-muted-foreground text-sm hidden sm:table-cell">Min. Stock</th>
                  <th className="text-left py-3 px-4 font-medium text-muted-foreground text-sm">Status</th>
                  <th className="text-left py-3 px-4 font-medium text-muted-foreground text-sm hidden md:table-cell">Cost/Unit</th>
                </tr>
              </thead>
              <tbody>
                {ingredients.map((ingredient) => {
                  const isLow = ingredient.stock <= ingredient.minimumStock;
                  const percentage = Math.min(
                    100,
                    (ingredient.stock / (ingredient.minimumStock * 3 || 1)) * 100
                  );
                  return (
                    <tr key={ingredient.id} className="border-t border-border">
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2 md:gap-3">
                          <div className={`p-1.5 md:p-2 rounded-lg ${isLow ? 'bg-red-100' : 'bg-green-100'} shrink-0`}>
                            <Package
                              className={`w-3.5 h-3.5 md:w-4 md:h-4 ${isLow ? 'text-red-600' : 'text-green-600'}`}
                            />
                          </div>
                          <span className="font-medium text-sm truncate">{ingredient.name}</span>
                        </div>
                      </td>
                      <td className="py-3 px-4 text-muted-foreground text-sm">{ingredient.unit}</td>
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2">
                          <div className="w-16 md:w-24 h-1.5 md:h-2 bg-secondary rounded-full overflow-hidden">
                            <div
                              className={`h-full rounded-full ${
                                isLow ? 'bg-red-500' : 'bg-green-500'
                              }`}
                              style={{ width: `${percentage}%` }}
                            />
                          </div>
                          <span className="font-medium text-sm whitespace-nowrap">
                            {ingredient.stock}
                          </span>
                        </div>
                      </td>
                      <td className="py-3 px-4 text-muted-foreground text-sm hidden sm:table-cell">
                        {ingredient.minimumStock} {ingredient.unit}
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className={`px-2 py-1 rounded-md text-xs font-medium ${
                            isLow
                              ? 'bg-red-100 text-red-700 dark:bg-red-900/50 dark:text-red-300'
                              : 'bg-green-100 text-green-700 dark:bg-green-900/50 dark:text-green-300'
                          }`}
                        >
                          {isLow ? 'Low' : 'OK'}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-muted-foreground text-sm hidden md:table-cell">
                        {formatCurrency(ingredient.costPerUnit)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </motion.div>
      )}

      {activeTab === 'recipes' && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 md:gap-4"
        >
          {products.map((product) => {
            const productRecipes = getIngredientRecipes(product.id);
            return (
              <div
                key={product.id}
                className="p-4 md:p-5 rounded-2xl bg-card border border-border"
              >
                <div className="flex items-center gap-3 mb-3 md:mb-4">
                  <div className="w-9 h-9 md:w-10 md:h-10 rounded-xl bg-primary/10 flex items-center justify-center text-lg md:text-xl shrink-0">
                    {product.name.charAt(0)}
                  </div>
                  <div className="min-w-0">
                    <h3 className="font-semibold text-sm md:text-base truncate">{product.name}</h3>
                    <p className="text-xs md:text-sm text-muted-foreground">
                      {formatCurrency(product.price)}
                    </p>
                  </div>
                </div>

                <div className="space-y-2">
                  {productRecipes.length === 0 ? (
                    <p className="text-xs md:text-sm text-muted-foreground italic">
                      No recipes configured
                    </p>
                  ) : (
                    productRecipes.map((recipe) => (
                      <div
                        key={recipe.id}
                        className="flex items-center justify-between p-2 rounded-lg bg-secondary/50"
                      >
                        <span className="text-xs md:text-sm truncate">{recipe.ingredient?.name}</span>
                        <span className="text-xs md:text-sm font-medium ml-2 shrink-0">
                          {recipe.quantity} {recipe.ingredient?.unit}
                        </span>
                      </div>
                    ))
                  )}
                </div>
              </div>
            );
          })}
        </motion.div>
      )}

      {activeTab === 'movements' && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="rounded-2xl bg-card border border-border overflow-hidden"
        >
          <div className="overflow-x-auto">
            <table className="w-full min-w-[500px]">
              <thead>
                <tr className="bg-secondary/50">
                  <th className="text-left py-3 px-4 font-medium text-muted-foreground text-sm">Date</th>
                  <th className="text-left py-3 px-4 font-medium text-muted-foreground text-sm">Ingredient</th>
                  <th className="text-left py-3 px-4 font-medium text-muted-foreground text-sm">Type</th>
                  <th className="text-left py-3 px-4 font-medium text-muted-foreground text-sm">Qty</th>
                  <th className="text-left py-3 px-4 font-medium text-muted-foreground text-sm hidden sm:table-cell">Notes</th>
                </tr>
              </thead>
              <tbody>
                {[...stockMovements]
                  .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
                  .map((movement) => {
                    const ingredient = ingredients.find((i) => i.id === movement.ingredientId);
                    const typeConfig = {
                      IN: { label: 'In', color: 'text-green-600', bgColor: 'bg-green-100' },
                      OUT: { label: 'Out', color: 'text-blue-600', bgColor: 'bg-blue-100' },
                      WASTE: { label: 'Waste', color: 'text-red-600', bgColor: 'bg-red-100' },
                      PRODUCTION: { label: 'Production', color: 'text-purple-600', bgColor: 'bg-purple-100' },
                    }[movement.type];

                    return (
                      <tr key={movement.id} className="border-t border-border">
                        <td className="py-3 px-4 text-muted-foreground text-sm whitespace-nowrap">
                          {formatDate(movement.createdAt)}
                        </td>
                        <td className="py-3 px-4 font-medium text-sm truncate">{ingredient?.name}</td>
                        <td className="py-3 px-4">
                          <span className={`inline-flex items-center px-2 py-1 rounded-md text-xs font-medium ${typeConfig.bgColor} ${typeConfig.color}`}>
                            {typeConfig.label}
                          </span>
                        </td>
                        <td className="py-3 px-4">
                          <span className={`text-sm font-medium ${movement.quantity >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                            {movement.quantity >= 0 ? '+' : ''}{movement.quantity}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-muted-foreground text-sm hidden sm:table-cell truncate max-w-[150px]">{movement.notes}</td>
                      </tr>
                    );
                  })}
              </tbody>
            </table>
          </div>
        </motion.div>
      )}

      {showAddMovement && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4"
        >
          <motion.div
            initial={{ scale: 0.9 }}
            animate={{ scale: 1 }}
            className="w-full max-w-md p-4 md:p-6 bg-card rounded-2xl shadow-2xl border border-border"
          >
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg md:text-xl font-bold">Add Stock Movement</h2>
              <button
                onClick={() => setShowAddMovement(false)}
                className="p-2 rounded-lg hover:bg-secondary"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="text-sm font-medium">Ingredient</label>
                <select
                  value={selectedIngredient}
                  onChange={(e) => setSelectedIngredient(e.target.value)}
                  className="w-full mt-1 px-4 py-2 bg-secondary rounded-lg border-0 outline-none text-sm"
                >
                  <option value="">Select ingredient</option>
                  {ingredients.map((ing) => (
                    <option key={ing.id} value={ing.id}>
                      {ing.name} ({ing.stock} {ing.unit})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-sm font-medium">Type</label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mt-1">
                  {(['IN', 'OUT', 'WASTE', 'PRODUCTION'] as StockMovementType[]).map((type) => (
                    <button
                      key={type}
                      onClick={() => setMovementType(type)}
                      className={`py-2 rounded-lg text-xs md:text-sm font-medium transition-colors ${
                        movementType === type
                          ? 'bg-primary text-primary-foreground'
                          : 'bg-secondary'
                      }`}
                    >
                      {type}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="text-sm font-medium">Quantity</label>
                <input
                  type="number"
                  min="0.01"
                  step="0.01"
                  value={movementQuantity}
                  onChange={(e) => setMovementQuantity(e.target.value)}
                  placeholder="Enter quantity"
                  className="w-full mt-1 px-4 py-2 bg-secondary rounded-lg border-0 outline-none text-sm"
                />
              </div>

              <div>
                <label className="text-sm font-medium">Notes</label>
                <input
                  type="text"
                  value={movementNotes}
                  onChange={(e) => setMovementNotes(e.target.value)}
                  placeholder="Optional notes"
                  className="w-full mt-1 px-4 py-2 bg-secondary rounded-lg border-0 outline-none text-sm"
                />
              </div>
            </div>

            <div className="flex gap-2 mt-6">
              <button
                onClick={() => setShowAddMovement(false)}
                className="flex-1 py-2 bg-secondary rounded-lg font-medium hover:bg-secondary/80 text-sm"
              >
                Cancel
              </button>
              <button
                onClick={handleAddMovement}
                disabled={!selectedIngredient || !movementQuantity || isNaN(parseFloat(movementQuantity)) || parseFloat(movementQuantity) <= 0}
                className="flex-1 py-2 bg-primary text-primary-foreground rounded-lg font-medium hover:bg-primary/90 disabled:opacity-50 text-sm"
              >
                Add Movement
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </div>
  );
}
