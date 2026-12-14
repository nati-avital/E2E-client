import { useState } from "react";
import { trainedToday, useStore } from "../store";
import { design } from "../themes";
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

export default function FitnessApp() {
  const [tab, setTab] = useState<Tab>("home");
  const [workoutOpen, setWorkoutOpen] = useState(false);
  const [onboardingOpen, setOnboardingOpen] = useState(false);
  const completedToday = trainedToday(useStore());

  return (
    <div className={`app theme-${design.id}`} dir="rtl" lang="he">
      <div className="app-bg" aria-hidden />
      <main className={`screen screen-${tab}`}>
        {tab === "home" && (
          <Home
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
