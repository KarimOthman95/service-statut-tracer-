import { NgOptimizedImage } from '@angular/common';
import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-brand-logo',
  standalone: true,
  imports: [RouterLink, NgOptimizedImage],
  template: `
    <a
      [routerLink]="link()"
      class="inline-flex items-center gap-2.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-coral-500 rounded-lg"
    >
      <span
        class="inline-flex items-center justify-center w-[53px] h-[53px] rounded-lg"
        [class]="inverted() ? 'bg-white text-navy-900' : 'text-navy-900'"
      >
        <img
          ngSrc="/brand-logo-2.svg"
          width="53"
          height="53"
          alt=""
          aria-hidden="true"
          class="w-[53px] h-[53px]"
          priority
        />
      </span>
      <span
        class="text-lg font-bold tracking-tight"
        [class]="inverted() ? 'text-white' : 'text-navy-900'"
      >
        StatusTracker
      </span>
    </a>
  `,
})
export class BrandLogoComponent {
  readonly link = input<string>('/');
  readonly inverted = input<boolean>(false);
}
