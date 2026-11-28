import { Routes } from '@angular/router';
import { adminGuard, authGuard } from './auth.guard';
import { Dashboard } from './dashboard';
import { History } from './history';
import { Login } from './login';
import { Orders } from './orders';
import { Products } from './products';
import { Purchases } from './purchases';
import { Shell } from './shell';
import { Suppliers } from './suppliers';
import { Users } from './users';

export const routes: Routes = [
  { path: 'login', component: Login },
  {
    path: '',
    component: Shell,
    canActivate: [authGuard],
    children: [
      { path: 'dashboard', component: Dashboard },
      { path: 'products', component: Products },
      { path: 'orders', component: Orders },
      { path: 'history', component: History },
      { path: 'suppliers', component: Suppliers, canActivate: [adminGuard] },
      { path: 'purchases', component: Purchases, canActivate: [adminGuard] },
      { path: 'users', component: Users, canActivate: [adminGuard] },
      { path: '', pathMatch: 'full', redirectTo: 'dashboard' }
    ]
  },
  { path: '**', redirectTo: '' }
];