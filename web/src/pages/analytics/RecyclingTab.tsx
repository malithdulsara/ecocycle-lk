import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Award, Gift, Hourglass, PackageCheck, Recycle, Users } from 'lucide-react';
import { analyticsApi } from '../../api/analyticsApi';
import { ChartCard, NoChartData, TabLoader } from '../../components/analytics/ChartCard';
import { KpiCard } from '../../components/analytics/KpiCard';
import { useAnalyticsData } from '../../hooks/useAnalyticsData';
import type { AnalyticsFilters } from '../../types/analytics';
import { CHART_COLORS, formatKg, formatNumber, shortDate } from '../../utils/analytics';

// Participants, kg per material, points issued / redeemed and top centres (FR-AN-04)
export function RecyclingTab({ filters }: Readonly<{ filters: AnalyticsFilters }>) {
  const { data, loading } = useAnalyticsData(analyticsApi.getRecycling, filters);

  if (loading || !data) {
    return <TabLoader />;
  }
  const daily = data.daily.map((d) => ({ ...d, label: shortDate(d.date) }));

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <KpiCard
          icon={Users}
          label="Active households"
          value={formatNumber(data.activeParticipants)}
          hint="With at least one credited drop-off"
        />
        <KpiCard icon={PackageCheck} label="Drop-offs credited" value={formatNumber(data.dropOffs)} tone="slate" />
        <KpiCard icon={Recycle} label="Recycled" value={formatKg(data.recycledKg)} />
        <KpiCard icon={Award} label="Points issued" value={formatNumber(data.pointsIssued)} />
        <KpiCard icon={Gift} label="Points redeemed" value={formatNumber(data.pointsRedeemed)} tone="slate" />
        <KpiCard
          icon={Hourglass}
          label="Waiting for review"
          value={formatNumber(data.pendingReview)}
          hint="Large drop-offs held for an admin"
          tone={data.pendingReview > 0 ? 'amber' : 'slate'}
        />
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <ChartCard title="Recycled per day" description="kg weighed at collection centres">
          {data.recycledKg > 0 ? (
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={daily}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 12 }} minTickGap={16} />
                <YAxis tick={{ fontSize: 12 }} width={40} />
                <Tooltip formatter={(value) => formatKg(Number(value))} />
                <Bar dataKey="kg" name="Recycled" fill={CHART_COLORS.primary} radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <NoChartData message="No drop-offs in this period" />
          )}
        </ChartCard>

        <ChartCard title="By material" description="kg recycled">
          {data.materials.length > 0 ? (
            <ResponsiveContainer width="100%" height={260}>
              <PieChart>
                <Pie data={data.materials} dataKey="kg" nameKey="name" innerRadius={55} outerRadius={95}>
                  {data.materials.map((m) => (
                    <Cell key={m.wasteTypeId} fill={m.color} />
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

      <ChartCard title="Top collection centres" description="By kg recycled">
        {data.topCentres.length === 0 ? (
          <p className="py-6 text-center text-sm text-slate-400">No drop-offs in this period</p>
        ) : (
          <div className="-mx-5 overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-left text-xs tracking-wide text-slate-500 uppercase">
                  <th className="px-5 py-2 font-semibold">#</th>
                  <th className="px-3 py-2 font-semibold">Centre</th>
                  <th className="px-3 py-2 text-right font-semibold">Drop-offs</th>
                  <th className="px-3 py-2 text-right font-semibold">Recycled</th>
                  <th className="px-5 py-2 text-right font-semibold">Points</th>
                </tr>
              </thead>
              <tbody>
                {data.topCentres.map((centre, index) => (
                  <tr key={centre.centreId} className="border-b border-slate-100 last:border-0">
                    <td className="px-5 py-2.5 text-slate-400">{index + 1}</td>
                    <td className="px-3 py-2.5 font-medium text-slate-900">{centre.name}</td>
                    <td className="px-3 py-2.5 text-right">{formatNumber(centre.dropOffs)}</td>
                    <td className="px-3 py-2.5 text-right">{formatKg(centre.kg)}</td>
                    <td className="px-5 py-2.5 text-right">{formatNumber(centre.points)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </ChartCard>
    </div>
  );
}