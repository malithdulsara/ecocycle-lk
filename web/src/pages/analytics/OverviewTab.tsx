import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  Legend,
  Line,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { CalendarCheck, CalendarX, MapPinned, MessageSquareWarning, Package, Recycle, Route, Weight } from 'lucide-react';
import { analyticsApi } from '../../api/analyticsApi';
import { ChartCard, NoChartData, TabLoader } from '../../components/analytics/ChartCard';
import { KpiCard } from '../../components/analytics/KpiCard';
import { useAnalyticsData } from '../../hooks/useAnalyticsData';
import type { AnalyticsFilters, WardRow } from '../../types/analytics';
import { CHART_COLORS, formatKg, formatNumber, formatPercent, shortDate } from '../../utils/analytics';

interface Props {
  filters: AnalyticsFilters;
  onWardClick: (councilId: number, wardId: number) => void;
}

// Collections completed vs due, waste collected and recycled, wards and waste types (FR-AN-01, FR-AN-02)
export function OverviewTab({ filters, onWardClick }: Readonly<Props>) {
  const { data, loading } = useAnalyticsData(analyticsApi.getOverview, filters);

  if (loading || !data) {
    return <TabLoader />;
  }
  const { kpis } = data;
  const daily = data.daily.map((d) => ({
    ...d,
    label: shortDate(d.date),
    missed: d.scheduled - d.completed,
  }));
  const hasCollections = daily.some((d) => d.scheduled > 0);
  const hasWaste = daily.some((d) => d.tonnageKg > 0 || d.recycledKg > 0);
  const wardsByRate = [...data.wards].filter((w) => w.scheduled > 0).sort((a, b) => a.completionRate - b.completionRate);
  const wasteTypes = data.wasteTypes.filter((t) => t.collectedKg > 0);

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          icon={CalendarCheck}
          label="Collections completed"
          value={formatPercent(kpis.completionRate)}
          hint={`${formatNumber(kpis.completedCollections)} of ${formatNumber(kpis.scheduledCollections)} ward collection days`}
        />
        <KpiCard
          icon={CalendarX}
          label="Missed collections"
          value={formatNumber(kpis.missedCollections)}
          hint="Due days with no finished route"
          tone={kpis.missedCollections > 0 ? 'red' : 'slate'}
        />
        <KpiCard
          icon={MapPinned}
          label="Ward coverage"
          value={formatPercent(kpis.coverageRate)}
          hint={`${kpis.wardsServed} of ${kpis.wardsScheduled} wards served at least once`}
        />
        <KpiCard
          icon={Weight}
          label="Waste collected"
          value={formatKg(kpis.tonnageKg)}
          hint="Estimated from finished stops and pickups"
          tone="slate"
        />
        <KpiCard
          icon={Recycle}
          label="Recyclables recovered"
          value={formatKg(kpis.recycledKg)}
          hint={`Recycling rate ${formatPercent(kpis.recyclingRate)}`}
        />
        <KpiCard
          icon={MessageSquareWarning}
          label="Complaints"
          value={formatNumber(kpis.complaints)}
          hint={`${formatNumber(kpis.openComplaints)} still open`}
          tone={kpis.openComplaints > 0 ? 'amber' : 'slate'}
        />
        <KpiCard icon={Route} label="Routes finished" value={formatNumber(kpis.routesCompleted)} tone="slate" />
        <KpiCard icon={Package} label="Special pickups done" value={formatNumber(kpis.pickupsCompleted)} tone="slate" />
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <ChartCard title="Collections per day" description="Ward collection days: finished vs missed">
          {hasCollections ? (
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={daily}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 12 }} minTickGap={16} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12 }} width={32} />
                <Tooltip />
                <Legend />
                <Bar dataKey="completed" name="Finished" stackId="c" fill={CHART_COLORS.primary} />
                <Bar dataKey="missed" name="Missed" stackId="c" fill={CHART_COLORS.accent} radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <NoChartData message="No collection days were due in this period" />
          )}
        </ChartCard>

        <ChartCard title="Waste per day" description="Collected by trucks vs recycled at centres (two scales)">
          {hasWaste ? (
            <ResponsiveContainer width="100%" height={260}>
              <ComposedChart data={daily}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 12 }} minTickGap={16} />
                <YAxis yAxisId="collected" tick={{ fontSize: 12 }} width={48} />
                <YAxis yAxisId="recycled" orientation="right" tick={{ fontSize: 12 }} width={40} />
                <Tooltip formatter={(value) => formatKg(Number(value))} />
                <Legend />
                <Bar
                  yAxisId="collected"
                  dataKey="tonnageKg"
                  name="Collected (left)"
                  fill={CHART_COLORS.secondary}
                  radius={[3, 3, 0, 0]}
                />
                <Line
                  yAxisId="recycled"
                  type="linear"
                  dataKey="recycledKg"
                  name="Recycled (right)"
                  stroke={CHART_COLORS.primary}
                  strokeWidth={2}
                  dot={false}
                />
              </ComposedChart>
            </ResponsiveContainer>
          ) : (
            <NoChartData />
          )}
        </ChartCard>

        <ChartCard title="Completion rate by ward" description="Lowest first. Click a ward to see only that ward.">
          {wardsByRate.length > 0 ? (
            <ResponsiveContainer width="100%" height={Math.max(160, wardsByRate.length * 36)}>
              <BarChart data={wardsByRate} layout="vertical" margin={{ left: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" horizontal={false} />
                <XAxis type="number" domain={[0, 100]} unit="%" tick={{ fontSize: 12 }} />
                <YAxis type="category" dataKey="wardName" width={110} tick={{ fontSize: 12 }} />
                <Tooltip formatter={(value) => formatPercent(Number(value))} />
                <Bar
                  dataKey="completionRate"
                  name="Completed"
                  radius={[0, 4, 4, 0]}
                  maxBarSize={28}
                  className="cursor-pointer"
                  onClick={(entry) => {
                    const ward = entry.payload as WardRow;
                    onWardClick(ward.councilId, ward.wardId);
                  }}
                >
                  {wardsByRate.map((ward) => (
                    <Cell key={ward.wardId} fill={rateColor(ward.completionRate)} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <NoChartData message="No ward had a collection day in this period" />
          )}
        </ChartCard>

        <ChartCard title="Waste collected by type" description="Mixed = route plans made for all waste types">
          {wasteTypes.length > 0 ? (
            <ResponsiveContainer width="100%" height={260}>
              <PieChart>
                <Pie data={wasteTypes} dataKey="collectedKg" nameKey="name" innerRadius={55} outerRadius={95}>
                  {wasteTypes.map((type) => (
                    <Cell key={type.name} fill={type.color} />
                  ))}
                </Pie>
                <Tooltip formatter={(value) => formatKg(Number(value))} />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <NoChartData />
          )}
        </ChartCard>
      </div>

      <ChartCard title="Wards" description="Click a row to see only that ward">
        <WardTable wards={data.wards} onWardClick={onWardClick} />
      </ChartCard>
    </div>
  );
}

// Green when most collections happen, amber in the middle, red when many are missed
function rateColor(rate: number): string {
  if (rate >= 90) {
    return CHART_COLORS.primary;
  }
  if (rate >= 70) {
    return CHART_COLORS.amber;
  }
  return CHART_COLORS.accent;
}

function WardTable({ wards, onWardClick }: Readonly<{ wards: WardRow[]; onWardClick: Props['onWardClick'] }>) {
  if (wards.length === 0) {
    return <p className="py-6 text-center text-sm text-slate-400">No ward has data in this period</p>;
  }
  return (
    <div className="-mx-5 overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-slate-200 text-left text-xs tracking-wide text-slate-500 uppercase">
            <th className="px-5 py-2 font-semibold">Ward</th>
            <th className="px-3 py-2 text-right font-semibold">Due</th>
            <th className="px-3 py-2 text-right font-semibold">Finished</th>
            <th className="px-3 py-2 text-right font-semibold">Rate</th>
            <th className="px-3 py-2 text-right font-semibold">Collected</th>
            <th className="px-3 py-2 text-right font-semibold">Recycled</th>
            <th className="px-5 py-2 text-right font-semibold">Complaints</th>
          </tr>
        </thead>
        <tbody>
          {wards.map((ward) => (
            <tr
              key={ward.wardId}
              onClick={() => onWardClick(ward.councilId, ward.wardId)}
              className="cursor-pointer border-b border-slate-100 transition last:border-0 hover:bg-brand-50/50"
            >
              <td className="px-5 py-2.5">
                <p className="font-medium text-slate-900">{ward.wardName}</p>
                <p className="text-xs text-slate-500">{ward.councilName}</p>
              </td>
              <td className="px-3 py-2.5 text-right">{formatNumber(ward.scheduled)}</td>
              <td className="px-3 py-2.5 text-right">{formatNumber(ward.completed)}</td>
              <td className="px-3 py-2.5 text-right font-medium" style={{ color: rateColor(ward.completionRate) }}>
                {ward.scheduled > 0 ? formatPercent(ward.completionRate) : '–'}
              </td>
              <td className="px-3 py-2.5 text-right">{formatKg(ward.tonnageKg)}</td>
              <td className="px-3 py-2.5 text-right">{formatKg(ward.recycledKg)}</td>
              <td className="px-5 py-2.5 text-right">{formatNumber(ward.complaints)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}