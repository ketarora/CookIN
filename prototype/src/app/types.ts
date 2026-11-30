/** Every scene the prototype can render, in narrative order. */
export const SCENE_KEYS = [
  'splash',
  'carousel',
  'communities',
  'planPick',
  'login',
  'signup',
  'home',
  'discover',
  'stocklist',
  'recipe',
  'plan',
  'cook',
  'cooked',
  'track',
  'monthly',
  'articles',
  'article',
  'shoplist',
  'profile',
  'fork',
  'cart',
  'receipt',
] as const;

/** Screen identifiers for the hand-rolled stack navigator. */
export type Scene = (typeof SCENE_KEYS)[number];

export type MealSlot = 'Breakfast' | 'Lunch' | 'Dinner' | 'Snacks';

export type StockItem = {
  id: string;
  name: string;
  quantity: string;
  category: string;
  available: boolean;
};

export type ShopItem = {
  id: string;
  name: string;
  quantity: string;
  purchased: boolean;
};

export type IngredientGroup = {
  heading: string;
  items: string[];
};

export type Nutrient = {
  label: string;
  value: string;
};

export type RecipeStep = {
  title: string;
  body: string[];
};

export type Recipe = {
  id: string;
  title: string;
  cuisine: string;
  diet: string[];
  mealType: string;
  image: string;
  prepMinutes: number;
  cookMinutes: number;
  servings: number;
  calories: number;
  blurb: string;
  ingredientGroups: IngredientGroup[];
  nutrients: Nutrient[];
  steps: RecipeStep[];
  proTip?: string;
};

export type Article = {
  id: string;
  title: string;
  excerpt: string;
  image: string;
  readMinutes: number;
  body: string[];
};

export type PlanEntry = {
  id: string;
  day: 'today' | 'tomorrow';
  slot: MealSlot;
  recipeId: string;
  status: 'done' | 'pending' | 'scheduled';
  time?: string;
};

export type DayLog = {
  day: number;
  meals: number;
  healthy: boolean;
  photos: string[];
};

export type CartMode = 'instamart' | 'food' | 'dineout';

export type PendingGapItem = {
  name: string;
  quantity: string;
  estPrice: number;
};

export type LiveBasketItem = {
  skuId: string;
  name: string;
  unit: string;
  price: number;
  qty: number;
};

export type CartContext = {
  mode: CartMode;
  dishTitle: string;
  missingItems: PendingGapItem[];
  liveBasket: LiveBasketItem[];
};

export type Toast = {
  id: number;
  message: string;
  tone: 'success' | 'info';
};
