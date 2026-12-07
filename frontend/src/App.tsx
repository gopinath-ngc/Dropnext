import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { TransferProvider } from '@/context/TransferContext';
import { LandingPage } from '@/pages/LandingPage';
import { CreateTransferPage } from '@/pages/CreateTransferPage';
import { JoinTransferPage } from '@/pages/JoinTransferPage';
import { TransferProgressPage } from '@/pages/TransferProgressPage';
import { TransferCompletedPage } from '@/pages/TransferCompletedPage';
import { TransferHistoryPage } from '@/pages/TransferHistoryPage';
import { NearbyDevicesPage } from '@/pages/NearbyDevicesPage';
import { SettingsPage } from '@/pages/SettingsPage';
import { AboutPage } from '@/pages/AboutPage';

export const App: React.FC = () => {
  return (
    <TransferProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/send" element={<CreateTransferPage />} />
          <Route path="/receive" element={<JoinTransferPage />} />
          <Route path="/transfer" element={<TransferProgressPage />} />
          <Route path="/completed" element={<TransferCompletedPage />} />
          <Route path="/history" element={<TransferHistoryPage />} />
          <Route path="/nearby" element={<NearbyDevicesPage />} />
          <Route path="/settings" element={<SettingsPage />} />
          <Route path="/about" element={<AboutPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </TransferProvider>
  );
};

export default App;
