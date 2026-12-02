'use client';

import React from 'react';
import { useShallow } from 'zustand/react/shallow';
import type { PunctualityPeriodData } from '../../../domain/models';
import {
  selectCurrentView,
  useScreenPlayerStore,
} from '../../../application/store/screenPlayerStore';
import { ServicesSlide } from './ServicesSlide';
import { PunctualitySlide } from './PunctualitySlide';
import { PunctualityPeriodSlide } from './PunctualityPeriodSlide';
import { RankingSlide } from './RankingSlide';
import { GoalSlide } from './GoalSlide';
import { AnnouncementSlide } from './AnnouncementSlide';
import { ActivitiesSlide } from './ActivitiesSlide';

function emptyPeriod(periodLabel: string): PunctualityPeriodData {
  return {
    periodLabel,
    summary: {
      periodLabel,
      onTimeCount: 0,
      tardinessCount: 0,
      absenceCount: 0,
      totalScheduled: 0,
      attendanceRate: 0,
      punctualityRate: 0,
    },
    people: [],
    trend: [],
  };
}

export function getSlideTitle(_slideIndex?: number): string {
  const store = useScreenPlayerStore.getState();
  const currentView = store.getCurrentView();
  if (currentView) return currentView.title;
  return 'SIMON';
}

export const SlideRenderer: React.FC = () => {
  const { data, currentView } = useScreenPlayerStore(
    useShallow((state) => ({ data: state.data, currentView: selectCurrentView(state) })),
  );

  if (!data || !currentView) return null;

  switch (currentView.tipo) {
    case 'servicios':
      return <ServicesSlide metrics={data.services.metrics} services={data.services.items} />;
    case 'puntualidad':
      return <PunctualitySlide data={data.punctuality} />;
    case 'puntualidad_semana':
      return <PunctualityPeriodSlide data={data.punctualityWeek ?? emptyPeriod('Semana')} />;
    case 'puntualidad_mes':
      return <PunctualityPeriodSlide data={data.punctualityMonth ?? emptyPeriod('Mes')} />;
    case 'ranking':
      return (
        <RankingSlide monthName={data.ranking.monthName} contributors={data.ranking.contributors} />
      );
    case 'meta':
      return <GoalSlide data={data.goal} />;
    case 'anuncio':
      return <AnnouncementSlide announcements={data.announcements} />;
    case 'actividades':
      return <ActivitiesSlide data={data.activities} />;
    default:
      return <ServicesSlide metrics={data.services.metrics} services={data.services.items} />;
  }
};
