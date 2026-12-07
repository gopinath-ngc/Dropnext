import React from 'react';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import { HeroSection } from '@/components/landing/HeroSection';
import { FeaturesGrid } from '@/components/landing/FeaturesGrid';
import { HowItWorks } from '@/components/landing/HowItWorks';
import { ConnectionModes } from '@/components/landing/ConnectionModes';
import { PrivacySection } from '@/components/landing/PrivacySection';
import { FaqSection } from '@/components/landing/FaqSection';

export const LandingPage: React.FC = () => {
  return (
    <div className="flex min-h-screen flex-col bg-dn-bg">
      <Navbar />
      <main className="flex-1">
        <HeroSection />
        <FeaturesGrid />
        <HowItWorks />
        <ConnectionModes />
        <PrivacySection />
        <FaqSection />
      </main>
      <Footer />
    </div>
  );
};
