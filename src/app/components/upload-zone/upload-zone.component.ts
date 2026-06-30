import { Component, EventEmitter, Output, signal } from '@angular/core';
import {
  LucideUpload,
  LucideFileText,
  LucideImage,
  LucideX,
  LucideLoader2,
} from '@lucide/angular';
import { UploadService } from '../../services/upload.service';
import { AnalyzeService } from '../../services/analyze.service';

type Stage = 'idle' | 'uploading' | 'analyzing' | 'done' | 'error';

export interface AnalysisCompletePayload {
  raw: any;
  fileUrl: string;
  publicId: string;
  fileName: string;
  format: string;
}

@Component({
  selector: 'app-upload-zone',
  standalone: true,
  imports: [
    LucideUpload,
    LucideFileText,
    LucideImage,
    LucideX,
    LucideLoader2,
  ],
  template: `
    <div class="w-full">
      @if (stage() === 'idle' || stage() === 'error') {
        <div
          (click)="fileInput.click()"
          (dragover)="onDragOver($event)"
          (dragleave)="onDragLeave($event)"
          (drop)="onDrop($event)"
          class="relative border-2 border-dashed rounded-2xl p-12 text-center cursor-pointer transition-all duration-300 group"
          [class.border-emerald-500]="isDragActive()"
          [class.bg-emerald-50]="isDragActive()"
          [class.scale-105]="isDragActive()"
          [class.border-slate-300]="!isDragActive()"
          [class.bg-white]="!isDragActive()"
          [class.hover:border-emerald-400]="!isDragActive()"
        >
          <input
            #fileInput
            type="file"
            class="hidden"
            accept="application/pdf,image/jpeg,image/png,image/webp,image/gif"
            (change)="onFileSelected($event)"
          />
          <div class="flex flex-col items-center gap-4">
            <div
              class="w-16 h-16 rounded-2xl flex items-center justify-center transition-all duration-300"
              [class.bg-emerald-500]="isDragActive()"
              [class.text-white]="isDragActive()"
              [class.bg-slate-100]="!isDragActive()"
              [class.text-slate-400]="!isDragActive()"
            >
              <svg lucideUpload [size]="32"></svg>
            </div>
            <div>
              <p class="text-lg font-semibold text-slate-700">
                {{ isDragActive() ? 'Drop your study here' : 'Upload a Scientific Study' }}
              </p>
              <p class="text-sm text-slate-500 mt-1">
                Drag &amp; drop or click to browse — PDF, JPG, PNG, WEBP
              </p>
            </div>
            <div class="flex gap-3 mt-2">
              <span class="flex items-center gap-1.5 text-xs text-slate-400 bg-slate-100 px-3 py-1.5 rounded-full">
                <svg lucideFileText [size]="12"></svg> PDF
              </span>
              <span class="flex items-center gap-1.5 text-xs text-slate-400 bg-slate-100 px-3 py-1.5 rounded-full">
                <svg lucideImage [size]="12"></svg> Images
              </span>
            </div>
          </div>
          @if (stage() === 'error') {
            <div class="mt-6 flex items-center gap-2 text-red-600 bg-red-50 border border-red-200 rounded-xl px-4 py-3 text-sm">
              <svg lucideX [size]="16"></svg>
              <span>{{ errorMsg() }}</span>
              <button (click)="reset($event)" class="ml-auto text-red-400 hover:text-red-600">
                Retry
              </button>
            </div>
          }
        </div>
      } @else {
        <div class="border-2 border-slate-200 rounded-2xl p-10 bg-white text-center">
          <div class="flex flex-col items-center gap-5">
            <div class="relative w-20 h-20">
              <svg class="w-20 h-20 -rotate-90" viewBox="0 0 80 80">
                <circle cx="40" cy="40" r="34" stroke="#e2e8f0" stroke-width="8" fill="none" />
                <circle
                  cx="40" cy="40" r="34"
                  stroke="#10b981" stroke-width="8" fill="none"
                  [attr.stroke-dasharray]="circumference"
                  [attr.stroke-dashoffset]="circumference * (1 - progress() / 100)"
                  stroke-linecap="round"
                  class="transition-all duration-700"
                />
              </svg>
              <div class="absolute inset-0 flex items-center justify-center">
                <svg lucideLoader2 [size]="24" class="text-emerald-500 animate-spin"></svg>
              </div>
            </div>
            <div>
              <p class="font-semibold text-slate-700 text-lg">
                {{ stage() === 'uploading' ? 'Uploading document...' : 'Analyzing study...' }}
              </p>
              @if (selectedFile()) {
                <p class="text-sm text-slate-400 mt-1 truncate max-w-xs mx-auto">{{ selectedFile()?.name }}</p>
              }
              <p class="text-xs text-slate-400 mt-2">
                {{ stage() === 'uploading'
                  ? 'Securely uploading your document...'
                  : 'Scanning for publication status and RegenLab relevance...' }}
              </p>
            </div>
            <div class="w-full max-w-xs bg-slate-100 rounded-full h-2">
              <div class="bg-emerald-500 h-2 rounded-full transition-all duration-700" [style.width.%]="progress()"></div>
            </div>
          </div>
        </div>
      }
    </div>
  `,
})
export class UploadZoneComponent {
  @Output() analysisComplete = new EventEmitter<AnalysisCompletePayload>();

  stage = signal<Stage>('idle');
  errorMsg = signal('');
  selectedFile = signal<File | null>(null);
  progress = signal(0);
  isDragActive = signal(false);

  readonly circumference = 2 * Math.PI * 34;

  constructor(
    private uploadService: UploadService,
    private analyzeService: AnalyzeService
  ) {}

  private get busy(): boolean {
    return this.stage() === 'uploading' || this.stage() === 'analyzing';
  }

  onDragOver(e: DragEvent) {
    e.preventDefault();
    if (!this.busy) this.isDragActive.set(true);
  }

  onDragLeave(e: DragEvent) {
    e.preventDefault();
    this.isDragActive.set(false);
  }

  onDrop(e: DragEvent) {
    e.preventDefault();
    this.isDragActive.set(false);
    if (this.busy) return;
    const file = e.dataTransfer?.files?.[0];
    if (file) this.processFile(file);
  }

  onFileSelected(e: Event) {
    const input = e.target as HTMLInputElement;
    const file = input.files?.[0];
    if (file) this.processFile(file);
    input.value = '';
  }

  reset(e: Event) {
    e.stopPropagation();
    this.stage.set('idle');
    this.selectedFile.set(null);
    this.errorMsg.set('');
    this.progress.set(0);
  }

  private async processFile(file: File) {
    this.selectedFile.set(file);
    this.errorMsg.set('');
    this.stage.set('uploading');
    this.progress.set(20);

    try {
      const uploadData = await this.uploadService.uploadStudy(file);

      this.progress.set(55);
      this.stage.set('analyzing');

      const analyzeData = await this.analyzeService.analyze(
        uploadData.url,
        uploadData.format
      );

      this.progress.set(100);
      this.stage.set('done');

      this.analysisComplete.emit({
        raw: analyzeData,
        fileUrl: uploadData.url,
        publicId: uploadData.publicId,
        fileName: file.name,
        format: uploadData.format,
      });
    } catch (err: unknown) {
      this.errorMsg.set(err instanceof Error ? err.message : 'An error occurred');
      this.stage.set('error');
    }
  }
}
