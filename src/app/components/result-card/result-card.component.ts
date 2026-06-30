import { Component, Input, signal } from '@angular/core';
import {
  LucideCheckCircle2,
  LucideAlertCircle,
  LucideBookOpen,
  LucideFlaskConical,
  LucideStethoscope,
  LucidePackage,
  LucideTrendingUp,
  LucideExternalLink,
  LucideThumbsUp,
  LucideThumbsDown,
  LucideMinus,
  LucideCalendar,
  LucideUsers,
  LucideHash,
  LucideLightbulb,
  LucideMicroscope,
  LucideMessageSquareQuote,
  LucidePresentation,
  LucideHeartPulse,
  LucideZap,
  LucideTarget,
  LucideChevronRight,
} from '@lucide/angular';
import { AnalysisResult } from '../../models/analysis-result';
import { UploadService } from '../../services/upload.service';
import { FirebaseService } from '../../services/firebase.service';

@Component({
  selector: 'app-result-card',
  standalone: true,
  imports: [
    LucideCheckCircle2,
    LucideAlertCircle,
    LucideBookOpen,
    LucideFlaskConical,
    LucideStethoscope,
    LucidePackage,
    LucideTrendingUp,
    LucideExternalLink,
    LucideThumbsUp,
    LucideThumbsDown,
    LucideMinus,
    LucideCalendar,
    LucideUsers,
    LucideHash,
    LucideLightbulb,
    LucideMicroscope,
    LucideMessageSquareQuote,
    LucidePresentation,
    LucideHeartPulse,
    LucideZap,
    LucideTarget,
    LucideChevronRight,
  ],
  templateUrl: './result-card.component.html',
})
export class ResultCardComponent {
  @Input({ required: true }) result!: AnalysisResult;

  uploading = signal(false);
  videoUrl = signal('');

  constructor(
    private uploadService: UploadService,
    private firebase: FirebaseService
  ) {}

  ngOnChanges() {
    this.videoUrl.set(this.result?.videoUrl || '');
  }

  formatDate(value: string): string {
    return new Date(value).toLocaleDateString();
  }

  get designItems() {
    const d = this.result.whyEvidenceImpact!.studyDesign;
    return [
      { k: 'Type', v: d.type },
      { k: 'Patients', v: d.patientCount },
      { k: 'Population', v: d.population },
      { k: 'Critère principal', v: d.primaryEndpoint },
    ];
  }

  get painItems() {
    const p = this.result.painEvidenceSolution!;
    return [
      { label: 'Pain', value: p.pain, labelClass: 'text-rose-700', icon: 'heart' },
      { label: 'Evidence', value: p.evidence, labelClass: 'text-orange-700', icon: 'microscope' },
      { label: 'Solution', value: p.solution, labelClass: 'text-emerald-700', icon: 'zap' },
      { label: 'Benefit', value: p.benefit, labelClass: 'text-blue-700', icon: 'trending' },
    ];
  }

  get impactingItems() {
    const c = this.result.impactingCommunication!;
    return [
      { label: 'Why This Study Matters', value: c.whyMatters, icon: 'lightbulb' },
      { label: 'Study Design', value: c.studyDesign, icon: 'microscope' },
      { label: 'Key Findings', value: c.keyFindings, icon: 'trending' },
      { label: 'Clinical Relevance', value: c.clinicalRelevance, icon: 'stethoscope' },
      { label: 'What Should Clinicians Do Differently Tomorrow?', value: c.clinicianAction, icon: 'target' },
    ];
  }

  async onVideoSelected(e: Event) {
    const input = e.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;

    try {
      this.uploading.set(true);
      const url = await this.uploadService.uploadVideo(file);
      await this.firebase.setVideoUrl(this.result.id, url);
      this.videoUrl.set(url);
      alert('Video uploaded successfully!');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Unknown error';
      alert(`Failed to upload video: ${msg}. Check console for details.`);
      console.error('Video upload error:', err);
    } finally {
      this.uploading.set(false);
      input.value = '';
    }
  }
}
