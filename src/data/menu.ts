import catalog from './catalog.json';
export type MenuMode = 'dine-in' | 'delivery';
export interface MenuItem { id: string; categoryId: string; name: string; nameAr?: string; description: string; price: number; halfPortion?: boolean; halfPrice?: number | null; image: string | null; order: number; hidden?: boolean }
export interface Category { id: string; name: string; order: number; hidden?: boolean }
type ItemOverride = Partial<Omit<MenuItem, 'id'>>;
type CategoryOverride = Partial<Omit<Category, 'id'>>;
export interface Overrides { items?: Record<string, ItemOverride>; categories?: Record<string, CategoryOverride> }
// Prices are integer US cents. Add mode-specific changes by stable ID here.
export const menuOverrides: Record<MenuMode, Overrides> = { 'dine-in': {}, delivery: {} };
export function getMenu(mode: MenuMode, overrides: Overrides = menuOverrides[mode]) {
  const categories: Category[] = catalog.categories.map(c => ({ ...c, ...overrides.categories?.[c.id] })).filter(c => !c.hidden).sort((a,b) => a.order-b.order);
  const visible = new Set(categories.map(c => c.id));
  const items: MenuItem[] = catalog.items.map(i => ({ ...i, ...overrides.items?.[i.id] })).filter(i => !i.hidden && visible.has(i.categoryId)).sort((a,b) => a.order-b.order);
  return categories.map(c => ({ ...c, items: items.filter(i => i.categoryId === c.id) })).filter(c => c.items.length);
}
export const formatPrice = (cents: number) => '$' + (cents / 100).toFixed(2);

// Half salads cost half the full portion plus $0.50, rounded to the nearest cent.
export const halfSaladPrice = (cents: number) => Math.round(cents / 2) + 50;
