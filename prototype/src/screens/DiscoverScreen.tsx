import { useMemo, useState } from 'react';
import { useApp } from '../app/store';
import { RECIPES, recipeById } from '../app/data';
import Avatar from '../components/Avatar';
import Btn from '../components/Btn';
import Field from '../components/Field';
import TabBar from '../components/TabBar';
import { SectionHead } from '../components/Pill';

const FILTERS = ['All', 'In my kitchen', 'Indian', '10 min', 'High protein', 'Gluten free'];

const TAILORED = ['beetroot-tikki', 'waffles', 'palak-shorba', 'tacos-pineapple-salsa'];
const QUICK = ['ragi-dosa', 'palak-shorba', 'tofu-bhel', 'quinoa-upma'];

/** Discover — search, diet/time/pantry-match filters, curated rails, and active plan card. */
export default function DiscoverScreen() {
  const { state, openRecipe, go, setSearchQuery } = useApp();
  const [query, setQuery] = useState(state.searchQuery);
  const [filter, setFilter] = useState('All');

  const updateQuery = (next: string) => {
    setQuery(next);
    if (state.searchQuery) setSearchQuery('');
  };

  const pantryNames = useMemo(
    () => state.stock.filter((s) => s.available).map((s) => s.name.toLowerCase()),
    [state.stock],
  );

  const matchScore = useMemo(() => {
    const scores = new Map<string, { have: number; total: number }>();
    for (const r of RECIPES) {
      const items = r.ingredientGroups.flatMap((g) => g.items);
      const have = items.filter((line) => {
        const lower = line.toLowerCase();
        return pantryNames.some((p) => lower.includes(p) || p.includes(lower));
      }).length;
      scores.set(r.id, { have, total: Math.max(1, items.length) });
    }
    return scores;
  }, [pantryNames]);

  const results = useMemo(() => {
    const term = query.trim().toLowerCase();
    const list = RECIPES.filter((recipe) => {
      const matchesTerm =
        term.length === 0 ||
        recipe.title.toLowerCase().includes(term) ||
        recipe.cuisine.toLowerCase().includes(term) ||
        recipe.mealType.toLowerCase().includes(term) ||
        recipe.ingredientGroups.some((g) => g.items.some((i) => i.toLowerCase().includes(term)));
      const sc = matchScore.get(recipe.id);
      const matchesFilter =
        filter === 'All' ||
        (filter === 'In my kitchen' && (sc?.have ?? 0) >= 1) ||
        recipe.cuisine === filter ||
        (filter === '10 min' && recipe.prepMinutes + recipe.cookMinutes <= 20) ||
        (filter === 'Gluten free' && recipe.diet.includes('Gluten free')) ||
        (filter === 'High protein' && recipe.nutrients.some((n) => n.label === 'Protein' && parseInt(n.value, 10) >= 10));
      return matchesTerm && matchesFilter;
    });
    if (filter === 'In my kitchen') {
      return [...list].sort((a, b) => (matchScore.get(b.id)?.have ?? 0) - (matchScore.get(a.id)?.have ?? 0));
    }
    return list;
  }, [query, filter, matchScore]);

  return (
    <div className="scene">
      <div className="statusbar">
        <span>9:41</span>
        <span className="statusbar__right">
          <i className="sig" />
          <i className="wifi" />
          <i className="batt" />
        </span>
      </div>

      <div className="body">
        <header className="home__head pad">
          <h1 className="display">Discover</h1>
          <Avatar interactive label="Profile" onClick={() => go('profile')} />
        </header>

        <div className="pad">
          <Field
            value={query}
            onChange={updateQuery}
            placeholder="Recipe, cuisine or ingredient"
            ariaLabel="Search recipes"
          />
        </div>

        <div className="filter-row">
          {FILTERS.map((item) => (
            <button
              type="button"
              key={item}
              className={`filter ${filter === item ? 'is-active' : ''}`.trim()}
              onClick={() => setFilter(item)}
            >
              {item}
            </button>
          ))}
        </div>

        <div className="pad section">
          <button type="button" className="learn-banner" onClick={() => go('article')}>
            <span className="learn-banner__copy">
              <strong>Confused by all the conflicting nutrition advice?</strong>
              <span>Read what really healthy eating is</span>
            </span>
            <span className="learn-banner__cta">Read now</span>
          </button>
        </div>

        {query.trim() || filter !== 'All' ? (
          <section className="pad section">
            <SectionHead title={`${results.length} recipes for you`} />
            <div className="grid-2">
              {results.map((recipe) => {
                const sc = matchScore.get(recipe.id);
                return (
                  <button
                    type="button"
                    key={recipe.id}
                    className="tile"
                    onClick={() => openRecipe(recipe.id)}
                  >
                    <span className="tile__frame">
                      <img src={recipe.image} alt="" className="photo" />
                    </span>
                    <span className="tile__title">{recipe.title}</span>
                    <span className="micro tile__meta">
                      {recipe.prepMinutes + recipe.cookMinutes} min · {sc?.have ?? 0}/{sc?.total ?? 0} in pantry
                    </span>
                  </button>
                );
              })}
            </div>
            {results.length === 0 ? (
              <div className="empty">
                <p className="h3">Nothing matches that yet</p>
                <p className="small">Try a cuisine like “Indian”, or clear the filters.</p>
                <Btn variant="secondary" size="sm" onClick={() => setFilter('All')}>
                  Clear filters
                </Btn>
              </div>
            ) : null}
          </section>
        ) : (
          <>
            <section className="pad section">
              <SectionHead title="Recipes tailored just for you" />
              <div className="grid-2">
                {TAILORED.slice(0, 2).map((id) => {
                  const recipe = recipeById(id);
                  const sc = matchScore.get(id);
                  return (
                    <button type="button" key={id} className="tile" onClick={() => openRecipe(id)}>
                      <span className="tile__frame tile__frame--tall">
                        <img src={recipe.image} alt="" className="photo" />
                      </span>
                      <span className="tile__title">{recipe.title}</span>
                      <span className="micro tile__meta">
                        {recipe.prepMinutes + recipe.cookMinutes} min · {sc?.have ?? 0} pantry match
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>

            <section className="section">
              <div className="pad">
                <SectionHead title="Best 10 min recipes for you" />
              </div>
              <div className="hscroll hscroll--pad">
                {QUICK.map((id) => {
                  const recipe = recipeById(id);
                  return (
                    <button type="button" key={id} className="quick" onClick={() => openRecipe(id)}>
                      <span className="quick__frame">
                        <img src={recipe.image} alt="" className="photo" />
                      </span>
                      <span className="quick__name">{recipe.title}</span>
                    </button>
                  );
                })}
              </div>
            </section>

            <section className="pad section">
              <SectionHead title="Your meal plan" />
              <button type="button" className="plan-mini" onClick={() => go('plan')}>
                <img className="plan-mini__img" src="/img/table-food.jpg" alt="" />
                <span className="plan-mini__copy">
                  <span className="plan-mini__title">7 - day regular balanced diet</span>
                  <span className="micro">Breakfast, Lunch, Snacks &amp; Dinner</span>
                  <span className="plan-mini__link">See details</span>
                </span>
                <span className="plan-mini__chev">
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M9 5l7 7-7 7" />
                  </svg>
                </span>
              </button>
            </section>
          </>
        )}

        <p className="micro pad section-end">
          {state.communities.length} communities · {pantryNames.length} ingredients in your kitchen
        </p>
      </div>

      <TabBar active="discover" />
      <div className="homebar" />
    </div>
  );
}
