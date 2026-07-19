import { Directive, inject, Input, TemplateRef } from '@angular/core';

@Directive({ selector: '[appCellTemplate]', standalone: true })
export class CellTemplateDirective {
  @Input('appCellTemplate') columnKey = '';
  readonly templateRef = inject<TemplateRef<{ $implicit: Record<string, unknown> }>>(TemplateRef);
}
