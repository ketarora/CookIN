/** Shape a seeded recipe must satisfy before it is written to SQLite. */
export type SeedRecipe = {
  id: string;
  title: string;
  cuisine: string;
  diet: string[];
  mealType: string;
  prepMinutes: number;
  cookMinutes: number;
  servings: number;
  image: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  fiber: number;
  sodium: number;
  blurb: string;
  ingredients: { name: string; quantity: string }[];
  steps: string[];
  proTip?: string;
};

/** Starter content so the app is never empty on first boot. */
export const seedRecipes: SeedRecipe[] = [
  {
    id: 'beetroot-tikki',
    title: 'Beetroot Tikki',
    cuisine: 'Indian',
    diet: ['vegetarian', 'gluten_free'],
    mealType: 'Snacks',
    prepMinutes: 20,
    cookMinutes: 20,
    servings: 4,
    image: '/img/tikki.jpg',
    calories: 225,
    protein: 6,
    carbs: 18,
    fat: 14,
    fiber: 3.4,
    sodium: 308,
    blurb: 'Earthy beetroot and potato patties, crisp on the tawa, bright enough to make you forget they are good for you.',
    ingredients: [
      { name: 'Beetroot', quantity: '1 large' },
      { name: 'Potato', quantity: '1 medium' },
      { name: 'Paneer', quantity: '50 g' },
      { name: 'Rava', quantity: '2 tbsp' },
      { name: 'Green chilli', quantity: '1' },
      { name: 'Coriander', quantity: '1 handful' },
    ],
    steps: [
      'Boil the potato until a knife slides in easily, then cool and grate.',
      'Grate the beetroot and squeeze out the extra water — this keeps the tikki from breaking.',
      'Mix beetroot, potato, crumbled paneer, chilli and coriander with salt.',
      'Add rava a spoon at a time until the mix holds when pressed.',
      'Shape into 8 patties and chill for 10 minutes.',
      'Roast on a hot tawa with a teaspoon of oil, 4 minutes a side.',
    ],
    proTip: 'A cold patty holds its edge on the tawa. Ten minutes in the fridge is the whole trick.',
  },
  {
    id: 'masala-omelette',
    title: 'Masala Omelette',
    cuisine: 'Indian',
    diet: ['high_protein'],
    mealType: 'Breakfast',
    prepMinutes: 5,
    cookMinutes: 7,
    servings: 1,
    image: '/img/omelette.jpg',
    calories: 268,
    protein: 18,
    carbs: 6,
    fat: 19,
    fiber: 1.2,
    sodium: 402,
    blurb: 'Two eggs, one pan, seven minutes. The breakfast that survives a rushed morning.',
    ingredients: [
      { name: 'Eggs', quantity: '2' },
      { name: 'Onion', quantity: '1/2' },
      { name: 'Tomato', quantity: '1/2' },
      { name: 'Green chilli', quantity: '1' },
      { name: 'Coriander', quantity: '1 handful' },
    ],
    steps: [
      'Beat the eggs with a pinch of salt until no streaks remain.',
      'Soften the chopped onion in a pan for 2 minutes.',
      'Add tomato and chilli, cook 1 minute more.',
      'Pour in the eggs, tilt the pan, and leave it alone for 2 minutes.',
      'Fold and slide onto a plate.',
    ],
    proTip: 'Salt the eggs after they set, not before — they stay softer.',
  },
  {
    id: 'paneer-bhurji',
    title: 'Paneer Bhurji',
    cuisine: 'Indian',
    diet: ['vegetarian', 'high_protein'],
    mealType: 'Dinner',
    prepMinutes: 10,
    cookMinutes: 12,
    servings: 2,
    image: '/img/paneer.jpg',
    calories: 310,
    protein: 19,
    carbs: 9,
    fat: 22,
    fiber: 1.8,
    sodium: 356,
    blurb: 'Scrambled paneer with tomato and cumin — dinner from a fridge that looks empty.',
    ingredients: [
      { name: 'Paneer', quantity: '200 g' },
      { name: 'Onion', quantity: '1' },
      { name: 'Tomato', quantity: '2' },
      { name: 'Cumin seeds', quantity: '1 tsp' },
      { name: 'Green chilli', quantity: '1' },
    ],
    steps: [
      'Crumble the paneer with your fingers.',
      'Sizzle cumin seeds in oil, then add onion and cook until golden.',
      'Add tomato, chilli and salt; cook until the oil separates.',
      'Fold in the paneer and turn off the heat after 2 minutes.',
    ],
    proTip: 'Paneer turns rubbery past three minutes on heat. Pull it early.',
  },
  {
    id: 'rajma-chawal',
    title: 'Rajma Chawal',
    cuisine: 'Indian',
    diet: ['vegetarian'],
    mealType: 'Lunch',
    prepMinutes: 10,
    cookMinutes: 30,
    servings: 3,
    image: '/img/rajma.jpg',
    calories: 412,
    protein: 15,
    carbs: 62,
    fat: 9,
    fiber: 12,
    sodium: 380,
    blurb: 'Kidney beans slow-simmered in tomato masala, over rice. Sunday food on a Tuesday.',
    ingredients: [
      { name: 'Kidney beans', quantity: '1 cup soaked' },
      { name: 'Rice', quantity: '1 cup' },
      { name: 'Onion', quantity: '1' },
      { name: 'Tomato', quantity: '2' },
      { name: 'Ginger garlic paste', quantity: '1 tbsp' },
    ],
    steps: [
      'Pressure cook the soaked beans with salt until soft.',
      'Fry onion until golden, then ginger garlic paste for a minute.',
      'Add tomato and cook down until jammy.',
      'Add the beans with their water and simmer 10 minutes.',
      'Serve over rice.',
    ],
    proTip: 'Mash a few beans against the pot — the stew thickens without cream.',
  },
  {
    id: 'peanut-chaat',
    title: 'Peanut Chaat',
    cuisine: 'Indian',
    diet: ['vegan', 'gluten_free'],
    mealType: 'Snacks',
    prepMinutes: 8,
    cookMinutes: 0,
    servings: 2,
    image: '/img/chaat.jpg',
    calories: 184,
    protein: 8,
    carbs: 12,
    fat: 12,
    fiber: 4.1,
    sodium: 210,
    blurb: 'Cold, crunchy, tangy. The five-minute answer to a 4pm craving.',
    ingredients: [
      { name: 'Peanuts', quantity: '1 cup' },
      { name: 'Onion', quantity: '1' },
      { name: 'Tomato', quantity: '1' },
      { name: 'Lemon', quantity: '1' },
      { name: 'Chaat masala', quantity: '1 tsp' },
    ],
    steps: [
      'Roast the peanuts until they smell nutty, then cool.',
      'Chop onion and tomato small.',
      'Toss everything with lemon juice and chaat masala.',
    ],
    proTip: 'Dress it at the last second or the peanuts go soft.',
  },
  {
    id: 'banana-oat-pancakes',
    title: 'Banana Oat Pancakes',
    cuisine: 'Continental',
    diet: ['vegetarian'],
    mealType: 'Breakfast',
    prepMinutes: 5,
    cookMinutes: 10,
    servings: 2,
    image: '/img/pancakes.jpg',
    calories: 246,
    protein: 9,
    carbs: 41,
    fat: 6,
    fiber: 5.2,
    sodium: 148,
    blurb: 'Three ingredients you already own, blended into something that feels like a treat.',
    ingredients: [
      { name: 'Banana', quantity: '1 ripe' },
      { name: 'Oats', quantity: '1 cup' },
      { name: 'Eggs', quantity: '2' },
      { name: 'Milk', quantity: '1/4 cup' },
    ],
    steps: [
      'Blend banana, oats, eggs and milk into a thick batter.',
      'Rest the batter 5 minutes so the oats hydrate.',
      'Cook small pancakes on medium heat, 2 minutes a side.',
    ],
    proTip: 'Small pancakes flip cleanly. Big ones do not.',
  },
];
