import { Component, inject, Input } from '@angular/core';
import { NbCheckboxModule, NbRadioModule } from '@nebular/theme';
import { injectQuery } from '@tanstack/angular-query-experimental';
import { Calendar } from '../../../../api/objects/calendar';
import { Category } from '../../../../api/objects/category';
import { CategoryQueries } from '../../../../queries/category.queries';
import { ExpenseFilterService, ExpenseUserFilter } from '../../../../services/expense-filter.service';

@Component({
    selector: 'app-header-search-filter-popover',
    template: `
        <div class="filter-popover">
            @if (calendar?.shared) {
                <div class="filter-item">
                    <nb-radio-group
                        name="header-user-filter"
                        class="d-flex"
                        [value]="filterService.userFilter"
                        (valueChange)="onUserFilterChange($event)">
                        <nb-radio value="all" i18n>All</nb-radio>
                        <nb-radio value="mine" i18n>Mine</nb-radio>
                        <nb-radio value="theirs" i18n>Theirs</nb-radio>
                    </nb-radio-group>
                </div>
            }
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
        </div>
    `,
    styles: [
        `
            .filter-popover {
                min-width: 12rem;
                max-height: 20rem;
                overflow-y: auto;
                padding: 0.75rem 1rem;
            }

            .filter-item {
                padding: 0.25rem 0;
            }

            .filter-item:first-child {
                padding-top: 0;
            }

            .filter-item:last-child {
                padding-bottom: 0;
            }
        `,
    ],
    imports: [NbCheckboxModule, NbRadioModule],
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

    protected onUserFilterChange(filter: ExpenseUserFilter): void {
        this.filterService.setUserFilter(filter);
    }
}
