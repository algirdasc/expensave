import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Component, DestroyRef, inject, NgZone, OnInit, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import {
    NbDateService,
    NbLayoutModule,
    NbMediaBreakpointsService,
    NbSidebarModule,
    NbSidebarService,
    NbSpinnerModule,
} from '@nebular/theme';
import { AngularResizeEventModule, ResizedEvent } from 'angular-resize-event';
import { Calendar } from '../../api/objects/calendar';
import { Expense } from '../../api/objects/expense';
import { ExpenseBalance } from '../../api/objects/expense-balance';
import { User } from '../../api/objects/user';
import { APP_CONFIG } from '../../app.initializer';
import { SwipeEvent } from '../../interfaces/swipe.interface';
import { DateUtil } from '../../util/date.util';
import { MainService, SIDEBAR_TAG } from './main.service';
import { StatementImportService } from './services/statement-import.service';
import { HeaderComponent } from './header/header.component';
import { SwipeDirective } from '../../directives/swipe.directive';
import { CalendarComponent } from './calendar/calendar.component';
import { OutsideClickDirective } from '../../directives/outside-click.directive';
import { ProfileComponent } from './components/sidebar/profile/profile.component';
import { CalendarSidebarListComponent } from './components/sidebar/calendar-list/calendar-list.component';
import { ActionsComponent } from './components/sidebar/actions/actions.component';
import { take } from 'rxjs';
import { injectQuery } from '@tanstack/angular-query-experimental';
import { CalendarQueries } from '../../queries/calendar.queries';
import { UserQueries } from '../../queries/user.queries';
import { ExpenseFilterService } from '../../services/expense-filter.service';

type MainRouteData = {
    calendars: Calendar[];
};

@Component({
    templateUrl: 'main.component.html',
    styleUrl: 'main.component.scss',
    imports: [
        NbLayoutModule,
        NbSpinnerModule,
        HeaderComponent,
        SwipeDirective,
        AngularResizeEventModule,
        CalendarComponent,
        NbSidebarModule,
        OutsideClickDirective,
        ProfileComponent,
        CalendarSidebarListComponent,
        ActionsComponent,
    ],
})
export class MainComponent implements OnInit {
    public readonly mainService = inject(MainService);

    protected readonly SIDEBAR_TAG = SIDEBAR_TAG;
    protected readonly APP_CONFIG = APP_CONFIG;
    protected isApplicationBusy = false;
    protected isMobile = false;

    private readonly selectedCalendarId = signal<number>(null);
    private readonly calendarDateRange = signal<{ dateFrom: Date; dateTo: Date }>(null);
    private readonly destroyRef = inject(DestroyRef);
    private readonly router = inject(Router);
    private readonly activatedRoute = inject(ActivatedRoute);
    private readonly calendarQueries = inject(CalendarQueries);
    private readonly userQueries = inject(UserQueries);
    private readonly breakpointService = inject(NbMediaBreakpointsService);
    private readonly dateService = inject<NbDateService<Date>>(NbDateService);
    private readonly zone = inject(NgZone);
    private readonly sidebarService = inject(NbSidebarService);
    private readonly statementImportService = inject(StatementImportService);
    private readonly expenseFilterService = inject(ExpenseFilterService);
    private readonly userProfileQuery = injectQuery(() => this.userQueries.profile());
    private readonly calendarListQuery = injectQuery(() => this.calendarQueries.list());
    private readonly calendarExpensesQuery = injectQuery(() => {
        const calendarId = this.selectedCalendarId();
        const dateRange = this.calendarDateRange();
        const dateFrom = dateRange?.dateFrom ?? new Date(0);
        const dateTo = dateRange?.dateTo ?? new Date(0);

        return {
            ...this.calendarQueries.expenseList(calendarId ?? 0, dateFrom, dateTo),
            enabled: !!calendarId && !!dateRange,
        };
    });

    protected get calendarBusy(): boolean {
        return this.calendarExpensesQuery.isFetching();
    }

    protected get calendars(): Calendar[] {
        return this.calendarListQuery.data() ?? [];
    }

    protected get user(): User | undefined {
        return this.userProfileQuery.data();
    }

    protected get selectedCalendar(): Calendar {
        const selectedCalendarId = this.selectedCalendarId();
        const responseCalendar = this.calendarExpensesQuery.data()?.calendar;
        if (responseCalendar?.id === selectedCalendarId) {
            return responseCalendar;
        }

        return this.calendars.find((calendar: Calendar) => calendar.id === selectedCalendarId);
    }

    protected get expenses(): Expense[] {
        return this.filterExpenses(this.calendarExpensesQuery.data()?.expenses ?? []);
    }

    protected get expenseBalances(): ExpenseBalance[] {
        return this.calendarExpensesQuery.data()?.expenseBalances ?? [];
    }

    protected get visibleDateBalance(): number {
        return this.expenseBalances
            .filter((balance: ExpenseBalance) => {
                return (
                    this.dateService.isSameYearSafe(this.mainService.visibleDate, balance.balanceAt) &&
                    this.dateService.isSameMonthSafe(this.mainService.visibleDate, balance.balanceAt)
                );
            })
            .reduce((sum: number, balance: ExpenseBalance) => sum + balance.change, 0);
    }

    public ngOnInit(): void {
        this.bindBusyStates();
        this.bindResolvedRouteData();
        this.bindVisibleDateQueryParam();

        if (this.statementImportService.draft().length) {
            this.statementImportService.processImport();
        }
    }

    public onResized(event: ResizedEvent): void {
        this.isMobile = this.breakpointService.getByName('md').width > event.newRect.width;
    }

    public onSwipeEnd(event: SwipeEvent): void {
        if (event.direction === 'x') {
            this.zone.run(() => {
                const newVisibleDate = this.dateService.addMonth(
                    this.mainService.visibleDate,
                    event.distance < 0 ? 1 : -1
                );
                this.router.navigate(['.'], {
                    relativeTo: this.activatedRoute,
                    queryParams: { date: this.dateService.format(newVisibleDate, DateUtil.MONTH_DAY_FORMAT) },
                    queryParamsHandling: 'merge',
                    replaceUrl: true,
                });
            });
        }
    }

    public onRangeChange({ dateFrom, dateTo }: { dateFrom: Date; dateTo: Date }): void {
        this.calendarDateRange.set({ dateFrom, dateTo });
    }

    public onCalendarChange(calendar: Calendar): void {
        this.selectedCalendarId.set(calendar.id);
        this.mainService.calendar = calendar;
    }

    public onSidebarOutsideClick(event: MouseEvent): void {
        const sidebarToggler = document.getElementById('sidebar-toggler');
        if (sidebarToggler?.contains(event.target as HTMLElement)) {
            return;
        }

        this.sidebarService
            .getSidebarState(SIDEBAR_TAG)
            .pipe(take(1))
            .subscribe(state => {
                if (state !== 'collapsed') {
                    this.sidebarService.collapse(SIDEBAR_TAG);
                }
            });
    }

    private filterExpenses(expenses: Expense[]): Expense[] {
        const hiddenCategoryIds = this.expenseFilterService.hiddenCategoryIds;
        const userFilter = this.expenseFilterService.userFilter;

        return expenses.filter((expense: Expense) => {
            if (expense.category && hiddenCategoryIds.has(expense.category.id)) {
                return false;
            }

            if (userFilter === 'mine' && expense.user?.id !== this.user?.id) {
                return false;
            }

            if (userFilter === 'theirs' && expense.user?.id === this.user?.id) {
                return false;
            }

            return true;
        });
    }

    private bindBusyStates(): void {
        this.mainService.isApplicationBusy
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe((isBusy: boolean) => (this.isApplicationBusy = isBusy));
    }

    private bindResolvedRouteData(): void {
        this.activatedRoute.data
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe((data: MainRouteData) => this.applyRouteData(data));
    }

    private bindVisibleDateQueryParam(): void {
        this.activatedRoute.queryParamMap
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe(params => this.updateVisibleDateFromQueryParam(params.get('date')));
    }

    private applyRouteData({ calendars }: MainRouteData): void {
        const user = this.user;
        const defaultCalendar = this.getDefaultCalendar(user, calendars);

        this.selectedCalendarId.set(defaultCalendar?.id ?? null);
        this.mainService.calendar = defaultCalendar;
    }

    private getDefaultCalendar(user: User | undefined, calendars: Calendar[]): Calendar {
        return calendars.find((calendar: Calendar) => calendar.id === user?.defaultCalendarId) ?? calendars[0];
    }

    private updateVisibleDateFromQueryParam(date: string | null): void {
        if (!date) {
            return;
        }

        const parsedDate = new Date(`${date}-01 00:00:00`);
        if (!DateUtil.valid(parsedDate)) {
            return;
        }

        parsedDate.setDate(this.mainService.visibleDate.getDate());
        this.mainService.visibleDate = parsedDate;
    }
}
