import { afterEach, describe, expect, it, vi } from 'vitest';
import { mockActivities, mockPunctuality } from '../../infrastructure/mocks';
import { recalculateActivities } from '../../lib/activitiesStorage';
import { computeMonthlyGoal } from '../../lib/goalStorage';
import {
  arrivalsForDate,
  computePunctuality,
  PUNCTUALITY_STORAGE_KEY,
} from '../../lib/punctualityStorage';
import { useScreenPlayerStore } from './screenPlayerStore';

describe('Reloj de rotación de TV', () => {
  afterEach(() => {
    useScreenPlayerStore.setState(useScreenPlayerStore.getInitialState());
    localStorage.removeItem('simon-screen-control');
    vi.restoreAllMocks();
  });

  it('mide el tiempo real, respeta las pausas superpuestas y reinicia al cambiar de vista', () => {
    const clock = vi.spyOn(performance, 'now').mockReturnValue(0);
    const { goToSlide, tick, setPause, setEditingServices } = useScreenPlayerStore.getState();
    useScreenPlayerStore.setState({ isLoading: false });
    goToSlide(1);
    const duration = useScreenPlayerStore.getState().secondsPerSlide * 1000;

    clock.mockReturnValue(duration / 4);
    tick();
    expect(useScreenPlayerStore.getState().progressPercent).toBe(25);

    clock.mockReturnValue(duration / 2);
    setEditingServices(true);
    setPause(true);
    clock.mockReturnValue(duration);
    setEditingServices(false);
    tick();
    expect(useScreenPlayerStore.getState().progressPercent).toBe(50);
    expect(useScreenPlayerStore.getState().currentSlide).toBe(1);

    setPause(false);
    clock.mockReturnValue(1.5 * duration - 1);
    tick();
    expect(useScreenPlayerStore.getState().currentSlide).toBe(1);

    clock.mockReturnValue(1.5 * duration);
    tick();
    expect(useScreenPlayerStore.getState().currentSlide).toBe(2);
    expect(useScreenPlayerStore.getState().progressPercent).toBe(0);
  });

  it('reinicia el progreso al volver a la misma vista mientras sigue pausada', () => {
    const clock = vi.spyOn(performance, 'now').mockReturnValue(0);
    const { goToSlide, setPause, tick } = useScreenPlayerStore.getState();
    useScreenPlayerStore.setState({ isLoading: false });
    goToSlide(1);
    clock.mockReturnValue(2000);
    setPause(true);
    expect(useScreenPlayerStore.getState().progressPercent).toBeGreaterThan(0);

    goToSlide(1);
    clock.mockReturnValue(5000);
    tick();
    expect(useScreenPlayerStore.getState().rotationClock.startedAt).toBeNull();
    expect(useScreenPlayerStore.getState().progressPercent).toBe(0);
  });

  it('guarda el tema de la pantalla principal en localStorage', () => {
    useScreenPlayerStore.getState().setTheme('dark');
    expect(useScreenPlayerStore.getState().theme).toBe('dark');
    expect(localStorage.getItem('simon-screen-theme')).toBe('dark');

    useScreenPlayerStore.getState().setTheme('light');
    expect(useScreenPlayerStore.getState().theme).toBe('light');
    expect(localStorage.getItem('simon-screen-theme')).toBe('light');
  });

  it('calcula automáticamente a tiempo, tardanzas y minutos según entrada y tolerancia', () => {
    const computed = computePunctuality(
      [
        { position: 1, technicianName: 'Billy', arrivalTime: '8:50' },
        { position: 2, technicianName: 'Darwin', arrivalTime: '9:05' },
        { position: 3, technicianName: 'Tarde 1', arrivalTime: '9:06' },
        { position: 4, technicianName: 'Tarde 2', arrivalTime: '9:20' },
      ],
      {
        ...mockPunctuality,
        improvementNotice: {
          ...mockPunctuality.improvementNotice,
          entryTime: '9:00',
          toleranceTime: '9:05',
        },
      },
    );

    expect(computed.onTimeList.map((r) => r.technicianName)).toEqual(['Billy', 'Darwin']);
    expect(computed.onTimeCount).toBe(2);
    expect(computed.totalTeamCount).toBe(4);
    expect(computed.tardinessCountToday).toBe(2);
    expect(computed.totalTardinessMinutes).toBe(26);
    expect(computed.anonymousTardinessBadge).toBe(2);

    useScreenPlayerStore.getState().updatePunctuality(computed);
    const saved = JSON.parse(localStorage.getItem(PUNCTUALITY_STORAGE_KEY) || '{}');
    expect(saved.tardinessCountToday).toBe(2);
    expect(saved.totalTardinessMinutes).toBe(26);

    useScreenPlayerStore.getState().resetPunctuality();
    expect(localStorage.getItem(PUNCTUALITY_STORAGE_KEY)).toBeNull();
  });

  it('filtra las llegadas por fecha seleccionada', () => {
    const all = [
      { position: 1, technicianName: 'Billy', arrivalTime: '8:45', arrivalDate: '2026-12-02' },
      { position: 2, technicianName: 'York', arrivalTime: '8:50', arrivalDate: '2026-12-01' },
      { position: 3, technicianName: 'Jean', arrivalTime: '8:55' },
    ];

    expect(arrivalsForDate(all, '2026-12-02', '2026-12-02').map((r) => r.technicianName)).toEqual([
      'Billy',
      'Jean',
    ]);
    expect(arrivalsForDate(all, '2026-12-01', '2026-12-02').map((r) => r.technicianName)).toEqual([
      'York',
    ]);
  });

  it('sincroniza comandos del control remoto en localStorage sin Supabase', async () => {
    await useScreenPlayerStore.getState().syncControl(true);
    useScreenPlayerStore.getState().setPause(true);
    useScreenPlayerStore.getState().goToSlide(3);

    const saved = JSON.parse(localStorage.getItem('simon-screen-control') || '{}');
    expect(saved.isPaused).toBe(true);
    expect(saved.currentViewId).toBe(useScreenPlayerStore.getState().getCurrentView().id);
  });

  it('guarda mensajes manuales de marquesina en localStorage', () => {
    useScreenPlayerStore.getState().updateTickerItems([
      {
        id: 'manual-1',
        type: 'anuncio',
        text: 'Aviso de prueba',
        origin: 'manual',
        startsAt: '2026-12-03T08:00:00Z',
        endsAt: '2026-12-03T18:00:00Z',
        active: true,
      },
    ]);

    const saved = JSON.parse(localStorage.getItem('simon-ticker-items') || '[]');
    expect(saved).toHaveLength(1);
    expect(saved[0].text).toBe('Aviso de prueba');
    localStorage.removeItem('simon-ticker-items');
  });

  it('recalcula hitos de meta comercial y contadores de actividades internas', () => {
    const goal = computeMonthlyGoal(80, 'diciembre');
    expect(goal.currentMilestone).toBe('Hito oro alcanzado');
    expect(goal.nextMilestone).toBe('Próximo hito: meta al 100%');
    expect(goal.milestones.filter((m) => m.reached)).toHaveLength(3);

    useScreenPlayerStore.getState().updateGoal(goal);
    const savedGoal = JSON.parse(localStorage.getItem('simon-goal-data') || '{}');
    expect(savedGoal.progressPercentage).toBe(80);
    localStorage.removeItem('simon-goal-data');

    const updatedActivities = recalculateActivities({
      ...mockActivities,
      activities: [
        ...mockActivities.activities,
        {
          id: 'act-extra',
          technicianName: 'York',
          activityTitle: 'Revisar multímetro',
          state: 'en_curso',
          nextStep: 'Calibrar',
        },
      ],
    });
    expect(updatedActivities.inProgressCount).toBe(3);

    useScreenPlayerStore.getState().updateActivities(updatedActivities);
    const savedAct = JSON.parse(localStorage.getItem('simon-activities-data') || '{}');
    expect(savedAct.inProgressCount).toBe(3);
    localStorage.removeItem('simon-activities-data');
  });

  it('mantiene el tema oscuro al sincronizar control en modo local', async () => {
    localStorage.removeItem('simon-screen-control');
    localStorage.removeItem('simon-screen-theme');

    await useScreenPlayerStore.getState().syncControl(true);
    useScreenPlayerStore.getState().setPause(true);
    useScreenPlayerStore.getState().setTheme('dark');

    expect(useScreenPlayerStore.getState().theme).toBe('dark');
    const storedControl = JSON.parse(localStorage.getItem('simon-screen-control') || '{}');
    expect(storedControl.theme).toBe('dark');

    await useScreenPlayerStore.getState().syncControl(true);
    expect(useScreenPlayerStore.getState().theme).toBe('dark');

    useScreenPlayerStore.getState().setTheme('light');
    localStorage.removeItem('simon-screen-control');
    localStorage.removeItem('simon-screen-theme');
  });
});
