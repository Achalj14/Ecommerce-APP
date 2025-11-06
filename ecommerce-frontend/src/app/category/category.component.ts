import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { CategoryService } from '../service/category.service';

@Component({
  selector: 'app-category',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './category.component.html',
  styleUrls: ['./category.component.css']
})
export class CategoryComponent implements OnInit {
  categories: any[] = [];
  newCategory = { name: '' };
  editingCategory: any = null;
  errorMessage: string = '';

  constructor(
    private categoryService: CategoryService,
    private router: Router  // Inject Router
  ) {}

  ngOnInit() {
    this.loadCategories();
  }

  loadCategories() {
    this.categoryService.getAll().subscribe((data) => {
      this.categories = data;
    });
  }

  addCategory() {
  if (!this.newCategory.name.trim()) {
    this.errorMessage = 'Please enter a category name';
    return;
  }

  this.categoryService.create(this.newCategory).subscribe({
    next: () => {
      this.newCategory = { name: '' };
      this.errorMessage = '';
      this.loadCategories();
      alert('✅ Category added successfully!');
    },
    error: (err) => {
      if (err.error?.error === 'Category already exists') {
        this.errorMessage = '⚠️ Category already exists!';
      } else {
        this.errorMessage = '❌ Failed to add category. Please try again.';
      }
      console.error('Error adding category:', err);
    }
  });
}
  editCategory(category: any) {
    this.editingCategory = { ...category };
  }

  updateCategory() {
    this.categoryService.update(this.editingCategory.id, this.editingCategory).subscribe(() => {
      this.editingCategory = null;
      this.loadCategories();
    });
  }

  cancelEdit() {
    this.editingCategory = null;
  }

  deleteCategory(id: string) {
    if (confirm('Are you sure you want to delete this category?')) {
      this.categoryService.delete(id).subscribe(() => {
        this.loadCategories();
      });
    }
  }

  // Navigate to products using Router
  goToProducts() {
    this.router.navigate(['/products']);
  }
}