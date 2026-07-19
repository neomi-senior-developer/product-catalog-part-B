import { Category } from './category.model';
import { OrderDetail } from './order-detail.model';

export interface Product {
  ProductID: number;
  ProductName: string;
  UnitPrice: number;
  CategoryID: number;
  UnitsInStock: number;
  Discontinued: boolean;
}

export interface ProductDetail {
  ProductID: number;
  ProductName: string;
  SupplierID: number;
  CategoryID: number;
  QuantityPerUnit: string;
  UnitPrice: number;
  UnitsInStock: number;
  UnitsOnOrder: number;
  ReorderLevel: number;
  Discontinued: boolean;
  Category: Category;
  Order_Details: OrderDetail[];
}
