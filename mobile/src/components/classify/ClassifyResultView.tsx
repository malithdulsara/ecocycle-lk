import { useState } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { fileUrl } from '@/api/client';
import { AppButton } from '@/components/AppButton';
import { Card } from '@/components/Card';
import { colors, radius } from '@/theme';
import type { ClassifyResult, NearbyCentre } from '@/types/classification';
import { openDirections } from '@/utils/driver';
import { formatDayHeading, formatTimeRange } from '@/utils/format';
import { TypeChooser } from './TypeChooser';

interface Props {
  result: ClassifyResult;
  sending: boolean;
  onFeedback: (wasteTypeId: number, shareForTraining: boolean) => void;
}

// The answer for one photo: what it is, how sure the AI is, and what to do with it
export function ClassifyResultView({ result, sending, onFeedback }: Readonly<Props>) {
  const [correcting, setCorrecting] = useState(false);
  const { classification, wasteType, guide } = result;
  const corrected = classification.correctedType !== null;
  const percent = Math.round(classification.confidence * 100);

  return (
    <>
      <Image source={{ uri: fileUrl(classification.photoFileName) }} style={styles.photo} />

      {result.uncertain && !corrected ? (
        // FR-AI-05: below 60% we do not guess, the user chooses
        <Card style={styles.unsure}>
          <View style={styles.row}>
            <Ionicons name="help-circle" size={24} color={colors.amber600} />
            <Text style={styles.unsureTitle}>The AI is not sure about this one</Text>
          </View>
          <Text style={styles.muted}>
            Try a closer photo of one item on a plain background, or choose the right kind of waste below.
          </Text>
          <TypeChooser title="Which one is it?" guesses={result.alternatives} sending={sending} onSend={onFeedback} />
        </Card>
      ) : (
        <>
          <Card>
            <View style={styles.row}>
              <View style={[styles.typeIcon, { backgroundColor: wasteType.color }]}>
                <Ionicons name={wasteType.recyclable ? 'refresh' : 'trash'} size={22} color={colors.white} />
              </View>
              <View style={styles.flex}>
                <Text style={styles.typeName}>{wasteType.name}</Text>
                <Text style={styles.muted}>
                  {corrected ? 'You chose this' : classification.itemName}
                  {wasteType.recyclable ? ' · Recyclable' : ' · Not recyclable'}
                </Text>
              </View>
            </View>
            {!corrected && (
              <View style={styles.meter}>
                <View style={styles.meterTrack}>
                  <View style={[styles.meterFill, { width: `${percent}%`, backgroundColor: wasteType.color }]} />
                </View>
                <Text style={styles.meterText}>{percent}% sure</Text>
              </View>
            )}
            {corrected && classification.wrongPrediction && (
              <Text style={styles.muted}>
                The AI said {classification.predictedType.name}. Thank you for correcting it.
              </Text>
            )}
          </Card>

          <Card>
            <Text style={styles.cardTitle}>What to do with it</Text>
            <Text style={styles.headline}>{guide.headline}</Text>
            {guide.tips.map((tip) => (
              <View key={tip} style={styles.tipRow}>
                <Ionicons name="checkmark-circle" size={18} color={colors.brand600} />
                <Text style={styles.tip}>{tip}</Text>
              </View>
            ))}
          </Card>

          <Card>
            <Text style={styles.cardTitle}>Collection at your home</Text>
            {result.nextCollection ? (
              <View style={styles.row}>
                <Ionicons name="calendar" size={20} color={colors.brand600} />
                <Text style={styles.body}>
                  {formatDayHeading(result.nextCollection.date)},{' '}
                  {formatTimeRange(result.nextCollection.startTime, result.nextCollection.endTime)}
                </Text>
              </View>
            ) : (
              <Text style={styles.muted}>{result.collectionNote}</Text>
            )}
          </Card>

          {result.pointsPerKg !== null && (
            <Card>
              <Text style={styles.cardTitle}>Earn reward points</Text>
              <Text style={styles.body}>
                Bring it to a collection centre and earn{' '}
                <Text style={styles.points}>{Number(result.pointsPerKg)} points per kg</Text>.
              </Text>
              {result.centres.map((centre) => (
                <CentreRow key={centre.id} centre={centre} />
              ))}
            </Card>
          )}

          {correcting ? (
            <Card>
              <TypeChooser
                title="What is it really?"
                guesses={[]}
                sending={sending}
                onSend={(id, share) => {
                  onFeedback(id, share);
                  setCorrecting(false);
                }}
                onCancel={() => setCorrecting(false)}
              />
            </Card>
          ) : (
            <Text style={styles.link} onPress={() => setCorrecting(true)}>
              {corrected ? 'Change my answer' : 'Wrong answer? Tell us what it is'}
            </Text>
          )}
        </>
      )}
    </>
  );
}

function CentreRow({ centre }: Readonly<{ centre: NearbyCentre }>) {
  return (
    <View style={styles.centre}>
      <View style={styles.flex}>
        <Text style={styles.centreName}>{centre.name}</Text>
        <Text style={styles.muted}>
          {centre.distanceKm !== null ? `${centre.distanceKm} km · ` : ''}
          {centre.address}
        </Text>
        {centre.openingHours && <Text style={styles.muted}>{centre.openingHours}</Text>}
      </View>
      <AppButton
        title="Go"
        icon="navigate"
        variant="secondary"
        onPress={() => openDirections(centre.latitude, centre.longitude)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  photo: { width: '100%', aspectRatio: 1, borderRadius: radius.lg, backgroundColor: colors.slate100 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  flex: { flex: 1, gap: 2 },
  unsure: { borderColor: colors.amber600, backgroundColor: colors.amber50 },
  unsureTitle: { flex: 1, fontSize: 16, fontWeight: '700', color: colors.slate900 },
  typeIcon: { width: 44, height: 44, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center' },
  typeName: { fontSize: 20, fontWeight: '700', color: colors.slate900 },
  meter: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  meterTrack: { flex: 1, height: 8, borderRadius: 4, backgroundColor: colors.slate100, overflow: 'hidden' },
  meterFill: { height: 8, borderRadius: 4 },
  meterText: { fontSize: 13, fontWeight: '600', color: colors.slate600 },
  cardTitle: { fontSize: 16, fontWeight: '600', color: colors.slate900 },
  headline: { fontSize: 15, fontWeight: '600', color: colors.brand700 },
  tipRow: { flexDirection: 'row', gap: 8, alignItems: 'flex-start' },
  tip: { flex: 1, fontSize: 14, color: colors.slate700 },
  body: { flex: 1, fontSize: 14, color: colors.slate700 },
  points: { fontWeight: '700', color: colors.violet600 },
  muted: { fontSize: 13, color: colors.slate500 },
  centre: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: colors.slate100,
  },
  centreName: { fontSize: 15, fontWeight: '600', color: colors.slate900 },
  link: { fontSize: 14, fontWeight: '600', color: colors.brand700, textAlign: 'center', paddingVertical: 4 },
});
