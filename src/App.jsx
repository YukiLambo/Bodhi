import { AppProvider, useApp } from './store/AppStore';
import BottomNav from './components/BottomNav';
import Toast from './components/Toast';
import Award from './components/Award';
import Home from './pages/Home';
import Scriptures from './pages/Scriptures';
import Discover from './pages/Discover';
import Settings from './pages/Settings';
import About from './pages/About';
import Plans from './pages/Plans';
import Mine from './pages/Mine';
import Remind from './pages/Remind';
import Give from './pages/Give';
import Quiz from './pages/Quiz';
import { useReminders } from './lib/reminders';

const PAGES = { home: Home, scriptures: Scriptures, knowledge: Scriptures, journal: Home, discover: Discover, settings: Settings, about: About, plans: Plans, mine: Mine, remind: Remind, give: Give, quiz: Quiz };

function Shell() {
  const app = useApp();
  const { nav } = app;
  useReminders(app);
  const Page = PAGES[nav.tab] || Home;
  return (
    <>
      <main key={nav.tab} className="relative z-10 mx-auto w-full max-w-xl px-5 pb-[calc(env(safe-area-inset-bottom)+110px)] animate-fadeIn">
        <Page />
      </main>
      <BottomNav />
      <Toast />
      <Award />
    </>
  );
}

export default function App() {
  return (
    <AppProvider>
      <Shell />
    </AppProvider>
  );
}
