import { Component, OnInit, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import {
  LucideFlaskConical,
  LucideHistory,
  LucidePlus,
  LucideFileSearch,
  LucideScanLine,
} from '@lucide/angular';
import { AnalysisResult } from '../../models/analysis-result';
import { FirebaseService } from '../../services/firebase.service';
import {
  UploadZoneComponent,
  AnalysisCompletePayload,
} from '../../components/upload-zone/upload-zone.component';
import { ResultCardComponent } from '../../components/result-card/result-card.component';
import { HistoryListComponent } from '../../components/history-list/history-list.component';

type View = 'upload' | 'result';
type Tab = 'analyze' | 'history';

@Component({
  selector: 'app-scanner',
  standalone: true,
  imports: [
    RouterLink,
    LucideFlaskConical,
    LucideHistory,
    LucidePlus,
    LucideFileSearch,
    LucideScanLine,
    UploadZoneComponent,
    ResultCardComponent,
    HistoryListComponent,
  ],
  templateUrl: './scanner.component.html',
})
export class ScannerComponent implements OnInit {
  view = signal<View>('upload');
  currentResult = signal<AnalysisResult | null>(null);
  history = signal<AnalysisResult[]>([]);
  loadingHistory = signal(true);
  saving = signal(false);
  activeTab = signal<Tab>('analyze');

  readonly featurePills = [
    'Publication verification',
    'DOI & journal detection',
    'RegenLab relevance scoring',
    'Protocol extraction',
    'Clinical results summary',
  ];
  readonly skeletons = [1, 2, 3];

  constructor(private firebase: FirebaseService) {}

  ngOnInit(): void {
    this.loadHistory();
  }

  async loadHistory() {
    this.loadingHistory.set(true);
    try {
      this.history.set(await this.firebase.getAll());
    } catch (e) {
      console.error('Failed to load history:', e);
    } finally {
      this.loadingHistory.set(false);
    }
  }

  async onAnalysisComplete(payload: AnalysisCompletePayload) {
    const raw = payload.raw;
    const result: AnalysisResult = {
      id: crypto.randomUUID(),
      fileName: payload.fileName,
      fileUrl: payload.fileUrl,
      cloudinaryPublicId: payload.publicId,
      createdAt: new Date().toISOString(),
      isPublished: raw.isPublished ?? false,
      publishingReference: raw.publishingReference || null,
      journalName: raw.journalName || null,
      doi: raw.doi || null,
      authors: raw.authors || null,
      publicationYear: raw.publicationYear || null,
      inFavorOfRegenLab: raw.inFavorOfRegenLab ?? null,
      favorReason: raw.favorReason || null,
      againstReason: raw.againstReason || null,
      summary: raw.summary || null,
      whyEvidenceImpact: raw.whyEvidenceImpact || null,
      painEvidenceSolution: raw.painEvidenceSolution || null,
      soWhat: raw.soWhat || null,
      impactingCommunication: raw.impactingCommunication || null,
      rawGeminiResponse: raw.rawGeminiResponse ?? '',
    };

    this.currentResult.set(result);
    this.view.set('result');

    this.saving.set(true);
    try {
      const id = await this.firebase.add(result);
      const saved = { ...result, id };
      this.currentResult.set(saved);
      this.history.update((prev) => [saved, ...prev]);
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      console.error('Failed to save to Firestore:', e);
      alert(`Failed to save study: ${msg}. Check Firestore rules in Firebase Console.`);
    } finally {
      this.saving.set(false);
    }
  }

  async onDelete(id: string) {
    try {
      await this.firebase.remove(id);
      this.history.update((prev) => prev.filter((h) => h.id !== id));
      if (this.currentResult()?.id === id) {
        this.currentResult.set(null);
        this.view.set('upload');
      }
    } catch (e) {
      console.error('Delete failed:', e);
    }
  }

  onSelectHistory(item: AnalysisResult) {
    this.currentResult.set(item);
    this.view.set('result');
    this.activeTab.set('analyze');
  }

  onNewAnalysis() {
    this.currentResult.set(null);
    this.view.set('upload');
    this.activeTab.set('analyze');
  }
}
