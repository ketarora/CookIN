import { useEffect, useState, type ComponentType } from 'react';
import { AppProvider, useApp } from './app/store';
import Toast from './components/Toast';
import SplashScreen from './screens/SplashScreen';
import CarouselScreen from './screens/CarouselScreen';
import CommunitiesScreen from './screens/CommunitiesScreen';
import PlanPickScreen from './screens/PlanPickScreen';
import LoginScreen from './screens/LoginScreen';
import SignupScreen from './screens/SignupScreen';
import HomeScreen from './screens/HomeScreen';
import DiscoverScreen from './screens/DiscoverScreen';
import StocklistScreen from './screens/StocklistScreen';
import RecipeDetailScreen from './screens/RecipeDetailScreen';
import MealPlanScreen from './screens/MealPlanScreen';
import CookModeScreen from './screens/CookModeScreen';
import CookedScreen from './screens/CookedScreen';
import TrackScreen from './screens/TrackScreen';
import MonthlyScreen from './screens/MonthlyScreen';
import ArticlesScreen from './screens/ArticlesScreen';
import ArticleDetailScreen from './screens/ArticleDetailScreen';
import ShopListScreen from './screens/ShopListScreen';
import ProfileScreen from './screens/ProfileScreen';
import ForkScreen from './screens/ForkScreen';
import CartScreen from './screens/CartScreen';
import ReceiptScreen from './screens/ReceiptScreen';
import type { Scene } from './app/types';

const SCENES: Record<Scene, ComponentType> = {
  splash: SplashScreen,
  carousel: CarouselScreen,
  communities: CommunitiesScreen,
  planPick: PlanPickScreen,
  login: LoginScreen,
  signup: SignupScreen,
  home: HomeScreen,
  discover: DiscoverScreen,
  stocklist: StocklistScreen,
  recipe: RecipeDetailScreen,
  plan: MealPlanScreen,
  cook: CookModeScreen,
  cooked: CookedScreen,
  track: TrackScreen,
  monthly: MonthlyScreen,
  articles: ArticlesScreen,
  article: ArticleDetailScreen,
  shoplist: ShopListScreen,
  profile: ProfileScreen,
  fork: ForkScreen,
  cart: CartScreen,
  receipt: ReceiptScreen,
};

/** Fits the 390×844 phone frame into whatever viewport the prototype is opened in. */
function useDeviceScale() {
  const [scale, setScale] = useState(1);

  useEffect(() => {
    const measure = () => {
      if (window.innerWidth <= 480) {
        setScale(1);
        return;
      }
      const next = Math.min(1, (window.innerWidth - 32) / 390, (window.innerHeight - 56) / 844);
      setScale(Number(next.toFixed(4)));
    };
    measure();
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, []);

  return scale;
}

/** Renders the active scene inside the phone canvas (or full-bleed with ?frameless). */
function Shell() {
  const { state } = useApp();
  const Screen = SCENES[state.route];
  const scale = useDeviceScale();
  const frameless = typeof window !== 'undefined' && window.location.search.includes('frameless');

  if (frameless) {
    return (
      <div style={{ margin: 0, padding: 0, width: 390, height: 844, overflow: 'hidden', background: '#fff' }}>
        <div className="device__screen" style={{ width: 390, height: 844, borderRadius: 0 }}>
          <Screen key={state.route} />
          <Toast />
        </div>
      </div>
    );
  }

  return (
    <div className="stage">
      <div className="device-wrap" style={{ width: 390 * scale, height: 844 * scale }}>
        <div className="device" style={{ transform: `scale(${scale})` }}>
          <div className="device__screen">
            <span className="device__island" aria-hidden="true" />
            <Screen key={state.route} />
            <Toast />
          </div>
          <span className="device__meta">Cook in · interactive prototype</span>
        </div>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <AppProvider>
      <Shell />
    </AppProvider>
  );
}
