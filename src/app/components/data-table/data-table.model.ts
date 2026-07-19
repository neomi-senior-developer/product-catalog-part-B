export interface DataTableColumn {
  key: string;
  label: string;
  sortable?: boolean;
  formatter?: (value: unknown) => string;
}

export type DataTableSortDirection = 'asc' | 'desc';

export interface DataTableSortEvent {
  key: string;
  dir: DataTableSortDirection;
}
