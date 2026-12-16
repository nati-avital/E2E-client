import { useState } from "react";
import type { ProgramWorkout } from "../data";
import { isOnboarded, nextWorkout, prepareWorkout, trainedToday, useStore } from "../store";
import { useTheme } from "../themes";
import Home from "../screens/Home";
import Workout from "../screens/Workout";
import Progress from "../screens/Progress";
import Profile from "../screens/Profile";
import MusclePicker from "../screens/MusclePicker";
import Onboarding from "../screens/Onboarding";
import Welcome from "../screens/Welcome";
import { useSync } from "../sync";
import { ChartIcon, HomeIcon, UserIcon } from "./Icons";
import { isRtl, t, useLang } from "../i18n";

type Tab = "home" | "progress" | "profile";

const tabs: { id: Tab; label: string; Icon: typeof HomeIcon }[] = [
  { id: "home", label: "היום", Icon: HomeIcon }, // i18n-key
  { id: "progress", label: "התקדמות", Icon: ChartIcon }, // i18n-key
  { id: "profile", label: "פרופיל", Icon: UserIcon }, // i18n-key
];

export default function FitnessApp() {
  const [tab, setTab] = useState<Tab>("home");
  const [activeWorkout, setActiveWorkout] = useState<ProgramWorkout | null>(null);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [onboardingOpen, setOnboardingOpen] = useState(false);
  const theme = useTheme();
  useLang(); // מרענן את כל המסכים כשהשפה משתנה
  const store = useStore();
  const sync = useSync();
  const completedToday = trainedToday(store);

  return (
    <div className={`app theme-${theme.id}`} dir={isRtl() ? "rtl" : "ltr"} lang={isRtl() ? "he" : "en"}>
      {!isOnboarded(store) ? (
        // מסך הפתיחה הוא הראשון שרואים. רק מי שכבר מחוברת וטוענת נתונים רואה טעינה
        !store.welcomed && !sync.email && sync.status !== "syncing" ? (
          <Welcome />
        ) : sync.status === "loading" || sync.status === "syncing" ? (
          <div className="splash" role="status" aria-label={t("טוען")}>
            <span className="splash-ring" aria-hidden />
          </div>
        ) : (
          <Onboarding />
        )
      ) : (
        <>
      <a className="skip-link" href="#main">
        {t("דילוג לתוכן")}
      </a>
      <div className="app-bg" aria-hidden />
      <main id="main" tabIndex={-1} className={`screen screen-${tab}`}>
        {tab === "home" && (
          <Home
            completedToday={completedToday}
            onStart={() => {
              const w = nextWorkout(store);
              if (w) setActiveWorkout(prepareWorkout(w, store));
            }}
            onEditPlan={() => setPickerOpen(true)}
          />
        )}
        {tab === "progress" && <Progress />}
        {tab === "profile" && <Profile onEditPlan={() => setPickerOpen(true)} onEditQuiz={() => setOnboardingOpen(true)} />}
      </main>

      <nav className="tabbar" aria-label={t("ניווט ראשי")}>
        {tabs.map(({ id, label, Icon }) => (
          <button
            key={id}
            className={`tab ${tab === id ? "is-active" : ""}`}
            onClick={() => setTab(id)}
            aria-current={tab === id ? "page" : undefined}
          >
            <Icon size={22} />
            <span>{t(label)}</span>
          </button>
        ))}
      </nav>

      {activeWorkout && (
        <div className="overlay">
          <Workout workout={activeWorkout} onClose={() => setActiveWorkout(null)} onComplete={() => {}} />
        </div>
      )}
      {onboardingOpen && (
        <div className="overlay">
          <Onboarding onClose={() => setOnboardingOpen(false)} />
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
