import { Routes } from '@angular/router';
import { CategoryComponent } from './category/category.component';
import { ProductsComponent } from './products/products.component';
import { LoginComponent } from './login/login.component';
import { RegisterComponent } from './register/register.component';
import { authGuard } from './auth.guard';

export const routes: Routes = [
  { path: '', redirectTo: '/register', pathMatch: 'full' },  // Changed to register
  { path: 'login', component: LoginComponent },
  { path: 'register', component: RegisterComponent },
  { 
    path: 'categories', 
    component: CategoryComponent,
    canActivate: [authGuard]
  },
  { 
    path: 'products', 
    component: ProductsComponent,
    canActivate: [authGuard]
  },
  { path: '**', redirectTo: '/register' }  // Changed to register
];