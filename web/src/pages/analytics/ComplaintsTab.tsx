import { NavLink } from 'react-router-dom';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AlarmClock, ArrowRight, CheckCircle2, Clock, Inbox, MessageSquareWarning } from 'lucide-react';
import { analyticsApi } from '../../api/analyticsApi';
import { ChartCard, NoChartData, TabLoader } from '../../components/analytics/ChartCard';
import { KpiCard } from '../../components/analytics/KpiCard';
import { useAnalyticsData } from '../../hooks/useAnalyticsData';
import type { AnalyticsFilters } from '../../types/analytics';
import type { ComplaintCategory, ComplaintStatus } from '../../types/complaint';
import { CHART_COLORS, formatNumber, formatPercent, shortDate } from '../../utils/analytics';
import {
  COMPLAINT_CATEGORY_LABELS,
  COMPLAINT_STATUS_COLORS,
  COMPLAINT_STATUS_LABELS,
} from '../../utils/complaint';

// Open count, resolution time, SLA compliance and categories (FR-AN-03)
export function ComplaintsTab({ filters }: Readonly<{ filters: AnalyticsFilters }>) {
  const { data, loading } = useAnalyticsData(analyticsApi.getComplaints, filters);

  if (loading || !data) {
    return <TabLoader />;
  }
  const daily = data.daily.map((d) => ({ ...d, label: shortDate(d.date) }));
  const categories = data.byCategory.map((c) => ({
    ...c,
    name: COMPLAINT_CATEGORY_LABELS[c.key as ComplaintCategory] ?? c.key,
  }));
  const statuses = data.byStatus.map((s) => ({
    ...s,
    name: COMPLAINT_STATUS_LABELS[s.key as ComplaintStatus] ?? s.key,
    color: COMPLAINT_STATUS_COLORS[s.key as ComplaintStatus] ?? CHART_COLORS.secondary,
  }));
  const average = data.averageResolutionHours;

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <KpiCard icon={MessageSquareWarning} label="Received" value={formatNumber(data.total)} tone="slate" />
        <KpiCard
          icon={Inbox}
          label="Still open"
          value={formatNumber(data.open)}
          hint={`${formatNumber(data.resolved)} resolved, ${formatNumber(data.rejected)} rejected`}
          tone={data.open > 0 ? 'amber' : 'slate'}
        />
        <KpiCard
          icon={AlarmClock}
          label="Overdue"
          value={formatNumber(data.overdue)}
          hint="Open and past the SLA deadline"
          tone={data.overdue > 0 ? 'red' : 'slate'}
        />
        <KpiCard
          icon={Clock}
          label="Average resolution"
          value={average === null ? '–' : formatHours(average)}
          hint="From report to resolved"
        />
        <KpiCard
          icon={CheckCircle2}
          label="SLA compliance"
          value={formatPercent(data.slaCompliance)}
          hint="Handled before the deadline"
          tone={data.slaCompliance !== null && data.slaCompliance < 80 ? 'red' : 'brand'}
        />
      </div>

      <ChartCard
        title="Complaints per day"
        description="New complaints vs complaints resolved"
        action={
          <NavLink to="/complaints" className="flex items-center gap-1 text-sm font-medium text-brand-700 hover:underline">
            Open complaints <ArrowRight className="size-4" />
          </NavLink>
        }
      >
        {data.total > 0 ? (
          <ResponsiveContainer width="100%" height={260}>
            <LineChart data={daily}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
              <XAxis dataKey="label" tick={{ fontSize: 12 }} minTickGap={16} />
              <YAxis allowDecimals={false} tick={{ fontSize: 12 }} width={32} />
              <Tooltip />
              <Legend />
              <Line type="linear" dataKey="opened" name="New" stroke={CHART_COLORS.accent} dot={false} strokeWidth={2} />
              <Line
                type="linear"
                dataKey="resolved"
                name="Resolved"
                stroke={CHART_COLORS.primary}
                dot={false}
                strokeWidth={2}
              />
            </LineChart>
          </ResponsiveContainer>
        ) : (
          <NoChartData message="No complaints in this period" />
        )}
      </ChartCard>

      <div className="grid gap-6 xl:grid-cols-2">
        <ChartCard title="By category">
          {categories.length > 0 ? (
            <ResponsiveContainer width="100%" height={Math.max(180, categories.length * 40)}>
              <BarChart data={categories} layout="vertical" margin={{ left: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" horizontal={false} />
                <XAxis type="number" allowDecimals={false} tick={{ fontSize: 12 }} />
                <YAxis type="category" dataKey="name" width={120} tick={{ fontSize: 12 }} />
                <Tooltip />
                <Bar
                  dataKey="count"
                  name="Complaints"
                  fill={CHART_COLORS.primary}
                  radius={[0, 4, 4, 0]}
                  maxBarSize={28}
                />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <NoChartData />
          )}
        </ChartCard>

        <ChartCard title="By status" description="Where the complaints of this period are now">
          {data.total > 0 ? (
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={statuses}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12 }} width={32} />
                <Tooltip />
                <Bar dataKey="count" name="Complaints" radius={[4, 4, 0, 0]} maxBarSize={56}>
                  {statuses.map((s) => (
                    <Cell key={s.key} fill={s.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <NoChartData />
          )}
        </ChartCard>
      </div>
    </div>
  );
}

// 41.9 -> "1 d 18 h", 5.5 -> "5.5 h"
function formatHours(hours: number): string {
  if (hours < 24) {
    return `${formatNumber(hours)} h`;
  }
  const days = Math.floor(hours / 24);
  return `${days} d ${Math.round(hours - days * 24)} h`;
}