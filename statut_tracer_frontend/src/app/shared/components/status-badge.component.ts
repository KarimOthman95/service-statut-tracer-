import { Component, computed, input } from '@angular/core';
import { STATUS_LABELS, TicketStatus } from '../../core/models/api.models';

@Component({
  selector: 'app-status-badge',
  standalone: true,
  template: `
    <span
      class="inline-flex items-center px-3 py-0.5 rounded-full text-xs font-semibold whitespace-nowrap"
      [class]="badgeClasses()"
    >
      {{ label() }}
    </span>
  `,
})
export class StatusBadgeComponent {
  readonly status = input.required<TicketStatus>();

  readonly label = computed(() => STATUS_LABELS[this.status()] ?? this.status());

  readonly badgeClasses = computed(() => {
    switch (this.status()) {
      case 'RECEIVED':
        return 'border border-dashed border-navy-700 bg-white text-navy-900';
      case 'IN_PROGRESS':
        return 'border border-navy-200 bg-navy-50 text-navy-900';
      case 'READY':
        return 'border border-navy-900 bg-amberwarm-400/90 text-navy-900';
      case 'ARCHIVED':
        return 'border border-emerald-200 bg-emerald-50 text-emerald-800';
      default:
        return 'border border-slate-200 bg-slate-50 text-slate-700';
    }
  });
}
