import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { concatMap, Observable } from 'rxjs';
import {environment} from "../../environments/environments";

@Injectable({ providedIn: 'root' })
export class CategoryService {

  constructor(private http: HttpClient) {}
getHeaders(): Observable<HttpHeaders> {
  return new Observable<HttpHeaders>((observer) => {
    const token = localStorage.getItem('token');
    const headers = new HttpHeaders({
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    });

    observer.next(headers);
    observer.complete();
  });
}


 // 🟢 Get All Categories
  getAll(): Observable<any> {
    return this.getHeaders().pipe(
      concatMap(headers => this.http.get(environment.nodeURL + 'categories/getAllCategory', { headers }))
    );
  }

  // 🟢 Create Category
  create(data: any): Observable<any> {
    return this.getHeaders().pipe(
      concatMap(headers => this.http.post(environment.nodeURL + 'categories/createCategory', data, { headers }))
    );
  }

  // 🟢 Update Category
  update(id: string, data: any): Observable<any> {
    return this.getHeaders().pipe(
      concatMap(headers => this.http.put(environment.nodeURL + `categories/updateCategory/${id}`, data, { headers }))
    );
  }

  // 🟢 Delete Category
  delete(id: string): Observable<any> {
    return this.getHeaders().pipe(
      concatMap(headers => this.http.delete(environment.nodeURL + `categories/deleteCategory/${id}`, { headers }))
    );
  }
}
