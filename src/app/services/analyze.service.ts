import { Injectable } from '@angular/core';
import { environment } from '../../environments/environment';

interface InlinePart {
  inlineData: { data: string; mimeType: string };
}

const PROMPT = `You are an expert scientific communication analyst specialized in regenerative medicine, PRP (Platelet-Rich Plasma), wound care, and RegenLab/RegenPRP clinical evidence.

Analyze the provided study/document carefully and respond ONLY with a valid JSON object. No markdown, no code fences, no explanation — pure JSON only.

Use this exact structure:

{
  "isPublished": true or false,
  "publishingReference": "Full citation string if published, null if not",
  "journalName": "Journal name if available, null otherwise",
  "doi": "DOI if available, null otherwise",
  "authors": "Authors list if available, null otherwise",
  "publicationYear": "Year as string if available, null otherwise",
  "inFavorOfRegenLab": true, false, or null,
  "favorReason": "Why it supports RegenLab/RegenPRP, null otherwise",
  "againstReason": "Why it does NOT support RegenLab/RegenPRP, null otherwise",
  "summary": {
    "protocol": "PRP/treatment protocol (injection frequency, volume, preparation method, centrifugation, etc.)",
    "pathology": "Medical condition or pathology treated",
    "productUsed": "Specific product or system (RegenPRP, RegenBCT, competitor kit, etc.)",
    "results": "Key clinical outcomes reported"
  },
  "whyEvidenceImpact": {
    "whyImportant": "The clinical problem this study addresses and why it matters (1-2 sentences)",
    "studyDesign": {
      "type": "RCT / prospective / retrospective / multicentrique / case series / meta-analysis / etc.",
      "patientCount": "Number of patients included (e.g. n=45)",
      "population": "Patient population description (age, condition, inclusion criteria)",
      "primaryEndpoint": "Primary outcome measure used in the study"
    },
    "keyFindings": ["finding 1 with number", "finding 2 with number", "finding 3 with number"],
    "clinicalImpact": "What this changes for the clinician in daily practice (1-2 sentences)",
    "takeHomeMessage": "One powerful sentence summarizing the clinical message"
  },
  "painEvidenceSolution": {
    "pain": "The unmet medical need or clinical problem (1 sentence)",
    "evidence": "What the clinical evidence demonstrates (1 sentence)",
    "solution": "What RegenPRP / the treatment provides as a solution (1 sentence)",
    "benefit": "The patient and clinician benefit (1 sentence)"
  },
  "soWhat": {
    "studyResult": "The main quantitative result of the study (1 sentence with numbers)",
    "soWhat": "The concrete real-world meaning for patients and clinicians (1-2 sentences)"
  },
  "impactingCommunication": {
    "whyMatters": "Why this study matters scientifically and clinically",
    "studyDesign": "Study design summary (type, n, population, duration)",
    "keyFindings": "The 3-5 most impactful findings with data",
    "clinicalRelevance": "How these findings translate to clinical practice",
    "clinicianAction": "What should clinicians do differently tomorrow based on this study?"
  },
  "confidence": "high", "medium", or "low"
}

Rules:
- "isPublished": true if the document has clear signs of peer-review (journal name, ISSN, DOI, abstract, methods, references).
- "inFavorOfRegenLab": true if study positively evaluates RegenLab/RegenPRP/RegenBCT products. false if it negatively evaluates them or shows competitors as superior. null if unrelated.
- If not a scientific study: isPublished=false, all analysis fields=null.
- Always fill all fields for medical/scientific studies even if not RegenLab-related.
- keyFindings must be an array of strings (3 to 5 items with concrete numbers when available).
- Respond with pure JSON only — no markdown, no code blocks, no explanation.`;

const MODELS_TO_TRY = [
  'gemini-2.5-flash',
  'gemini-2.0-flash',
  'gemini-2.0-flash-lite',
  'gemini-flash-latest',
  'gemini-2.5-flash-lite',
];

@Injectable({ providedIn: 'root' })
export class AnalyzeService {
  private async fetchAsBase64(
    url: string,
    forceMime?: string
  ): Promise<{ base64: string; mimeType: string }> {
    const response = await fetch(url);
    if (!response.ok)
      throw new Error(`Fetch failed: ${response.status} ${url}`);
    const buffer = await response.arrayBuffer();
    const base64 = this.arrayBufferToBase64(buffer);
    const contentType =
      forceMime || response.headers.get('content-type') || 'image/jpeg';
    return { base64, mimeType: contentType };
  }

  private arrayBufferToBase64(buffer: ArrayBuffer): string {
    let binary = '';
    const bytes = new Uint8Array(buffer);
    const chunkSize = 0x8000;
    for (let i = 0; i < bytes.length; i += chunkSize) {
      binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
    }
    return btoa(binary);
  }

  private async fetchPdfPagesAsImages(
    cloudinaryUrl: string
  ): Promise<{ base64: string; mimeType: string }[]> {
    const pageImages: { base64: string; mimeType: string }[] = [];
    for (let page = 0; page <= 4; page++) {
      try {
        const transform =
          page === 0 ? 'f_jpg,q_80,w_1400' : `f_jpg,q_80,w_1400,pg_${page}`;
        const pageUrl = cloudinaryUrl
          .replace('/upload/', `/upload/${transform}/`)
          .replace(/\.pdf$/i, '.jpg');
        const img = await this.fetchAsBase64(pageUrl, 'image/jpeg');
        if (img.base64.length > 1000) pageImages.push(img);
      } catch {
        if (page > 0) break;
      }
    }
    return pageImages;
  }

  /**
   * Analyzes a document hosted on Cloudinary with the Gemini API.
   * Client-side port of the old `/api/analyze` route.
   */
  async analyze(fileUrl: string, format?: string): Promise<any> {
    const apiKey = environment.gemini.apiKey;
    if (!apiKey) {
      throw new Error(
        'Gemini is not configured. Set gemini.apiKey in environment.ts'
      );
    }
    if (!fileUrl) throw new Error('No file URL provided');

    const isPdf = format === 'pdf' || fileUrl.toLowerCase().includes('.pdf');
    let imageParts: InlinePart[] = [];

    if (isPdf) {
      try {
        const pdf = await this.fetchAsBase64(fileUrl, 'application/pdf');
        imageParts = [
          { inlineData: { data: pdf.base64, mimeType: 'application/pdf' } },
        ];
      } catch {
        const pages = await this.fetchPdfPagesAsImages(fileUrl);
        if (pages.length === 0)
          throw new Error('Could not extract content from PDF');
        imageParts = pages.map((p) => ({
          inlineData: { data: p.base64, mimeType: p.mimeType },
        }));
      }
    } else {
      const img = await this.fetchAsBase64(fileUrl);
      imageParts = [
        { inlineData: { data: img.base64, mimeType: img.mimeType } },
      ];
    }

    const requestBody = {
      contents: [{ parts: [...imageParts, { text: PROMPT }] }],
      generationConfig: { temperature: 0.1, maxOutputTokens: 8192 },
    };

    let geminiData: any = null;
    let lastError = '';

    for (const model of MODELS_TO_TRY) {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(requestBody),
      });
      if (res.ok) {
        geminiData = await res.json();
        break;
      }
      const errBody = await res.text();
      lastError = `${res.status} - ${errBody}`;
      console.warn(`Model ${model} failed:`, lastError);
      if (res.status === 429 || res.status === 403) break;
    }

    if (!geminiData) {
      throw new Error(`Gemini API error: ${lastError}`);
    }

    const candidate = geminiData?.candidates?.[0];
    const rawText = candidate?.content?.parts?.[0]?.text || '';

    const stripped = rawText
      .replace(/^```(?:json)?\s*/i, '')
      .replace(/\s*```\s*$/i, '')
      .trim();

    let parsed: any = {};
    const jsonMatch = stripped.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      throw new Error('Failed to parse Gemini response');
    }
    parsed = JSON.parse(jsonMatch[0]);

    return { ...parsed, rawGeminiResponse: rawText };
  }
}
