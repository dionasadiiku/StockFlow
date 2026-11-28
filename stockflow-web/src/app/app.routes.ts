import { Routes } from '@angular/router';
import { adminGuard, authGuard } from './auth.guard';
import { Login } from './login';
import { Orders } from './orders';
import { Products } from './products';
import { Shell } from './shell';
import { Users } from './users';
import { History } from './history';

export const routes: Routes = [
  { path: 'login', component: Login },
  {
    path: '',
    component: Shell,
    canActivate: [authGuard],
    children: [
      { path: 'products', component: Products },
      { path: 'orders', component: Orders },
      { path: 'history', component: History },
      { path: 'users', component: Users, canActivate: [adminGuard] },
      { path: '', pathMatch: 'full', redirectTo: 'products' }
    ]
  },
  { path: '**', redirectTo: '' }
];