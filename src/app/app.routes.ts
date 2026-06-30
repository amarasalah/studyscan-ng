import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./pages/scanner/scanner.component').then((m) => m.ScannerComponent),
  },
  {
    path: 'anatomy',
    loadComponent: () =>
      import('./pages/anatomy/anatomy.component').then((m) => m.AnatomyComponent),
  },
  { path: '**', redirectTo: '' },
];
