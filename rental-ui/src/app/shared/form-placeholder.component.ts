import { Component, inject } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';

@Component({
  standalone: true,
  imports: [RouterLink],
  template: `
    <h1>{{ title }}</h1>
    <p class="muted">This route is ready for its form view.</p>
    <a [routerLink]="backLink">Back to list</a>
  `,
})
export class FormPlaceholderComponent {
  private readonly route = inject(ActivatedRoute);
  readonly title = this.getRouteValue('title');
  readonly backLink = this.getRouteValue('backLink');

  private getRouteValue(key: string): string {
    const value: unknown = this.route.snapshot.data[key];
    return typeof value === 'string' ? value : '';
  }
}
