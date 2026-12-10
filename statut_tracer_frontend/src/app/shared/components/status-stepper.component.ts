import { Component, computed, input } from '@angular/core';
import { DatePipe } from '@angular/common';
import { STATUS_LABELS, TicketHistoryItem, TicketStatus } from '../../core/models/api.models';

interface StepView {
  key: TicketStatus;
  label: string;
  state: 'completed' | 'current' | 'upcoming';
  timestamp: string | null;
}

const ORDERED_STEPS: TicketStatus[] = ['RECEIVED', 'IN_PROGRESS', 'READY', 'ARCHIVED'];

@Component({
  selector: 'app-status-stepper',
  standalone: true,
  imports: [DatePipe],
  template: `
    <div class="w-full py-2">
      <div class="grid grid-cols-4 gap-2 relative">
        @for (step of steps(); track step.key; let idx = $index) {
          <div class="flex flex-col items-center text-center relative">
            @if (idx < 3) {
              <div
                class="hidden sm:block absolute top-4 left-1/2 w-full h-0.5 -z-0"
                [class]="
                  step.state === 'completed'
                    ? 'bg-navy-600'
                    : 'border-t-2 border-dashed border-navy-200 bg-transparent'
                "
              ></div>
            }

            <div class="relative z-10 flex items-center justify-center w-8 h-8 rounded-full bg-white">
              @if (step.state === 'completed') {
                <span
                  class="flex items-center justify-center w-8 h-8 rounded-full bg-amberwarm-400 border-2 border-navy-900 text-navy-900"
                >
                  <svg viewBox="0 0 20 20" fill="currentColor" class="w-4 h-4" aria-hidden="true">
                    <path
                      fill-rule="evenodd"
                      d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                      clip-rule="evenodd"
                    />
                  </svg>
                </span>
              } @else if (step.state === 'current') {
                <span
                  class="flex items-center justify-center w-8 h-8 rounded-full bg-white border-2 border-navy-900"
                >
                  <span class="w-3 h-3 rounded-full bg-navy-900"></span>
                </span>
              } @else {
                <span
                  class="flex items-center justify-center w-8 h-8 rounded-full bg-white border-2 border-dashed border-navy-300"
                ></span>
              }
            </div>

            <span
              class="mt-2 text-xs font-semibold"
              [class]="step.state === 'upcoming' ? 'text-navy-600/70' : 'text-navy-900'"
            >
              {{ step.label }}
            </span>

            @if (showTimestamps()) {
              <span class="mt-0.5 text-[11px] text-navy-600/80">
                @if (step.timestamp) {
                  {{ step.timestamp | date: 'dd/MM · HH:mm' }}
                } @else {
                  —
                }
              </span>
            }
          </div>
        }
      </div>
    </div>
  `,
})
export class StatusStepperComponent {
  readonly status = input.required<TicketStatus>();
  readonly history = input<TicketHistoryItem[]>([]);
  readonly showTimestamps = input<boolean>(true);

  readonly steps = computed<StepView[]>(() => {
    const currentIdx = ORDERED_STEPS.indexOf(this.status());
    const historyMap = new Map<TicketStatus, string>();
    for (const item of this.history()) {
      if (!historyMap.has(item.status)) {
        historyMap.set(item.status, item.changedAt);
      }
    }

    return ORDERED_STEPS.map((key, idx) => {
      let state: StepView['state'] = 'upcoming';
      if (idx < currentIdx || (this.status() === 'ARCHIVED' && idx === 3)) {
        state = 'completed';
      } else if (idx === currentIdx) {
        state = 'current';
      }
      return {
        key,
        label: STATUS_LABELS[key],
        state,
        timestamp: historyMap.get(key) ?? null,
      };
    });
  });
}
