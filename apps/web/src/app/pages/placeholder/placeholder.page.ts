import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core'
import { ActivatedRoute } from '@angular/router'

@Component({
  selector: 'app-placeholder-page',
  standalone: true,
  template: `
    <div class="app-card px-4 py-3">
      <div>
        <div class="text-xs text-slate-500 dark:text-slate-400">Module</div>
        <div class="text-lg font-semibold tracking-tight text-slate-900 dark:text-slate-100">{{ title() }}</div>
      </div>
    </div>

    <div class="mt-4 app-card px-4 py-6">
      <div class="text-sm text-slate-600 dark:text-slate-300">This screen is ready to be implemented next.</div>
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PlaceholderPageComponent {
  private readonly route = inject(ActivatedRoute)
  readonly title = computed(() => String(this.route.snapshot.data['title'] ?? 'Coming soon'))
}
