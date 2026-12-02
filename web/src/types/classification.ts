import type { WasteType } from './schedule';

// One photo a user asked the AI about
export interface Classification {
  id: number;
  photoFileName: string;
  predictedType: WasteType;
  itemName: string; // e.g. "Green glass"
  confidence: number; // 0 to 1
  correctedType: WasteType | null; // the user's answer, if they corrected it
  wrongPrediction: boolean;
  shareForTraining: boolean; // the user allowed us to use the photo to train the next model
  modelVersion: string;
  userId: number;
  userName: string;
  createdAt: string;
}

export interface AiHealth {
  online: boolean;
  modelLoaded: boolean;
  modelVersion: string | null;
  classes: string[];
  error: string | null;
}

export interface ClassificationSummary {
  aiService: AiHealth;
  totalPhotos: number;
  photosLast7Days: number;
  wrongPredictions: number;
  sharedForTraining: number;
  averageConfidence7Days: number | null;
  uncertainBelow: number;
}