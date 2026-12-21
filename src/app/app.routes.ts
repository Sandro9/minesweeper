import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    pathMatch: 'prefix',
    loadComponent: () => import('./domain/layout/layout').then((m) => m.LayoutComponent),
    children: [
      {
        path: '',
        pathMatch: 'full',
        loadComponent: () => import('./pages/menu').then((m) => m.MenuComponent),
      },
      {
        path: 'settings',
        loadComponent: () => import('./pages/settings').then((m) => m.SettingsComponent),
      },
      {
        path: 'game',
        loadComponent: () => import('./pages/game').then((m) => m.GameComponent),
      },
      {
        path: 'endless',
        loadComponent: () => import('./pages/endless').then((m) => m.EndlessComponent),
      },
      {
        path: '**',
        redirectTo: '',
      },
    ],
  },
];
