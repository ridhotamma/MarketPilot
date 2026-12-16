export const REPORT_TABS = ['overview', 'trends', 'buyers', 'pricing', 'locations', 'action', 'sources'] as const;
export type ReportTab = (typeof REPORT_TABS)[number];

export const REPORT_TAB_LABELS: Record<ReportTab, string> = {
  overview: 'Overview',
  trends: 'Trends',
  buyers: 'Buyers',
  pricing: 'Pricing & costs',
  locations: 'Locations',
  action: 'Action plan',
  sources: 'Sources',
};
