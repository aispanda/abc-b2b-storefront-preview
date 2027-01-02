import React from 'react';
import { AnalyticsDashboard } from '../components/analytics/AnalyticsDashboard.jsx';

export default { title: 'Analytics/Dashboard' };
export const OperationsDbOps = {
  render: (args) => <AnalyticsDashboard dashboardId={args.dashboardId || 'DB-OPS'} />,
  args: { dashboardId: 'DB-OPS' },
};
