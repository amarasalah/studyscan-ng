import { Component, EventEmitter, Input, Output } from '@angular/core';
import {
  LucideFileText,
  LucideCheckCircle2,
  LucideXCircle,
  LucideThumbsUp,
  LucideThumbsDown,
  LucideMinus,
  LucideTrash2,
} from '@lucide/angular';
import { AnalysisResult } from '../../models/analysis-result';

@Component({
  selector: 'app-history-list',
  standalone: true,
  imports: [
    LucideFileText,
    LucideCheckCircle2,
    LucideXCircle,
    LucideThumbsUp,
    LucideThumbsDown,
    LucideMinus,
    LucideTrash2,
  ],
  template: `
    @if (items.length === 0) {
      <div class="text-center py-12">
        <div class="w-14 h-14 bg-slate-100 rounded-2xl flex items-center justify-center mx-auto mb-3">
          <svg lucideFileText [size]="24" class="text-slate-400"></svg>
        </div>
        <p class="text-slate-500 text-sm font-medium">No analyses yet</p>
        <p class="text-slate-400 text-xs mt-1">Upload a study to get started</p>
      </div>
    } @else {
      <div class="space-y-2">
        @for (item of items; track item.id) {
          <button
            (click)="select.emit(item)"
            class="w-full text-left rounded-xl border p-3.5 transition-all duration-200 group"
            [class.border-emerald-400]="selectedId === item.id"
            [class.bg-emerald-50]="selectedId === item.id"
            [class.shadow-sm]="selectedId === item.id"
            [class.border-slate-200]="selectedId !== item.id"
            [class.bg-white]="selectedId !== item.id"
            [class.hover:border-slate-300]="selectedId !== item.id"
          >
            <div class="flex items-start gap-3">
              <div class="flex-1 min-w-0">
                <p class="text-sm font-semibold text-slate-700 truncate">{{ item.fileName }}</p>
                <p class="text-xs text-slate-400 mt-0.5">{{ formatDate(item.createdAt) }}</p>
                <div class="flex items-center gap-2 mt-2">
                  <span
                    class="flex items-center gap-1 text-xs px-2 py-0.5 rounded-full font-medium"
                    [class.bg-emerald-100]="item.isPublished"
                    [class.text-emerald-700]="item.isPublished"
                    [class.bg-orange-100]="!item.isPublished"
                    [class.text-orange-700]="!item.isPublished"
                  >
                    @if (item.isPublished) {
                      <svg lucideCheckCircle2 [size]="10"></svg> Published
                    } @else {
                      <svg lucideXCircle [size]="10"></svg> Unpublished
                    }
                  </span>
                  <span
                    class="flex items-center gap-1 text-xs px-2 py-0.5 rounded-full font-medium"
                    [class.bg-blue-100]="item.inFavorOfRegenLab === true"
                    [class.text-blue-700]="item.inFavorOfRegenLab === true"
                    [class.bg-red-100]="item.inFavorOfRegenLab === false"
                    [class.text-red-700]="item.inFavorOfRegenLab === false"
                    [class.bg-slate-100]="item.inFavorOfRegenLab === null"
                    [class.text-slate-500]="item.inFavorOfRegenLab === null"
                  >
                    @if (item.inFavorOfRegenLab === true) {
                      <svg lucideThumbsUp [size]="10"></svg> Pro-Regen
                    } @else if (item.inFavorOfRegenLab === false) {
                      <svg lucideThumbsDown [size]="10"></svg> Against
                    } @else {
                      <svg lucideMinus [size]="10"></svg> N/A
                    }
                  </span>
                </div>
              </div>
              <span
                (click)="onDelete($event, item.id)"
                class="opacity-0 group-hover:opacity-100 w-7 h-7 rounded-lg flex items-center justify-center text-slate-400 hover:text-red-500 hover:bg-red-50 transition-all flex-shrink-0"
              >
                <svg lucideTrash2 [size]="14"></svg>
              </span>
            </div>
          </button>
        }
      </div>
    }
  `,
})
export class HistoryListComponent {
  @Input() items: AnalysisResult[] = [];
  @Input() selectedId?: string;
  @Output() select = new EventEmitter<AnalysisResult>();
  @Output() delete = new EventEmitter<string>();

  formatDate(value: string): string {
    return new Date(value).toLocaleDateString();
  }

  onDelete(e: Event, id: string) {
    e.stopPropagation();
    this.delete.emit(id);
  }
}
