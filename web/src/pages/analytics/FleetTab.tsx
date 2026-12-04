import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Fuel, Gauge, Route, TrendingDown, Weight } from 'lucide-react';
import { analyticsApi } from '../../api/analyticsApi';
import { ChartCard, NoChartData, TabLoader } from '../../components/analytics/ChartCard';
import { KpiCard } from '../../components/analytics/KpiCard';
import { useAnalyticsData } from '../../hooks/useAnalyticsData';
import type { AnalyticsFilters, TruckRow } from '../../types/analytics';
import { CHART_COLORS, formatKg, formatNumber, formatPercent } from '../../utils/analytics';

interface Props {
  filters: AnalyticsFilters;
  onTruckClick: (truckId: number) => void;
}

// Distance, fuel estimate, trips and route-optimization savings (FR-AN-05)
export function FleetTab({ filters, onTruckClick }: Readonly<Props>) {
  const { data, loading } = useAnalyticsData(analyticsApi.getFleet, filters);

  if (loading || !data) {
    return <TabLoader />;
  }
  const comparison = [
    { name: 'Without optimization', km: data.baselineKm, color: CHART_COLORS.secondary },
    { name: 'Optimized', km: data.optimizedKm, color: CHART_COLORS.primary },
  ];

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <KpiCard icon={Route} label="Trips" value={formatNumber(data.trips)} hint="Finished routes" tone="slate" />
        <KpiCard
          icon={Gauge}
          label="Distance driven"
          value={`${formatNumber(data.distanceKm)} km`}
          hint="GPS trail, or the planned distance"
          tone="slate"
        />
        <KpiCard
          icon={Fuel}
          label="Fuel (estimate)"
          value={`${formatNumber(data.fuelLitres)} L`}
          hint="Distance / km per litre setting"
          tone="amber"
        />
        <KpiCard icon={Weight} label="Collected" value={formatKg(data.collectedKg)} tone="slate" />
        <KpiCard
          icon={TrendingDown}
          label="Saved by optimization"
          value={`${formatNumber(data.savedKm)} km`}
          hint={`${formatPercent(data.savedPercent)} shorter in ${data.optimizedPlans} published plans`}
        />
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <ChartCard title="Distance by truck" description="Click a truck to see only that truck">
          {data.trucks.length > 0 ? (
            <ResponsiveContainer width="100%" height={Math.max(180, data.trucks.length * 40)}>
              <BarChart data={data.trucks} layout="vertical" margin={{ left: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" horizontal={false} />
                <XAxis type="number" unit=" km" tick={{ fontSize: 12 }} />
                <YAxis type="category" dataKey="registrationNumber" width={100} tick={{ fontSize: 12 }} />
                <Tooltip formatter={(value) => `${formatNumber(Number(value))} km`} />
                <Bar
                  dataKey="distanceKm"
                  name="Distance"
                  fill={CHART_COLORS.primary}
                  radius={[0, 4, 4, 0]}
                  maxBarSize={28}
                  className="cursor-pointer"
                  onClick={(entry) => onTruckClick((entry.payload as TruckRow).truckId)}
                />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <NoChartData message="No routes were finished in this period" />
          )}
        </ChartCard>

        <ChartCard title="Route optimization" description="Published plans: optimized vs the same stops in list order">
          {data.optimizedPlans > 0 ? (
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={comparison}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                <YAxis unit=" km" tick={{ fontSize: 12 }} width={64} />
                <Tooltip formatter={(value) => `${formatNumber(Number(value))} km`} />
                <Bar dataKey="km" name="Distance" radius={[4, 4, 0, 0]} maxBarSize={96}>
                  {comparison.map((c) => (
                    <Cell key={c.name} fill={c.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <NoChartData message="No route plans were published in this period" />
          )}
        </ChartCard>
      </div>

      <ChartCard title="Trucks" description="Click a row to see only that truck">
        {data.trucks.length === 0 ? (
          <p className="py-6 text-center text-sm text-slate-400">No routes were finished in this period</p>
        ) : (
          <div className="-mx-5 overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-left text-xs tracking-wide text-slate-500 uppercase">
                  <th className="px-5 py-2 font-semibold">Truck</th>
                  <th className="px-3 py-2 text-right font-semibold">Trips</th>
                  <th className="px-3 py-2 text-right font-semibold">Distance</th>
                  <th className="px-3 py-2 text-right font-semibold">Fuel</th>
                  <th className="px-5 py-2 text-right font-semibold">Collected</th>
                </tr>
              </thead>
              <tbody>
                {data.trucks.map((truck) => (
                  <tr
                    key={truck.truckId}
                    onClick={() => onTruckClick(truck.truckId)}
                    className="cursor-pointer border-b border-slate-100 transition last:border-0 hover:bg-brand-50/50"
                  >
                    <td className="px-5 py-2.5 font-medium text-slate-900">{truck.registrationNumber}</td>
                    <td className="px-3 py-2.5 text-right">{formatNumber(truck.trips)}</td>
                    <td className="px-3 py-2.5 text-right">{formatNumber(truck.distanceKm)} km</td>
                    <td className="px-3 py-2.5 text-right">{formatNumber(truck.fuelLitres)} L</td>
                    <td className="px-5 py-2.5 text-right">{formatKg(truck.collectedKg)}</td>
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