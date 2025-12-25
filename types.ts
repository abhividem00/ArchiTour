
export interface LandmarkInfo {
  name: string;
  location: string;
  history: string;
  // Updated to any[] to match GroundingChunk[] from Gemini API which contains optional fields
  sources: any[];
  audioBase64?: string;
  image?: string;
}

export enum AppState {
  IDLE = 'IDLE',
  CAPTURING = 'CAPTURING',
  ANALYZING = 'ANALYZING',
  RESULT = 'RESULT',
  ERROR = 'ERROR'
}
