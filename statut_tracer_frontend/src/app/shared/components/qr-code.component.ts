import { Component, effect, input, signal } from '@angular/core';
import QRCode from 'qrcode';

@Component({
  selector: 'app-qr-code',
  standalone: true,
  template: `
    @if (dataUrl()) {
      <img
        [src]="dataUrl()"
        [alt]="alt()"
        [width]="size()"
        [height]="size()"
        class="rounded-lg bg-white p-1.5 border border-lavender-border"
      />
    } @else {
      <div
        class="rounded-lg bg-navy-50 border border-lavender-border animate-pulse"
        [style.width.px]="size()"
        [style.height.px]="size()"
      ></div>
    }
  `,
})
export class QrCodeComponent {
  readonly value = input.required<string>();
  readonly size = input<number>(140);
  readonly alt = input<string>('QR Code de suivi');

  readonly dataUrl = signal<string | null>(null);

  constructor() {
    effect(() => {
      const val = this.value();
      const width = this.size();
      if (!val) {
        this.dataUrl.set(null);
        return;
      }
      QRCode.toDataURL(val, {
        width,
        margin: 1,
        color: {
          dark: '#17145A',
          light: '#FFFFFF',
        },
      })
        .then((url) => this.dataUrl.set(url))
        .catch(() => this.dataUrl.set(null));
    });
  }
}
