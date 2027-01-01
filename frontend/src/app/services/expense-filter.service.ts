import { Injectable, signal, WritableSignal } from '@angular/core';

export type ExpenseUserFilter = 'all' | 'mine' | 'theirs';

export const EXPENSE_FILTER_STORAGE_KEY = 'expensave.calendarViewFilter';

interface StoredExpenseFilter {
    hiddenCategoryIds: number[];
    userFilter: ExpenseUserFilter;
}

const DEFAULT_FILTER: StoredExpenseFilter = {
    hiddenCategoryIds: [],
    userFilter: 'all',
};

function getStorage(): Storage | null {
    if (typeof window === 'undefined') {
        return null;
    }

    try {
        return window.localStorage;
    } catch {
        return null;
    }
}

function loadStoredFilter(): StoredExpenseFilter {
    try {
        const raw = getStorage()?.getItem(EXPENSE_FILTER_STORAGE_KEY);
        if (!raw) {
            return { ...DEFAULT_FILTER };
        }

        const parsed = JSON.parse(raw) as Partial<StoredExpenseFilter>;

        return {
            hiddenCategoryIds: Array.isArray(parsed.hiddenCategoryIds)
                ? parsed.hiddenCategoryIds.filter((id: unknown) => typeof id === 'number')
                : [],
            userFilter: isExpenseUserFilter(parsed.userFilter) ? parsed.userFilter : 'all',
        };
    } catch {
        return { ...DEFAULT_FILTER };
    }
}

function isExpenseUserFilter(value: unknown): value is ExpenseUserFilter {
    return value === 'all' || value === 'mine' || value === 'theirs';
}

@Injectable({
    providedIn: 'root',
})
export class ExpenseFilterService {
    private readonly hiddenCategoryIdsSignal: WritableSignal<Set<number>>;
    private readonly userFilterSignal: WritableSignal<ExpenseUserFilter>;

    public constructor() {
        // Load persisted state in the constructor so signals are initialized
        // before any template renders (writing signals during change detection is forbidden).
        const stored = loadStoredFilter();
        this.hiddenCategoryIdsSignal = signal(new Set(stored.hiddenCategoryIds));
        this.userFilterSignal = signal(stored.userFilter);
    }

    public get hiddenCategoryIds(): Set<number> {
        return this.hiddenCategoryIdsSignal();
    }

    public get userFilter(): ExpenseUserFilter {
        return this.userFilterSignal();
    }

    public get isFiltering(): boolean {
        return this.hiddenCategoryIdsSignal().size > 0 || this.userFilterSignal() !== 'all';
    }

    public isCategoryHidden(categoryId: number): boolean {
        return this.hiddenCategoryIds.has(categoryId);
    }

    public toggleCategory(categoryId: number): void {
        const hidden = new Set(this.hiddenCategoryIds);
        if (hidden.has(categoryId)) {
            hidden.delete(categoryId);
        } else {
            hidden.add(categoryId);
        }

        this.hiddenCategoryIdsSignal.set(hidden);
        this.store();
    }

    public setUserFilter(filter: ExpenseUserFilter): void {
        this.userFilterSignal.set(filter);
        this.store();
    }

    public hideAllCategories(categoryIds: number[]): void {
        this.hiddenCategoryIdsSignal.set(new Set(categoryIds));
        this.store();
    }

    public clear(): void {
        this.hiddenCategoryIdsSignal.set(new Set());
        this.userFilterSignal.set('all');
        this.store();
    }

    private store(): void {
        try {
            const state: StoredExpenseFilter = {
                hiddenCategoryIds: [...this.hiddenCategoryIdsSignal()],
                userFilter: this.userFilterSignal(),
            };

            getStorage()?.setItem(EXPENSE_FILTER_STORAGE_KEY, JSON.stringify(state));
        } catch {
            // Ignore blocked storage and keep the in-memory filter for this session.
        }
    }
}
