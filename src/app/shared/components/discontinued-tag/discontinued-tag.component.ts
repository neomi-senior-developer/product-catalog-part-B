import { Component, Input } from '@angular/core';

import { TagModule } from 'primeng/tag';

@Component({
  selector: 'app-discontinued-tag',
  imports: [TagModule],
  template: `
    @if (discontinued) {
      <p-tag severity="danger" value="Discontinued" />
    }
  `,
})
export class DiscontinuedTagComponent {
  @Input() discontinued = false;
}
