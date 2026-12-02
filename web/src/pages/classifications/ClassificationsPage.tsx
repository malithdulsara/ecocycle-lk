import { useCallback, useState } from 'react';
import { ArrowRight, Cpu, ImageOff, Inbox, RefreshCw } from 'lucide-react';
import { classificationApi } from '../../api/classificationApi';
import { EmptyState } from '../../components/EmptyState';
import { PhotoThumb } from '../../components/pickup/PhotoThumb';
import { WasteTypeDot } from '../../components/schedule/WasteTypeDot';
import { PageLoader } from '../../components/Spinner';
import { Button } from '../../components/ui/Button';
import { PageHeader } from '../../components/ui/PageHeader';
import { useApiData } from '../../hooks/useApiData';
import type { Classification, ClassificationSummary } from '../../types/classification';
import { formatDateTime } from '../../utils/complaint';

const FILTERS = [
  { value: false, label: 'All photos' },
  { value: true, label: 'Wrong answers' },
];

function percent(value: number): string {
  return `${Math.round(value * 100)}%`;
}

// Admin: is the AI service running, and how well does the model do?
export function ClassificationsPage() {
  const [wrongOnly, setWrongOnly] = useState(false);
  const loadList = useCallback(() => classificationApi.getAll(wrongOnly), [wrongOnly]);
  const { data: items, loading, reload: reloadList } = useApiData(loadList, []);
  const summary = useApiData(classificationApi.getSummary, null);

  return (
    <div className="mx-auto max-w-5xl">
      <PageHeader
        title="AI classifications"
        description="Photos households checked with the AI in the mobile app, and the answers they corrected."
        actions={
                    <Button
            variant="secondary"
            onClick={() => {
              summary.reload();
              reloadList();
            }}
          >
            <RefreshCw className="size-4" /> Refresh
          </Button>
        }
      />

      {summary.data && <SummaryCards summary={summary.data} />}

      <div className="mb-4 flex gap-2">
        {FILTERS.map((f) => (
          <button
            key={f.label}
            onClick={() => setWrongOnly(f.value)}
            className={`rounded-xl px-3 py-2 text-sm font-medium transition ${
              wrongOnly === f.value
                ? 'bg-brand-600 text-white shadow-sm'
                : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {loading && <PageLoader />}
      {!loading && items.length === 0 && (
        <EmptyState icon={Inbox} title="No photos yet" message="Photos checked in the mobile app show up here." />
      )}
      {!loading && items.length > 0 && (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-4 py-3">Photo</th>
                <th className="px-4 py-3">AI answer</th>
                <th className="px-4 py-3">User's answer</th>
                <th className="hidden px-4 py-3 md:table-cell">User</th>
                <th className="hidden px-4 py-3 md:table-cell">When</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {items.map((item) => (
                <Row key={item.id} item={item} />
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function SummaryCards({ summary }: Readonly<{ summary: ClassificationSummary }>) {
  const ai = summary.aiService;
  let status = { text: 'Running', className: 'bg-brand-50 text-brand-700' };
  if (!ai.online) {
    status = { text: 'Not running', className: 'bg-red-50 text-red-700' };
  } else if (!ai.modelLoaded) {
    status = { text: 'No model', className: 'bg-amber-50 text-amber-700' };
  }

  const cards = [
    { label: 'Photos (last 7 days)', value: summary.photosLast7Days.toLocaleString() },
    { label: 'Photos (all time)', value: summary.totalPhotos.toLocaleString() },
    {
      label: 'Average confidence (7 days)',
      value: summary.averageConfidence7Days === null ? '-' : percent(summary.averageConfidence7Days),
    },
    { label: 'Wrong answers reported', value: summary.wrongPredictions.toLocaleString() },
    { label: 'Photos shared for training', value: summary.sharedForTraining.toLocaleString() },
  ];

  return (
    <div className="mb-6 space-y-4">
      <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex size-10 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
          <Cpu className="size-5" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="font-semibold text-slate-900">AI service</h3>
            <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${status.className}`}>{status.text}</span>
          </div>
          <p className="text-sm text-slate-500">
            {ai.modelVersion
              ? `Model ${ai.modelVersion} · ${ai.classes.length} classes · "not sure" below ${percent(summary.uncertainBelow)}`
              : (ai.error ?? 'No model loaded')}
          </p>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
        {cards.map((card) => (
          <div key={card.label} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <p className="text-xs text-slate-500">{card.label}</p>
            <p className="mt-1 text-2xl font-bold text-slate-900">{card.value}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

function Row({ item }: Readonly<{ item: Classification }>) {
  return (
    <tr className="align-middle">
      <td className="px-4 py-3">
        {/* Photos are private unless the user agreed to share them for training */}
        {item.shareForTraining ? (
          <PhotoThumb fileName={item.photoFileName} className="size-14" />
        ) : (
          <div
            className="flex size-14 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-400"
            title="The user did not share this photo"
          >
            <ImageOff className="size-5" />
          </div>
        )}
      </td>
      <td className="px-4 py-3">
        <div className="flex items-center gap-2 font-medium text-slate-900">
          <WasteTypeDot color={item.predictedType.color} /> {item.predictedType.name}
        </div>
        <p className="text-xs text-slate-500">
          {item.itemName} · {percent(item.confidence)} sure
        </p>
      </td>
      <td className="px-4 py-3">
        {item.correctedType === null && <span className="text-slate-400">-</span>}
        {item.correctedType !== null && (
          <div
            className={`flex items-center gap-2 font-medium ${item.wrongPrediction ? 'text-red-700' : 'text-brand-700'}`}
          >
            {item.wrongPrediction && <ArrowRight className="size-4" />}
            <WasteTypeDot color={item.correctedType.color} /> {item.correctedType.name}
          </div>
        )}
      </td>
      <td className="hidden px-4 py-3 text-slate-600 md:table-cell">{item.userName}</td>
      <td className="hidden px-4 py-3 text-slate-500 md:table-cell">{formatDateTime(item.createdAt)}</td>
    </tr>
  );
}
