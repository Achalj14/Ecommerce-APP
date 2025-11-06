import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../service/auth.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.css']
})
export class LoginComponent {
  loginData = {
    email: '',
    password: ''
  };
  errorMessage = '';
  isLoading = false;

  constructor(
    private authService: AuthService,
    private router: Router
  ) {
    // Redirect if already logged in
    if (this.authService.isLoggedIn()) {
      this.router.navigate(['/categories']);
    }
  }

  onSubmit() {
    this.errorMessage = '';

    // Validation
    if (!this.loginData.email) {
      this.errorMessage = 'Email is required';
      return;
    }

    if (!this.loginData.password) {
      this.errorMessage = 'Password is required';
      return;
    }

    // Call login API
    this.isLoading = true;
    this.authService.login(this.loginData.email, this.loginData.password).subscribe({
      next: (response) => {
        this.isLoading = false;
        console.log('Login response:', response);
        console.log('Token stored:', localStorage.getItem('token')); 
        // Redirect to categories page
        setTimeout(() => {
        this.router.navigate(['/categories']);
      }, 100);
      },
      error: (error) => {
        this.isLoading = false;
        this.errorMessage = error.error?.message || 'Invalid email or password';
      }
    });
  }
}