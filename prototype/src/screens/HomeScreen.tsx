import { useEffect, useState, type FormEvent } from 'react';
import { useApp } from '../app/store';
import { api } from '../app/api';
import { RECIPES, recipeById } from '../app/data';
import Avatar from '../components/Avatar';
import Btn from '../components/Btn';
import Field from '../components/Field';
import Icon from '../components/Icon';
import ScanSheet from '../components/ScanSheet';
import TabBar from '../components/TabBar';
import Swoosh from '../components/Swoosh';
import { SectionHead } from '../components/Pill';

const COMMUNITY_PICKS = [
  { id: 'beet-sliders', image: '/img/bowl-veggie.jpg', chef: 'Riya' },
  { id: 'tofu-bhel', image: '/img/broccoli-bowl.jpg', chef: 'Mrunal' },
  { id: 'blueberry-smoothie', image: '/img/smoothie-glass.jpg', chef: 'Tanisha' },
  { id: 'quinoa-upma', image: '/img/salad-bowl.jpg', chef: 'Sudeshna' },
];

const JUNK_SWAPS = [
  { id: 'weeknight-pizza', title: 'Weeknight pizza', image: '/img/pizza.jpg' },
  { id: 'beet-sliders', title: 'Beet sliders', image: '/img/burger.jpg' },
];

const INGREDIENT_CHIPS = ['Eggs', 'Mushrooms', 'Beetroot', 'Rava', 'Curd', 'Spinach'];

function greetingByHour(): { line: string; cue: string } {
  const hour = new Date().getHours();
  if (hour < 12) return { line: 'Good morning', cue: 'Quick campus breakfast check' };
  if (hour < 17) return { line: 'Good afternoon', cue: 'Between-classes meal check' };
  if (hour < 22) return { line: 'Good evening', cue: 'Tonight’s dinner call' };
  return { line: 'Late night', cue: '10-minute hostel kitchen check' };
}

/** Home — greeting, Tonight's Call hero, streak, fridge scan CTA, community & junk swaps. */
export default function HomeScreen() {
  const { state, openRecipe, go, setSearchQuery } = useApp();
  const [query, setQuery] = useState('');
  const [scanning, setScanning] = useState(false);
  const [streak, setStreak] = useState<number | null>(null);

  // The streak banner reads the real log instead of asserting a number.
  useEffect(() => {
    let alive = true;
    api
      .logs(31)
      .then((res) => {
        if (alive) setStreak(res.streak);
      })
      .catch(() => {
        if (alive) setStreak(0);
      });
    return () => {
      alive = false;
    };
  }, []);
  const firstName = state.userName.split(' ')[0];
  const { line, cue } = greetingByHour();
  const featured = recipeById(state.activeRecipeId);
  const availableCount = state.stock.filter((s) => s.available).length;

  const submitSearch = (event: FormEvent) => {
    event.preventDefault();
    setSearchQuery(query.trim());
    go('discover');
  };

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
          <div className="home__greet">
            <span className="home__eyebrow">{cue}</span>
            <h1 className="display">
              {line}, {firstName}!
            </h1>
          </div>
          <Avatar interactive label="Profile" onClick={() => go('profile')} />
        </header>

        <form className="pad home__search-row" onSubmit={submitSearch}>
          <Field
            value={query}
            onChange={setQuery}
            placeholder='search for "italian healthy"'
            ariaLabel="Search recipes"
          />
        </form>

        <div className="pad">
          <button type="button" className="tonight-card" onClick={() => go('fork')}>
            <img src={featured.image} alt="" className="tonight-card__thumb" />
            <span className="tonight-card__copy">
              <span className="tonight-card__kicker">
                <Icon name="star" size={11} /> Tonight&rsquo;s call
              </span>
              <span className="tonight-card__title">Cook {featured.title} or order?</span>
              <span className="tonight-card__sub">
                {availableCount} items ready · time &amp; gap check
              </span>
            </span>
            <span className="tonight-card__go" aria-hidden="true">
              <Icon name="arrow-right" size={16} />
            </span>
          </button>
        </div>

        <button type="button" className="banner pad-x" onClick={() => go('track')}>
          <span className="banner__text">
            <strong className="banner__title">
              {streak && streak > 0 ? 'Nice streak!' : 'Start your streak'}
            </strong>
            <span className="banner__sub">
              {streak === null
                ? 'Loading your cooking log…'
                : streak > 0
                  ? `You have cooked healthy meals for ${streak} ${streak === 1 ? 'day' : 'days'}`
                  : 'Log your first home-cooked meal today'}
            </span>
          </span>
          <Swoosh width={104} thickness={4.5} />
        </button>

        <section className="pad section">
          <SectionHead title="Explore community recipes" />
          <div className="hscroll">
            {COMMUNITY_PICKS.map((pick) => (
              <button
                type="button"
                key={pick.id}
                className="community-card"
                onClick={() => openRecipe(pick.id)}
              >
                <img src={pick.image} alt="" className="community-card__img" />
                <span className="community-card__chef" aria-hidden="true">
                  {pick.chef.slice(0, 1)}
                </span>
                <span className="sr-only">{pick.chef}&rsquo;s {RECIPES.find((r) => r.id === pick.id)?.title}</span>
              </button>
            ))}
          </div>
        </section>

        <div className="pad">
          <button type="button" className="fridge" onClick={() => setScanning(true)}>
            <span className="fridge__copy">
              <strong className="fridge__title">
                What&rsquo;s in your fridge?
                <br />
                Let&rsquo;s cook
              </strong>
              <span className="fridge__sub">Scan to update your stock</span>
            </span>
            <span className="fridge__scan" aria-hidden="true">
              <Icon name="scan" size={24} />
            </span>
          </button>
        </div>

        <section className="pad section">
          <SectionHead title="Recipes to replace your daily junk" />
          <div className="duo">
            {JUNK_SWAPS.map((swap) => (
              <button type="button" key={swap.id} className="duo__item" onClick={() => openRecipe(swap.id)}>
                <span className="duo__frame">
                  <img src={swap.image} alt="" className="photo" />
                </span>
                <span className="duo__label">{swap.title}</span>
              </button>
            ))}
          </div>
        </section>

        <section className="pad section">
          <SectionHead
            title="Search by ingredients"
            action={
              <Btn size="sm" variant="secondary" icon="plus" onClick={() => go('stocklist')}>
                Add
              </Btn>
            }
          />
          <div className="chips">
            {INGREDIENT_CHIPS.map((chip) => (
              <button
                type="button"
                key={chip}
                className="chip"
                onClick={() => {
                  setSearchQuery(chip);
                  go('discover');
                }}
              >
                {chip}
              </button>
            ))}
          </div>
        </section>
      </div>

      <TabBar active="home" />
      <div className="homebar" />
      {scanning ? <ScanSheet onClose={() => setScanning(false)} /> : null}
    </div>
  );
}
