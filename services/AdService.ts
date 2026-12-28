import { getAdMobConfig, getActiveAdMobUnits, PRODUCTION_ADMOB_VALUES, TEST_ADMOB_VALUES } from './admobConfig';

/**
 * AdService is intentionally a safe no-op in consumer & Fire OS / Android releases.
 * No third-party ad SDKs or simulated ad creatives are loaded or displayed.
 */
export class AdService {
  static getValues() {
    return getActiveAdMobUnits();
  }

  static getProductionValues() {
    return PRODUCTION_ADMOB_VALUES;
  }

  static getTestValues() {
    return TEST_ADMOB_VALUES;
  }

  static getConfig() {
    return getAdMobConfig();
  }

  static async initialize(): Promise<void> {
    return;
  }

  static async showBanner(): Promise<void> {
    return;
  }

  static async showInterstitial(): Promise<void> {
    return;
  }

  static async showRewarded(): Promise<void> {
    return;
  }
}
