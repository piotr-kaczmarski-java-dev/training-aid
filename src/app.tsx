import { signal } from '@preact/signals';
import { useEffect } from 'preact/hooks';
import { lang, t, type MsgKey } from './i18n';
import { setKeepAwake } from './platform/device';
import { data } from './store/store';
import { updateReady } from './sw-register';
import { CalendarScreen } from './ui/CalendarScreen';
import { Toast } from './ui/common';
import { DataScreen } from './ui/DataScreen';
import { HistoryScreen } from './ui/HistoryScreen';
import { Icon, type IconName } from './ui/icons';
import { PlanScreen } from './ui/PlanScreen';
import { RestTimer } from './ui/RestTimer';
import { WorkoutScreen } from './ui/WorkoutScreen';

type Tab = 'workout' | 'calendar' | 'history' | 'plan' | 'data';
const TABS: { id: Tab; icon: IconName; label: MsgKey }[] = [
  { id: 'workout', icon: 'dumbbell', label: 'nav.workout' },
  { id: 'calendar', icon: 'calendar', label: 'nav.calendar' },
  { id: 'history', icon: 'history', label: 'nav.history' },
  { id: 'plan', icon: 'plan', label: 'nav.plan' },
  { id: 'data', icon: 'data', label: 'nav.data' },
];

const tab = signal<Tab>('workout');

export function App() {
  const inSession = data.value.activeSession !== null;

  useEffect(() => {
    document.documentElement.lang = lang.value;
  }, [lang.value]);

  // Re-arm the wake lock if the app was reloaded during a session.
  useEffect(() => {
    if (inSession) setKeepAwake(data.value.settings.keepAwake);
  }, [inSession]);

  useEffect(() => window.scrollTo(0, 0), [tab.value]);

  return (
    <>
      <main>
        {tab.value === 'workout' && <WorkoutScreen />}
        {tab.value === 'calendar' && <CalendarScreen />}
        {tab.value === 'history' && <HistoryScreen />}
        {tab.value === 'plan' && <PlanScreen />}
        {tab.value === 'data' && <DataScreen />}
      </main>

      {updateReady.value && (
        <div class="update-bar">
          <span>{t('update.available')}</span>
          <button class="btn small primary" onClick={() => updateReady.value?.()}>
            {t('update.reload')}
          </button>
        </div>
      )}

      <RestTimer showIdle={inSession && tab.value === 'workout'} />
      <Toast />

      <nav class="bottom-nav" aria-label="Main">
        {TABS.map((x) => (
          <button
            key={x.id}
            class={tab.value === x.id ? 'on' : ''}
            aria-current={tab.value === x.id ? 'page' : undefined}
            onClick={() => (tab.value = x.id)}
          >
            <Icon name={x.icon} />
            <span>{t(x.label)}</span>
            {x.id === 'workout' && inSession && <span class="live-dot" aria-hidden="true" />}
          </button>
        ))}
      </nav>
    </>
  );
}
