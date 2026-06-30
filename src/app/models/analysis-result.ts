export interface AnalysisResult {
  id: string;
  fileName: string;
  fileUrl: string;
  cloudinaryPublicId: string;
  createdAt: string;
  isPublished: boolean;
  publishingReference?: string | null;
  journalName?: string | null;
  doi?: string | null;
  authors?: string | null;
  publicationYear?: string | null;
  inFavorOfRegenLab: boolean | null;
  favorReason?: string | null;
  againstReason?: string | null;
  summary?: {
    protocol: string;
    pathology: string;
    productUsed: string;
    results: string;
  } | null;
  whyEvidenceImpact?: {
    whyImportant: string;
    studyDesign: {
      type: string;
      patientCount: string;
      population: string;
      primaryEndpoint: string;
    };
    keyFindings: string[];
    clinicalImpact: string;
    takeHomeMessage: string;
  } | null;
  painEvidenceSolution?: {
    pain: string;
    evidence: string;
    solution: string;
    benefit: string;
  } | null;
  soWhat?: {
    studyResult: string;
    soWhat: string;
  } | null;
  impactingCommunication?: {
    whyMatters: string;
    studyDesign: string;
    keyFindings: string;
    clinicalRelevance: string;
    clinicianAction: string;
  } | null;
  rawGeminiResponse: string;
  videoUrl?: string;
}
