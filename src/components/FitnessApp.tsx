import { useState } from "react";
import type { ProgramWorkout } from "../data";
import { nextWorkout, trainedToday, useStore } from "../store";
import { design } from "../themes";
import Home from "../screens/Home";
import Workout from "../screens/Workout";
import Progress from "../screens/Progress";
import Profile from "../screens/Profile";
import MusclePicker from "../screens/MusclePicker";
import { ChartIcon, HomeIcon, UserIcon } from "./Icons";

type Tab = "home" | "progress" | "profile";

const tabs: { id: Tab; label: string; Icon: typeof HomeIcon }[] = [
  { id: "home", label: "היום", Icon: HomeIcon },
  { id: "progress", label: "התקדמות", Icon: ChartIcon },
  { id: "profile", label: "פרופיל", Icon: UserIcon },
];

export default function FitnessApp() {
  const [tab, setTab] = useState<Tab>("home");
  const [activeWorkout, setActiveWorkout] = useState<ProgramWorkout | null>(null);
  const [pickerOpen, setPickerOpen] = useState(false);
  const store = useStore();
  const completedToday = trainedToday(store);

  return (
    <div className={`app theme-${design.id}`} dir="rtl" lang="he">
      {store.muscles.length === 0 ? (
        <MusclePicker />
      ) : (
        <>
      <div className="app-bg" aria-hidden />
      <main className={`screen screen-${tab}`}>
        {tab === "home" && (
          <Home
            completedToday={completedToday}
            onStart={() => setActiveWorkout(nextWorkout(store))}
            onEditPlan={() => setPickerOpen(true)}
          />
        )}
        {tab === "progress" && <Progress />}
        {tab === "profile" && <Profile onEditPlan={() => setPickerOpen(true)} />}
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

      {activeWorkout && (
        <div className="overlay">
          <Workout workout={activeWorkout} onClose={() => setActiveWorkout(null)} onComplete={() => {}} />
        </div>
      )}
      {pickerOpen && (
        <div className="overlay">
          <MusclePicker onClose={() => setPickerOpen(false)} />
        </div>
      )}
        </>
      )}
    </div>
  );
}
