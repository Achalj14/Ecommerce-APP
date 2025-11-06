import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { ProductService } from '../service/product.service';
import { CategoryService } from '../service/category.service';
import { debounceTime, Subject } from 'rxjs';

@Component({
  selector: 'app-product',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './products.component.html',
  styleUrls: ['./products.component.css'],
})
export class ProductsComponent implements OnInit {
  Math = Math;
  products: any[] = [];
  categories: any[] = [];
  newProduct = { name: '', price: '', image_url: '', category_id: '' };
  selectedFile: File | null = null;
  page = 1;
  limit = 10;
  total = 0;
  
  // Search and Sort
  searchTerm = '';
  sortBy: 'asc' | 'desc' | '' = '';
  private searchSubject = new Subject<string>();

  // Edit mode
  isEditing = false;
  editingProduct: any = null;

  constructor(
    private productService: ProductService,
    private categoryService: CategoryService,
    private router: Router
  ) {
    // Debounce search input
    this.searchSubject.pipe(debounceTime(300)).subscribe((searchValue) => {
      this.searchTerm = searchValue;
      this.page = 1; // Reset to first page on search
      this.loadProducts();
    });
  }

  ngOnInit() {
    this.loadCategories();
    this.loadProducts();
  }

  loadProducts() {
    this.productService
      .getAll(this.page, this.limit, this.searchTerm, this.sortBy)
      .subscribe((res) => {
        this.products = res.products || [];
        this.total = res.total;
      });
  }

  loadCategories() {
    this.categoryService.getAll().subscribe((data) => (this.categories = data));
  }

  addProduct() {
    if (!this.newProduct.category_id) return alert('Select a category first!');
    this.productService.create(this.newProduct).subscribe(() => {
      this.newProduct = { name: '', price: '', image_url: '', category_id: '' };
      this.loadProducts();
    });
  }

  // Edit product
  editProduct(product: any) {
    this.isEditing = true;
    this.editingProduct = { ...product }; // Create a copy
    // Scroll to top
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  updateProduct() {
    if (!this.editingProduct.category_id) return alert('Select a category first!');
    
    this.productService.update(this.editingProduct.id, this.editingProduct).subscribe({
      next: () => {
        alert('Product updated successfully!');
        this.cancelEdit();
        this.loadProducts();
      },
      error: (err) => {
        alert('Failed to update product');
        console.error(err);
      }
    });
  }

  cancelEdit() {
    this.isEditing = false;
    this.editingProduct = null;
  }

  deleteProduct(id: string) {
    if (confirm('Are you sure you want to delete this product?')) {
      this.productService.delete(id).subscribe(() => this.loadProducts());
    }
  }

  onFileChange(event: any) {
    this.selectedFile = event.target.files[0];
  }

  uploadCSV() {
    if (this.selectedFile) {
      this.productService.uploadCSV(this.selectedFile).subscribe({
        next: () => {
          alert('Upload successful!');
          this.loadProducts();
        },
        error: () => alert('Upload failed.')
      });
    }
  }

  downloadReport(format: 'csv' | 'xlsx') {
    this.productService.downloadReport(format).subscribe((blob) => {
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `products_report.${format}`;
      a.click();
    });
  }

  nextPage() {
    if (this.page * this.limit < this.total) {
      this.page++;
      this.loadProducts();
    }
  }

  prevPage() {
    if (this.page > 1) {
      this.page--;
      this.loadProducts();
    }
  }

  goToCategories() {
    this.router.navigate(['/categories']);
  }

  // Search functionality
  onSearchChange(searchValue: string) {
    this.searchSubject.next(searchValue);
  }

  clearSearch() {
    this.searchTerm = '';
    this.page = 1;
    this.loadProducts();
  }

  // Sort functionality
  onSortChange(sortOrder: 'asc' | 'desc' | '') {
    this.sortBy = sortOrder;
    this.page = 1; // Reset to first page on sort
    this.loadProducts();
  }
}