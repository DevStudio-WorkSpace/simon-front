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

  let content: React.ReactNode;
  switch (currentView.tipo) {
    case 'servicios':
      content = <ServicesSlide metrics={data.services.metrics} services={data.services.items} />;
      break;
    case 'puntualidad':
      content = <PunctualitySlide data={data.punctuality} />;
      break;
    case 'puntualidad_semana':
      content = <PunctualityPeriodSlide data={data.punctualityWeek ?? emptyPeriod('Semana')} />;
      break;
    case 'puntualidad_mes':
      content = <PunctualityPeriodSlide data={data.punctualityMonth ?? emptyPeriod('Mes')} />;
      break;
    case 'ranking':
      content = (
        <RankingSlide monthName={data.ranking.monthName} contributors={data.ranking.contributors} />
      );
      break;
    case 'meta':
      content = <GoalSlide data={data.goal} />;
      break;
    case 'anuncio':
      content = <AnnouncementSlide announcements={data.announcements} />;
      break;
    case 'actividades':
      content = <ActivitiesSlide data={data.activities} />;
      break;
    default:
      content = <ServicesSlide metrics={data.services.metrics} services={data.services.items} />;
  }

  return (
    <div key={currentView.tipo} className="animate-tv-slide flex min-h-0 w-full flex-1 flex-col">
      {content}
    </div>
  );
};
