import { useState } from "react";
import { trainedToday, useStore } from "../store";
import type { Design } from "../themes";
import Home from "../screens/Home";
import Workout from "../screens/Workout";
import Progress from "../screens/Progress";
import Coach from "../screens/Coach";
import Profile from "../screens/Profile";
import Onboarding from "../screens/Onboarding";
import { ChartIcon, ChatIcon, HomeIcon, UserIcon } from "./Icons";

type Tab = "home" | "progress" | "coach" | "profile";

const tabs: { id: Tab; label: string; Icon: typeof HomeIcon }[] = [
  { id: "home", label: "היום", Icon: HomeIcon },
  { id: "progress", label: "התקדמות", Icon: ChartIcon },
  { id: "coach", label: "מאמן", Icon: ChatIcon },
  { id: "profile", label: "פרופיל", Icon: UserIcon },
];

function StatusBar() {
  return (
    <div className="status-bar" aria-hidden>
      <span>9:41</span>
      <span className="status-icons">
        <svg width="17" height="11" viewBox="0 0 17 11">
          <rect x="0" y="7" width="3" height="4" rx="1" fill="currentColor" />
          <rect x="4.5" y="5" width="3" height="6" rx="1" fill="currentColor" />
          <rect x="9" y="2.5" width="3" height="8.5" rx="1" fill="currentColor" />
          <rect x="13.5" y="0" width="3" height="11" rx="1" fill="currentColor" />
        </svg>
        <svg width="25" height="12" viewBox="0 0 25 12">
          <rect x="0.5" y="0.5" width="21" height="11" rx="3" fill="none" stroke="currentColor" opacity=".5" />
          <rect x="2" y="2" width="16" height="8" rx="1.6" fill="currentColor" />
          <rect x="22.5" y="4" width="2" height="4" rx="1" fill="currentColor" opacity=".5" />
        </svg>
      </span>
    </div>
  );
}

export default function FitnessApp({ design }: { design: Design }) {
  const [tab, setTab] = useState<Tab>("home");
  const [workoutOpen, setWorkoutOpen] = useState(false);
  const [onboardingOpen, setOnboardingOpen] = useState(false);
  const completedToday = trainedToday(useStore());

  return (
    <div className={`app theme-${design.id}`} dir="rtl" lang="he">
      <div className="app-bg" aria-hidden />
      <StatusBar />
      <main className={`screen screen-${tab}`}>
        {tab === "home" && (
          <Home
            layout={design.layout}
            designId={design.id}
            completedToday={completedToday}
            onStart={() => setWorkoutOpen(true)}
            onAskCoach={() => setTab("coach")}
          />
        )}
        {tab === "progress" && <Progress />}
        {tab === "coach" && <Coach />}
        {tab === "profile" && <Profile onOnboarding={() => setOnboardingOpen(true)} />}
      </main>

      <nav className="tabbar" aria-label="ניווט ראשי">
        {tabs.map(({ id, label, Icon }) => (
          <button
            key={id}
            className={`tab ${tab === id ? "is-active" : ""}`}
            onClick={() => setTab(id)}
            aria-current={tab === id ? "page" : undefined}
          >
            <Icon size={22} />
            <span>{label}</span>
          </button>
        ))}
      </nav>

      {workoutOpen && (
        <div className="overlay">
          <Workout onClose={() => setWorkoutOpen(false)} onComplete={() => {}} />
        </div>
      )}
      {onboardingOpen && (
        <div className="overlay">
          <Onboarding onClose={() => setOnboardingOpen(false)} />
        </div>
      )}
    </div>
  );
}
