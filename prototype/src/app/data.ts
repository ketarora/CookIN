import type { Article, DayLog, PlanEntry, Recipe, ShopItem, StockItem } from './types';

const img = (name: string) => `/img/${name}.jpg`;

/** Community tags offered during onboarding (PRD §5.1). */
export const COMMUNITIES = [
  { id: 'everyday', name: 'Everyday Healthy', people: '12.4k' },
  { id: 'gluten-free', name: 'Gluten Free Favorites', people: '8.1k' },
  { id: 'desserts', name: 'Desserts from World', people: '21.9k' },
  { id: 'on-the-way', name: 'On the Way Bites', people: '5.6k' },
  { id: 'salad', name: 'Salad Saga', people: '9.3k' },
  { id: 'gains', name: 'Fuel for Gains', people: '17.2k' },
  { id: 'dairy-free', name: 'Dairy Free Clan', people: '6.7k' },
];

/** Starter plans shown on the "Find the perfect plan!" step. */
export const PLANS = [
  { id: 'everyday-regional', name: 'Everyday regional', image: img('table-food') },
  { id: 'balanced-7', name: '7 day regular balanced', image: img('bowl-veggie') },
  { id: 'protein-packed', name: 'Everyday protein packed', image: img('grill') },
  { id: 'detox-7', name: '7 day detox', image: img('soup') },
  { id: 'deficient', name: 'Balance deficient nutrients', image: img('veggies') },
];

export const RECIPES: Recipe[] = [
  {
    id: 'beetroot-tikki',
    title: 'Beetroot tikki',
    cuisine: 'Indian',
    diet: ['Vegan-ish'],
    mealType: 'Snacks',
    image: img('beet-tikki'),
    prepMinutes: 20,
    cookMinutes: 10,
    servings: 1,
    calories: 328.6,
    blurb: "Earthy beetroot and soft potato, pan-roasted till the edges go crisp. The gateway tikki.",
    ingredientGroups: [
      {
        heading: 'Main Ingredients',
        items: [
          '2 medium-sized beetroot (250 grams)',
          '3 medium or 2 large potatoes (275 grams)',
          '½ teaspoon salt (for boiling)',
          '1 lemon juice',
          '1 teaspoon salt (as per taste)',
        ],
      },
      {
        heading: 'Binding Agents (choose one option)',
        items: [
          '2 tablespoons corn starch',
          'OR rice flour',
          'OR roasted gram flour (besan)',
          'OR 2 to 3 slices of bread (soaked and squeezed)',
          'OR bread crumbs',
        ],
      },
      { heading: 'For Coating', items: ['½ cup rava (sooji or cream of wheat)'] },
      { heading: 'For Frying', items: ['2 tablespoons oil (for pan-frying)'] },
      {
        heading: 'Optional (for Serving)',
        items: [
          'Chutney or dip of your choice (e.g., tamarind chutney, coriander chutney, sweet green chutney)',
        ],
      },
    ],
    nutrients: [
      { label: 'Calories', value: '328.6 kcal per serving' },
      { label: 'Total Fat', value: '8.24 g' },
      { label: 'Saturated Fat', value: '0.13 g' },
      { label: 'Trans Fat', value: '0 g' },
      { label: 'Cholesterol', value: '0 mg' },
      { label: 'Sodium', value: '287.72 mg' },
      { label: 'Total Carbohydrates', value: '51.86 g' },
      { label: 'Dietary Fiber', value: 'Not specified (beetroots and potatoes are good sources)' },
      { label: 'Sugars', value: 'Not specified (beetroot naturally contains sugars)' },
      { label: 'Protein', value: 'Not specified (minimal, mainly from binding agents like besan)' },
    ],
    steps: [
      {
        title: 'Boil the beetroot',
        body: ['Pressure cook 2 medium beetroots with ½ teaspoon salt for 3–4 whistles.', 'Cool, peel and grate finely.'],
      },
      {
        title: 'Boil the potatoes',
        body: ['Boil 3 medium potatoes until soft, then peel and mash while still warm.'],
      },
      {
        title: 'Grate & mix',
        body: ['Mix grated beetroot, mashed potato, 1 teaspoon salt and the lemon juice.', 'Squeeze out excess water — a wet mix will not hold shape.'],
      },
      {
        title: 'Add the binding agent',
        body: ['Add 2 tablespoons corn starch (or any one option above).', 'Knead into a firm, non-sticky dough.'],
      },
      {
        title: 'Shape the tikki',
        body: ['Grease your palms and divide the dough into equal portions.', 'Flatten each into a ½ inch thick disc.'],
      },
      {
        title: 'Chill',
        body: ['Rest the tikkis in the fridge for 10 minutes so they hold together while frying.'],
      },
      {
        title: 'Coat in rava',
        body: ['Press each tikki into the rava so both sides get an even, crisp crust.'],
      },
      {
        title: 'Roast on tawa',
        body: [
          'Heat 2 tablespoons of oil in a tawa for frying.',
          'Place the beetroot tikki on the tawa.',
          'Pan-fry until one side turns crisp and golden.',
          'Flip using a spatula and fry the other side.',
          'Transfer to kitchen paper towels to absorb excess oil.',
          'Serve hot with any chutney or dip of your choice!',
        ],
      },
    ],
    proTip:
      'You can even make burgers, sliders or wraps with the beetroot patties topped with your preferred sauces and veggies',
  },
  {
    id: 'blueberry-smoothie',
    title: 'Blueberry smoothie',
    cuisine: 'Continental',
    diet: ['Vegetarian'],
    mealType: 'Breakfast',
    image: img('smoothie-glass'),
    prepMinutes: 5,
    cookMinutes: 0,
    servings: 1,
    calories: 210,
    blurb: 'Frozen berries, curd and a spoon of honey — breakfast in ninety seconds.',
    ingredientGroups: [
      { heading: 'Main Ingredients', items: ['1 cup frozen blueberries', '½ cup curd', '1 teaspoon honey', '¼ cup milk'] },
    ],
    nutrients: [
      { label: 'Calories', value: '210 kcal per serving' },
      { label: 'Protein', value: '7 g' },
      { label: 'Carbs', value: '32 g' },
      { label: 'Fat', value: '5 g' },
    ],
    steps: [
      { title: 'Blend', body: ['Blend everything until smooth.'] },
      { title: 'Serve', body: ['Pour into a chilled glass.'] },
    ],
    proTip: 'Skip the honey if your berries are already sweet — the curd carries the tartness.',
  },
  {
    id: 'mushroom-pan-spice',
    title: 'Mushroom pan spice',
    cuisine: 'Continental',
    diet: ['Vegetarian'],
    mealType: 'Lunch',
    image: img('pan-dish'),
    prepMinutes: 8,
    cookMinutes: 10,
    servings: 1,
    calories: 190,
    blurb: 'Button mushrooms seared hard with garlic and chilli, finished with lemon.',
    ingredientGroups: [{ heading: 'Main Ingredients', items: ['200 g button mushrooms', '3 garlic cloves', '1 dried red chilli', '1 tablespoon olive oil'] }],
    nutrients: [
      { label: 'Calories', value: '190 kcal per serving' },
      { label: 'Protein', value: '8 g' },
      { label: 'Carbs', value: '11 g' },
      { label: 'Fat', value: '12 g' },
    ],
    steps: [
      { title: 'Sear', body: ['Heat the pan until it smokes, then add mushrooms cut-side down.'] },
      { title: 'Finish', body: ['Add garlic and chilli, toss for a minute, squeeze lemon over.'] },
    ],
  },
  {
    id: 'tacos-pineapple-salsa',
    title: 'Tacos with pineapple salsa',
    cuisine: 'Mexican',
    diet: ['Vegetarian'],
    mealType: 'Dinner',
    image: img('grill'),
    prepMinutes: 12,
    cookMinutes: 10,
    servings: 2,
    calories: 340,
    blurb: 'Charred pineapple, black beans and cabbage in a warm tortilla.',
    ingredientGroups: [{ heading: 'Main Ingredients', items: ['4 small tortillas', '1 cup black beans', '½ cup pineapple cubes', '1 cup shredded cabbage'] }],
    nutrients: [
      { label: 'Calories', value: '340 kcal per serving' },
      { label: 'Protein', value: '13 g' },
      { label: 'Carbs', value: '52 g' },
      { label: 'Fat', value: '8 g' },
    ],
    steps: [
      { title: 'Char the pineapple', body: ['Sear pineapple in a hot pan until the edges caramelise.'] },
      { title: 'Build', body: ['Warm tortillas, layer beans, cabbage and salsa.'] },
    ],
  },
  {
    id: 'overnight-oats',
    title: 'Overnight Oats',
    cuisine: 'Continental',
    diet: ['Vegetarian'],
    mealType: 'Breakfast',
    image: img('french-toast'),
    prepMinutes: 5,
    cookMinutes: 0,
    servings: 1,
    calories: 280,
    blurb: 'Soak it tonight, eat it before your call. Nothing to cook in the morning.',
    ingredientGroups: [{ heading: 'Main Ingredients', items: ['½ cup rolled oats', '½ cup milk', '1 teaspoon chia seeds', 'Fruit of choice'] }],
    nutrients: [
      { label: 'Calories', value: '280 kcal per serving' },
      { label: 'Protein', value: '11 g' },
      { label: 'Carbs', value: '40 g' },
      { label: 'Fat', value: '8 g' },
    ],
    steps: [
      { title: 'Soak', body: ['Stir oats, milk and chia in a jar. Refrigerate overnight.'] },
      { title: 'Top', body: ['Add fruit in the morning.'] },
    ],
  },
  {
    id: 'ragi-dosa',
    title: 'Ragi Dosa',
    cuisine: 'Indian',
    diet: ['Gluten free'],
    mealType: 'Breakfast',
    image: img('breakfast'),
    prepMinutes: 10,
    cookMinutes: 8,
    servings: 2,
    calories: 240,
    blurb: 'Finger millet batter, spread thin and crisp. High fibre, no fermentation wait.',
    ingredientGroups: [{ heading: 'Main Ingredients', items: ['1 cup ragi flour', '½ cup rice flour', '1 onion, chopped', 'Curry leaves'] }],
    nutrients: [
      { label: 'Calories', value: '240 kcal per serving' },
      { label: 'Protein', value: '7 g' },
      { label: 'Carbs', value: '44 g' },
      { label: 'Fat', value: '3 g' },
    ],
    steps: [
      { title: 'Mix', body: ['Whisk flours with water to a thin pouring batter, add onion and curry leaves.'] },
      { title: 'Spread', body: ['Ladle onto a hot tawa, spread thin, drizzle oil, flip once crisp.'] },
    ],
  },
  {
    id: 'palak-shorba',
    title: 'Palak Shorba',
    cuisine: 'Indian',
    diet: ['Vegan'],
    mealType: 'Dinner',
    image: img('soup'),
    prepMinutes: 8,
    cookMinutes: 12,
    servings: 2,
    calories: 130,
    blurb: 'Spinach soup with ginger and black pepper. Warm, light, five ingredients.',
    ingredientGroups: [{ heading: 'Main Ingredients', items: ['250 g spinach', '1 inch ginger', '2 garlic cloves', '1 teaspoon black pepper'] }],
    nutrients: [
      { label: 'Calories', value: '130 kcal per serving' },
      { label: 'Protein', value: '5 g' },
      { label: 'Carbs', value: '14 g' },
      { label: 'Fat', value: '6 g' },
    ],
    steps: [
      { title: 'Blanch', body: ['Blanch spinach for 2 minutes, shock in cold water to keep the colour.'] },
      { title: 'Simmer', body: ['Blend with ginger and garlic, simmer 5 minutes, season with pepper.'] },
    ],
  },
  {
    id: 'tofu-bhel',
    title: 'Tofu Bhel',
    cuisine: 'Indian',
    diet: ['Vegan'],
    mealType: 'Snacks',
    image: img('broccoli-bowl'),
    prepMinutes: 10,
    cookMinutes: 5,
    servings: 2,
    calories: 220,
    blurb: 'Crunchy, tangy, protein-heavy — the 4 pm fix that is not chips.',
    ingredientGroups: [{ heading: 'Main Ingredients', items: ['200 g firm tofu', '1 cup puffed rice', '1 onion', 'Tamarind chutney'] }],
    nutrients: [
      { label: 'Calories', value: '220 kcal per serving' },
      { label: 'Protein', value: '16 g' },
      { label: 'Carbs', value: '22 g' },
      { label: 'Fat', value: '9 g' },
    ],
    steps: [
      { title: 'Crisp the tofu', body: ['Pan-fry tofu cubes with a pinch of salt until golden.'] },
      { title: 'Toss', body: ['Toss with puffed rice, onion and chutney just before serving.'] },
    ],
  },
  {
    id: 'quinoa-upma',
    title: 'Quinoa Upma',
    cuisine: 'Indian',
    diet: ['Gluten free'],
    mealType: 'Breakfast',
    image: img('bowl-veggie'),
    prepMinutes: 10,
    cookMinutes: 15,
    servings: 2,
    calories: 260,
    blurb: 'Everything upma does, with quinoa doing the heavy lifting on protein.',
    ingredientGroups: [{ heading: 'Main Ingredients', items: ['1 cup quinoa', '1 carrot', '½ cup peas', '1 teaspoon mustard seeds'] }],
    nutrients: [
      { label: 'Calories', value: '260 kcal per serving' },
      { label: 'Protein', value: '10 g' },
      { label: 'Carbs', value: '43 g' },
      { label: 'Fat', value: '6 g' },
    ],
    steps: [
      { title: 'Temper', body: ['Pop mustard seeds in oil, add carrot and peas.'] },
      { title: 'Cook', body: ['Add rinsed quinoa and 2 cups water, cover and cook 12 minutes.'] },
    ],
  },
  {
    id: 'weeknight-pizza',
    title: 'Weeknight pizza',
    cuisine: 'Italian',
    diet: ['Vegetarian'],
    mealType: 'Dinner',
    image: img('pizza'),
    prepMinutes: 10,
    cookMinutes: 15,
    servings: 2,
    calories: 420,
    blurb: 'The junk-food craving, answered with a whole-wheat base you can actually make.',
    ingredientGroups: [{ heading: 'Main Ingredients', items: ['2 whole-wheat bases', '½ cup tomato passata', '100 g mozzarella', 'Capsicum and onion'] }],
    nutrients: [
      { label: 'Calories', value: '420 kcal per serving' },
      { label: 'Protein', value: '18 g' },
      { label: 'Carbs', value: '48 g' },
      { label: 'Fat', value: '16 g' },
    ],
    steps: [{ title: 'Bake', body: ['Top the base and bake at 240°C for 9–11 minutes.'] }],
  },
  {
    id: 'beet-sliders',
    title: 'Beet sliders',
    cuisine: 'Continental',
    diet: ['Vegetarian'],
    mealType: 'Snacks',
    image: img('burger'),
    prepMinutes: 15,
    cookMinutes: 10,
    servings: 2,
    calories: 310,
    blurb: 'Yesterday’s tikki, new bun, pickled onion. Waste nothing.',
    ingredientGroups: [{ heading: 'Main Ingredients', items: ['2 beetroot tikkis', '2 mini buns', 'Pickled onion', 'Yoghurt spread'] }],
    nutrients: [
      { label: 'Calories', value: '310 kcal per serving' },
      { label: 'Protein', value: '10 g' },
      { label: 'Carbs', value: '38 g' },
      { label: 'Fat', value: '12 g' },
    ],
    steps: [{ title: 'Toast & stack', body: ['Toast buns, spread yoghurt, stack tikki and pickled onion.'] }],
  },
  {
    id: 'waffles',
    title: 'Oat waffles',
    cuisine: 'Continental',
    diet: ['Vegetarian'],
    mealType: 'Breakfast',
    image: img('waffles'),
    prepMinutes: 10,
    cookMinutes: 8,
    servings: 2,
    calories: 330,
    blurb: 'Blended oats, egg and banana. Tastes like a treat, behaves like breakfast.',
    ingredientGroups: [{ heading: 'Main Ingredients', items: ['1 cup oats', '1 banana', '1 egg', '½ cup milk'] }],
    nutrients: [
      { label: 'Calories', value: '330 kcal per serving' },
      { label: 'Protein', value: '12 g' },
      { label: 'Carbs', value: '46 g' },
      { label: 'Fat', value: '10 g' },
    ],
    steps: [{ title: 'Blend & bake', body: ['Blend the batter smooth, cook in a waffle iron until crisp.'] }],
  },
];

export const recipeById = (id: string): Recipe =>
  RECIPES.find((recipe) => recipe.id === id) ?? RECIPES[0];

export const ARTICLES: Article[] = [
  {
    id: 'what-makes-a-diet-healthy',
    title: 'What makes a diet actually healthy?',
    excerpt: 'Confused by all the conflicting nutrition advice? Start with what the evidence agrees on.',
    image: img('salad-bowl'),
    readMinutes: 4,
    body: [
      'Healthy eating is often **misunderstood as only eating green**. In reality, a healthy diet is one you can keep: it includes vegetables, yes, but also enough protein, fibre, fat and — crucially — food you enjoy.',
      'The strongest evidence across populations points to a **pattern**, not a single ingredient: plenty of plants, whole grains instead of refined ones, a protein source at every meal, and very little ultra-processed food.',
      'What matters more than perfection is **frequency**. Two home-cooked meals a day for a month beats one immaculate week followed by takeaway.',
      'You do not need to spend more. Dal, eggs, seasonal vegetables, curd and rice cost less per meal than most delivery orders — the barrier is planning, not price.',
    ],
  },
  {
    id: 'eat-for-a-long-life',
    title: 'How to Eat for a Long and Healthy Life',
    excerpt: 'The habits that show up again and again in the world’s longest-living populations.',
    image: img('veggies'),
    readMinutes: 6,
    body: [
      'Longevity research keeps returning to the same unglamorous habits: **eat mostly plants, stop before you are full, and cook at home**.',
      'Beans and legumes appear in nearly every blue-zone diet. They are cheap, high in fibre and protein, and forgiving to cook — start with one pot a week.',
      '**Strength matters as much as greens.** Adequate protein keeps muscle mass, which is what protects independence later in life.',
    ],
  },
  {
    id: 'protein-without-meat',
    title: 'Protein without meat: a beginner’s map',
    excerpt: 'Dal, paneer, curd, tofu, peanuts — how much you actually need, and where it hides.',
    image: img('pasta'),
    readMinutes: 5,
    body: [
      'For most adults, **0.8–1 g of protein per kilo of body weight** is a reasonable target. For a 60 kg person that is roughly 48–60 g a day.',
      'Combining a grain with a pulse — rice and dal, roti and chana — gives you a complete amino acid profile without any planning.',
      '**Curd and paneer are the quiet heroes** of Indian home cooking: cheap, versatile and protein-dense.',
    ],
  },
];

export const articleById = (id: string): Article => ARTICLES.find((a) => a.id === id) ?? ARTICLES[0];

export const INITIAL_STOCK: StockItem[] = [
  { id: 's1', name: 'Beetroot', quantity: '250 g', category: 'Fruits & Vegetables', available: true },
  { id: 's2', name: 'Potatoes', quantity: '500 g', category: 'Fruits & Vegetables', available: true },
  { id: 's3', name: 'Onions', quantity: '3', category: 'Fruits & Vegetables', available: true },
  { id: 's4', name: 'Tomatoes', quantity: '4', category: 'Fruits & Vegetables', available: true },
  { id: 's5', name: 'Spinach', quantity: '1 bunch', category: 'Fruits & Vegetables', available: false },
  { id: 's6', name: 'Eggs', quantity: '6', category: 'Dairy & Eggs', available: true },
  { id: 's7', name: 'Milk', quantity: '500 ml', category: 'Dairy & Eggs', available: true },
  { id: 's8', name: 'Curd', quantity: '200 g', category: 'Dairy & Eggs', available: true },
  { id: 's9', name: 'Paneer', quantity: '200 g', category: 'Dairy & Eggs', available: false },
  { id: 's10', name: 'Mushrooms', quantity: '200 g', category: 'Fruits & Vegetables', available: true },
  { id: 's11', name: 'Rava', quantity: '500 g', category: 'Pantry', available: true },
  { id: 's12', name: 'Rice flour', quantity: '250 g', category: 'Pantry', available: true },
  { id: 's13', name: 'Lemon', quantity: '2', category: 'Fruits & Vegetables', available: true },
  { id: 's14', name: 'Garlic', quantity: '1 pod', category: 'Fruits & Vegetables', available: true },
];

export const INITIAL_PLAN: PlanEntry[] = [
  { id: 'p1', day: 'today', slot: 'Breakfast', recipeId: 'blueberry-smoothie', status: 'done' },
  { id: 'p2', day: 'today', slot: 'Lunch', recipeId: 'mushroom-pan-spice', status: 'done' },
  { id: 'p3', day: 'today', slot: 'Dinner', recipeId: 'tacos-pineapple-salsa', status: 'pending' },
  {
    id: 'p7',
    day: 'today',
    slot: 'Snacks',
    recipeId: 'beetroot-tikki',
    status: 'scheduled',
    time: '5 pm',
  },
  { id: 'p4', day: 'tomorrow', slot: 'Breakfast', recipeId: 'overnight-oats', status: 'pending' },
  { id: 'p5', day: 'tomorrow', slot: 'Lunch', recipeId: 'quinoa-upma', status: 'pending' },
  { id: 'p6', day: 'tomorrow', slot: 'Dinner', recipeId: 'palak-shorba', status: 'pending' },
];

export const INITIAL_PURCHASES: ShopItem[] = [
  { id: 'b1', name: 'Paneer', quantity: '200 g', purchased: false },
  { id: 'b2', name: 'Spinach', quantity: '1 bunch', purchased: false },
];

/** March 2025 heatmap seed — 30 days, mirroring the deck's monthly log. */
export const MONTH_LOGS: DayLog[] = Array.from({ length: 30 }, (_, index) => {
  const day = index + 1;
  if (day <= 3) {
    const thumb = ['waffles', 'beet-tikki', 'soup'][day - 1];
    return {
      day,
      meals: day === 3 ? 3 : 4,
      healthy: true,
      photos: [img(thumb)],
    };
  }
  if (day === 5) return { day, meals: 2, healthy: false, photos: [img('pizza')] };
  if (day === 8) return { day, meals: 4, healthy: true, photos: [img('bowl-veggie'), img('breakfast')] };
  if (day === 12) return { day, meals: 3, healthy: true, photos: [img('salad-dark')] };
  if (day === 13) return { day, meals: 1, healthy: false, photos: [img('burger')] };
  return { day, meals: 0, healthy: false, photos: [] };
});

export const TODOS = ['Boil the beetroot', 'Grate & mix', 'Coat in rava'];
