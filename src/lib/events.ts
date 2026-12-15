/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface SeasonalEvent {
  id: string;
  title: string;
  subtitle: string;
  icon: string;
  targetLines: number;
  rewardStars: number;
}

export const SEASONAL_EVENTS: SeasonalEvent[] = [
  {
    id: 'winter_frost_2026',
    title: 'Winter Frost Festival',
    subtitle: 'Clear 10 lines in any mode to earn bonus stars & a relic',
    icon: '❄️',
    targetLines: 10,
    rewardStars: 50,
  },
  {
    id: 'new_year_blast_2027',
    title: 'New Year Blast',
    subtitle: 'Clear 15 lines in any mode for a celebration chest',
    icon: '🎆',
    targetLines: 15,
    rewardStars: 75,
  },
  {
    id: 'diwali_lights',
    title: 'Diwali Light Festival',
    subtitle: 'Clear 12 lines to light up the temple lamps',
    icon: '🪔',
    targetLines: 12,
    rewardStars: 60,
  },
];

export function getActiveSeasonalEvent(now = new Date()): SeasonalEvent {
  const month = now.getMonth() + 1; // 1..12
  if (month === 12) return SEASONAL_EVENTS[0];
  if (month === 1) return SEASONAL_EVENTS[1];
  if (month === 10 || month === 11) return SEASONAL_EVENTS[2];
  return SEASONAL_EVENTS[month % SEASONAL_EVENTS.length];
}
