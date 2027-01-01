import { Component, inject, Input } from '@angular/core';
import { NbButtonModule, NbCardModule, NbCheckboxModule, NbRadioModule } from '@nebular/theme';
import { injectQuery } from '@tanstack/angular-query-experimental';
import { Calendar } from '../../../../api/objects/calendar';
import { Category } from '../../../../api/objects/category';
import { CategoryQueries } from '../../../../queries/category.queries';
import { ExpenseFilterService, ExpenseUserFilter } from '../../../../services/expense-filter.service';

@Component({
    selector: 'app-header-search-filter-popover',
    template: `
        <nb-card class="filter-popover-card mb-0 border-0">
            <nb-card-header class="border-bottom">
                <strong i18n>Filter</strong>
                @if (calendar?.shared) {
                    <nb-radio-group
                        name="header-user-filter"
                        class="d-flex ms-3"
                        [value]="filterService.userFilter"
                        (valueChange)="onUserFilterChange($event)">
                        <nb-radio value="all" i18n>All</nb-radio>
                        <nb-radio value="mine" i18n>Mine</nb-radio>
                        <nb-radio value="theirs" i18n>Theirs</nb-radio>
                    </nb-radio-group>
                }
            </nb-card-header>
            <nb-card-body class="filter-body">
                @for (category of visibleCategories; track category.id) {
                    <div class="filter-item">
                        <nb-checkbox
                            [checked]="!filterService.isCategoryHidden(category.id)"
                            (checkedChange)="filterService.toggleCategory(category.id)">
                            <span
                                class="d-inline-block rounded-circle me-1"
                                [style.backgroundColor]="category.color"
                                style="width: 12px; height: 12px"></span>
                            {{ category.name }}
                        </nb-checkbox>
                    </div>
                } @empty {
                    @if (!calendar?.shared) {
                        <div class="filter-item text-hint" i18n>No categories to filter</div>
                    }
                }
            </nb-card-body>
            <nb-card-footer class="border-top d-flex justify-content-end">
                <button nbButton ghost size="small" status="primary" type="button" (click)="deselectAll()" i18n>
                    Deselect all
                </button>
                <button nbButton ghost size="small" status="primary" type="button" (click)="filterService.clear()" i18n>
                    Select all
                </button>
            </nb-card-footer>
        </nb-card>
    `,
    styles: [
        `
            :host > .filter-popover-card {
                min-width: 12rem;
                max-height: 20rem;
                width: 16rem;
            }

            .filter-body {
                overflow-y: auto;
            }

            .filter-item {
                padding: 0.25rem 0;
            }
        `,
    ],
    imports: [NbButtonModule, NbCardModule, NbCheckboxModule, NbRadioModule],
})
export class HeaderSearchFilterPopoverComponent {
    @Input() public calendar: Calendar;

    protected readonly filterService = inject(ExpenseFilterService);
    private readonly categoryQueries = inject(CategoryQueries);
    private readonly categoryListQuery = injectQuery(() => this.categoryQueries.list());

    protected get visibleCategories(): Category[] {
        const categories = this.categoryListQuery.data() ?? [];

        return categories.filter((category: Category) => category.definedByUser);
    }

    protected deselectAll(): void {
        this.filterService.hideAllCategories(this.visibleCategories.map((category: Category) => category.id));
    }

    protected onUserFilterChange(filter: ExpenseUserFilter): void {
        this.filterService.setUserFilter(filter);
    }
}
