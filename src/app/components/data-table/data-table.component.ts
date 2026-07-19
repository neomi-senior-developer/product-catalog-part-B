import { NgTemplateOutlet } from '@angular/common';
import { Component, ContentChildren, EventEmitter, Input, Output, QueryList, TemplateRef } from '@angular/core';

import { SortEvent } from 'primeng/api';
import { CheckboxModule } from 'primeng/checkbox';
import { SkeletonModule } from 'primeng/skeleton';
import { TableModule } from 'primeng/table';

import { CellTemplateDirective } from './cell-template.directive';
import { DataTableColumn, DataTableSortEvent } from './data-table.model';

@Component({
  selector: 'app-data-table',
  imports: [NgTemplateOutlet, CheckboxModule, SkeletonModule, TableModule],
  templateUrl: './data-table.component.html',
  styleUrl: './data-table.component.scss',
})
export class DataTableComponent {
  @Input({ required: true }) columns: DataTableColumn[] = [];
  @Input({ required: true }) data: Record<string, unknown>[] = [];
  @Input() loading = false;
  @Input() selectable = false;
  @Input() emptyText = 'No data available.';
  @Input() paginator = false;
  @Input() rows = 10;

  @Output() readonly clickRow = new EventEmitter<Record<string, unknown>>();
  @Output() readonly sortChange = new EventEmitter<DataTableSortEvent>();
  @Output() readonly selectionChange = new EventEmitter<Record<string, unknown>[]>();

  @ContentChildren(CellTemplateDirective) cellTemplates!: QueryList<CellTemplateDirective>;

  selectedRows: Record<string, unknown>[] = [];
  sortField: string | null = null;
  sortOrder = 1;

  /** Placeholder rows for the loading skeleton. */
  readonly skeletonRows = Array.from({ length: 10 });

  private get cellTemplateMap(): Map<string, TemplateRef<{ $implicit: Record<string, unknown> }>> {
    const map = new Map<string, TemplateRef<{ $implicit: Record<string, unknown> }>>();
    this.cellTemplates?.forEach((template) => map.set(template.columnKey, template.templateRef));
    return map;
  }

  cellTemplateFor(key: string): TemplateRef<{ $implicit: Record<string, unknown> }> | null {
    return this.cellTemplateMap.get(key) ?? null;
  }

  /**
   * `[customSort]="true"` on the underlying `p-table` stops it from sorting
   * `data` itself — this only tracks (field, order) view-state for the sort
   * icon and forwards the click as `sortChange`. Reordering is the
   * consumer's responsibility.
   */
  onSort(event: SortEvent): void {
    const { field, order } = event;
    if (typeof field !== 'string' || typeof order !== 'number') {
      return;
    }
    this.sortField = field;
    this.sortOrder = order;
    this.sortChange.emit({ key: field, dir: order === 1 ? 'asc' : 'desc' });
  }

  onRowClick(row: Record<string, unknown>, event: Event): void {
    if ((event.target as HTMLElement).closest('.data-table__select-cell')) {
      return;
    }
    this.clickRow.emit(row);
  }

  onSelectionChange(rows: Record<string, unknown>[]): void {
    this.selectedRows = rows;
    this.selectionChange.emit(rows);
  }
}
