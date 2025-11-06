import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders, HttpParams } from '@angular/common/http';
import { concatMap, Observable } from 'rxjs';
import {environment} from "../../environments/environments";

@Injectable({ providedIn: 'root' })
export class ProductService {
  private apiUrl = 'http://192.168.0.45:4000/api/v1/product';

  constructor(private http: HttpClient) {}

   private getHeaders(): Observable<HttpHeaders> {
    return new Observable<HttpHeaders>((observer) => {
      const token = localStorage.getItem('token');
      const headers = new HttpHeaders({
        'Authorization': `Bearer ${token}`
      });
      observer.next(headers);
      observer.complete();
    });
  }

  // 🟢 Get all products with pagination
  getAll(
  page: number = 1,
  limit: number = 10,
  searchTerm: string = '',
  sortBy: 'asc' | 'desc' | '' = ''
): Observable<any> {
  let params = new HttpParams()
    .set('page', page.toString())
    .set('limit', limit.toString());

  if (searchTerm) {
    params = params.set('search', searchTerm);
  }

  if (sortBy) {
    params = params.set('sort', sortBy);
  }

  // ✅ Add headers using getHeaders()
  return this.getHeaders().pipe(
    concatMap(headers =>
      this.http.get<any>(this.apiUrl, { headers, params })
    )
  );
}


  // 🟢 Create a product
  create(data: any): Observable<any> {
    return this.getHeaders().pipe(
      concatMap(headers =>
        this.http.post(environment.nodeURL + 'product', data, { headers })
      )
    );
  }

  // 🟢 Update a product
  update(id: string, data: any): Observable<any> {
    return this.getHeaders().pipe(
      concatMap(headers =>
        this.http.put(environment.nodeURL + `product/${id}`, data, { headers })
      )
    );
  }

  // 🟢 Delete a product
  delete(id: string): Observable<any> {
    return this.getHeaders().pipe(
      concatMap(headers =>
        this.http.delete(environment.nodeURL + `product/${id}`, { headers })
      )
    );
  }

  // 🟢 Upload CSV file
  uploadCSV(file: File): Observable<any> {
    const formData = new FormData();
    formData.append('file', file);
    return this.getHeaders().pipe(
      concatMap(headers =>
        this.http.post(environment.nodeURL + `product/bulk-upload`, formData, { headers })
      )
    );
  }

  // 🟢 Download report
  downloadReport(format: 'csv' | 'xlsx'): Observable<Blob> {
    return this.getHeaders().pipe(
      concatMap(headers =>
        this.http.get(environment.nodeURL + `product/report?format=${format}`, {
          headers,
          responseType: 'blob'
        })
      )
    );
  }
}
