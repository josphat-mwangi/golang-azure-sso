import { Routes } from '@angular/router';
import { Login } from './components/login/login';
import { Dashboard } from './components/dashboard/dashboard';
import { authGuard } from './gaurds/auth.guard';
import { AuthCallbackComponent } from './auth/auth-callback.component';

export const routes: Routes = [
  { path: '', redirectTo: '/dashboard', pathMatch: 'full' },
  {
    path: 'login',
    component: Login,
  },
  { path: 'dashboard', component: Dashboard, canActivate: [authGuard] },
  { path: 'auth/callback', component: AuthCallbackComponent },
  { path: '**', redirectTo: '/dashboard' },
];
