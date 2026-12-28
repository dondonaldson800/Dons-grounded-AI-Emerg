import React from 'react';
import { SubscriptionTier } from '../types';

export interface AdProps {
  appKey?: string;
  appName?: string;
  tier?: SubscriptionTier;
  slot?: 'banner_top' | 'banner_bottom' | 'inline' | 'interstitial';
  onAdClosed?: () => void;
}

/**
 * Consumer & Fire OS / Android builds do not display simulated sponsor banners
 * or load third-party ad networks.
 */
export const AdBanner: React.FC<AdProps> = () => {
  return null;
};

export const InterstitialAdModal: React.FC<{
  isOpen: boolean;
  appKey?: string;
  onClose: () => void;
}> = () => {
  return null;
};

export default AdBanner;
