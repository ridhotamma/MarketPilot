export const REPORT_TABS = ['overview', 'trends', 'buyers', 'pricing', 'locations', 'action', 'sources'] as const;
export type ReportTab = (typeof REPORT_TABS)[number];

export const REPORT_TAB_LABELS: Record<ReportTab, string> = {
  overview: 'Overview',
  trends: 'Trends & Signals',
  buyers: 'Buyers',
  pricing: 'Pricing & Costs',
  locations: 'Locations',
  action: 'Action Plan',
  sources: 'Sources',
};
