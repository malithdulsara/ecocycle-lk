import type { UpcomingCollection, WasteType } from './schedule';

// One saved photo and what the AI said about it
export interface Classification {
  id: number;
  photoFileName: string;
  predictedType: WasteType;
  itemName: string; // e.g. "Green glass"
  confidence: number; // 0 to 1
  correctedType: WasteType | null; // the user's answer, if they corrected it
  wrongPrediction: boolean;
  shareForTraining: boolean;
  modelVersion: string;
  createdAt: string;
}

export interface TypeScore {
  wasteType: WasteType;
  confidence: number;
}

export interface DisposalGuide {
  headline: string;
  tips: string[];
}

export interface NearbyCentre {
  id: number;
  name: string;
  address: string;
  phone: string | null;
  openingHours: string | null;
  latitude: number;
  longitude: number;
  distanceKm: number | null;
}

// Everything shown after a photo: what it is and what to do with it
export interface ClassifyResult {
  classification: Classification;
  wasteType: WasteType; // the user's choice if they corrected it, otherwise the AI's guess
  uncertain: boolean; // below 60%: ask the user to choose
  alternatives: TypeScore[]; // the AI's top 3 guesses
  guide: DisposalGuide;
  nextCollection: UpcomingCollection | null;
  collectionNote: string | null;
  pointsPerKg: number | null; // null = collection centres do not take it
  centres: NearbyCentre[];
}

export interface PhoneLocation {
  latitude: number;
  longitude: number;
}

export interface FeedbackRequest {
  wasteTypeId: number;
  shareForTraining: boolean;
  latitude?: number;
  longitude?: number;
}