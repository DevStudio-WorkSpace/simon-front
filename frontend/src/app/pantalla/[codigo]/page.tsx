'use client';

import React from 'react';
import { useParams } from 'next/navigation';
import { ScreenContainer } from '../../../presentation/components/layout/ScreenContainer';
import { SlideRenderer } from '../../../presentation/components/slides/SlideRenderer';
import {
  selectCurrentView,
  useScreenPlayerStore,
} from '../../../application/store/screenPlayerStore';

export default function PantallaPage() {
  const params = useParams();
  const screenCode = (params?.codigo as string) || 'TV-SALA-01';
  const currentView = useScreenPlayerStore(selectCurrentView);
  const title = currentView?.title || 'SIMON';

  return (
    <ScreenContainer title={title} screenCode={screenCode}>
      <SlideRenderer />
    </ScreenContainer>
  );
}
