import { Component, inject, Input } from '@angular/core';
import {
    NbBadgeModule,
    NbButtonModule,
    NbFormFieldModule,
    NbIconModule,
    NbInputModule,
    NbPopoverModule,
} from '@nebular/theme';
import { Calendar } from '../../../../api/objects/calendar';
import { ExpenseFilterService } from '../../../../services/expense-filter.service';
import { MainService } from '../../main.service';
import { HeaderSearchFilterPopoverComponent } from './header-search-filter-popover.component';

@Component({
    selector: 'app-header-search',
    template: `
        <div class="header-search">
            <nb-form-field class="header-search-field">
                <nb-icon nbPrefix icon="search-outline" />
                <input
                    nbInput
                    fullWidth
                    type="text"
                    placeholder="Search expenses"
                    aria-label="Search expenses by name, description or amount"
                    [value]="mainService.searchQuery"
                    (input)="onSearch($event)" />
                @if (mainService.searchQuery) {
                    <button nbSuffix nbButton ghost type="button" aria-label="Clear search" (click)="clearSearch()">
                        <nb-icon icon="close-outline" />
                    </button>
                }
            </nb-form-field>
            <div class="filter-button-shell">
                <button
                    nbButton
                    ghost
                    type="button"
                    class="filter-button"
                    aria-label="Filter expenses"
                    i18n-title
                    title="Filter expenses"
                    [class.filter-active]="filterService.isFiltering"
                    [nbPopover]="filterPopover"
                    nbPopoverPlacement="bottom-end"
                    nbPopoverTrigger="click">
                    <nb-icon icon="funnel-outline" />
                </button>
                @if (filterService.isFiltering) {
                    <nb-badge [dotMode]="true" status="danger" position="top right"></nb-badge>
                }
            </div>
        </div>

        <ng-template #filterPopover>
            <app-header-search-filter-popover [calendar]="calendar" />
        </ng-template>
    `,
    styles: [
        `
            :host {
                min-width: 0;
            }

            .header-search {
                display: flex;
                align-items: stretch;
                gap: 0.5rem;
                width: 100%;
            }

            .header-search-field {
                flex: 1 1 auto;
                min-width: 0;
                width: 100%;
            }

            .header-search-field ::ng-deep input {
                min-width: 0;
            }

            .filter-button-shell {
                position: relative;
                flex: 0 0 auto;
            }

            .filter-button-shell ::ng-deep nb-badge {
                top: -4px;
                right: -4px;
            }

            .filter-button {
                border: 1px solid var(--input-basic-border-color);
                border-radius: var(--input-rectangle-border-radius);
            }

            .filter-active {
                color: var(--color-primary-500);
                border-color: var(--color-primary-500);
            }
        `,
    ],
    imports: [
        NbBadgeModule,
        NbFormFieldModule,
        NbInputModule,
        NbIconModule,
        NbButtonModule,
        NbPopoverModule,
        HeaderSearchFilterPopoverComponent,
    ],
})
export class HeaderSearchComponent {
    @Input() public calendar: Calendar;

    protected readonly mainService = inject(MainService);
    protected readonly filterService = inject(ExpenseFilterService);

    protected onSearch(event: Event): void {
        this.mainService.searchQuery = (event.target as HTMLInputElement).value;
    }

    protected clearSearch(): void {
        this.mainService.searchQuery = '';
    }
}
