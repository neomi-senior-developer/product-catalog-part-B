export const API_BASE_URL = 'https://services.odata.org/V4/Northwind/Northwind.svc/';

export const PAGE_SIZE = 10;

export const PRODUCT_SELECT_FIELDS = [
  'ProductID',
  'ProductName',
  'UnitPrice',
  'CategoryID',
  'UnitsInStock',
  'Discontinued',
].join(',');

export const CATEGORY_SELECT_FIELDS = ['CategoryID', 'CategoryName'].join(',');
