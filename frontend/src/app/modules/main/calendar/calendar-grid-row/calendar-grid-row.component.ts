import { Component, ComponentRef, inject, Input, OnChanges, Type } from '@angular/core';
import { NbCalendarPickerRowComponent, NbDateService } from '@nebular/theme';
import { ResizedEvent } from 'angular-resize-event';
import { Calendar } from '../../../../api/objects/calendar';
import { Expense } from '../../../../api/objects/expense';
import { ExpenseBalance } from '../../../../api/objects/expense-balance';
import { CalendarCellInterface } from '../interfaces/calendar-cell.interface';

@Component({
    selector: 'app-calendar-grid-row',
    styleUrls: ['calendar-grid-row.component.scss'],
    template: '<ng-template></ng-template>',
})
export class CalendarGridRowComponent extends NbCalendarPickerRowComponent<Date, Date> implements OnChanges {
    @Input({ required: true }) public calendar: Calendar;
    @Input({ required: true }) public expenseBalances: ExpenseBalance[];
    @Input({ required: true }) public expenses: Expense[];
    @Input() public component: Type<CalendarCellInterface>;
    @Input() public rowResizedEvent: ResizedEvent;

    private dateService = inject<NbDateService<Date>>(NbDateService);

    private lastRow: Date[];
    private lastComponent: Type<CalendarCellInterface>;
    private lastVisibleDate: Date;
    private lastCalendar: Calendar;
    private cells: ComponentRef<CalendarCellInterface>[] = [];

    public ngOnChanges(): void {
        // Recreating cells on every change-detection cycle kills hover/click state
        // (a new ``expenses`` array identity is produced by MainComponent each CD cycle).
        // Only recreate cells when the row layout (dates/calendar/cell type) actually changes;
        // expense data updates are patched into the existing cells instead.
        const needsRecreate =
            this.row !== this.lastRow ||
            this.component !== this.lastComponent ||
            this.visibleDate !== this.lastVisibleDate ||
            this.calendar !== this.lastCalendar;

        if (needsRecreate) {
            this.containerRef.clear();
            this.cells = [];

            this.row.forEach((date: Date) => {
                const component: ComponentRef<CalendarCellInterface> = this.containerRef.createComponent(
                    this.component
                );
                this.patchContext(component.instance, date);
                component.changeDetectorRef.detectChanges();
                this.cells.push(component);
            });

            this.lastRow = this.row;
            this.lastComponent = this.component;
            this.lastVisibleDate = this.visibleDate;
            this.lastCalendar = this.calendar;

            return;
        }

        this.cells.forEach((cell: ComponentRef<CalendarCellInterface>) => {
            this.patchExpenses(cell.instance);
        });
    }

    private patchContext(gridRowCell: CalendarCellInterface, date: Date): void {
        // Nebular fields
        gridRowCell.visibleDate = this.visibleDate;
        gridRowCell.selectedValue = this.selectedValue;
        gridRowCell.date = date;
        // gridRowCell.min = this.min;
        // gridRowCell.max = this.max;
        // gridRowCell.filter = this.filter;
        // gridRowCell.size = this.size;

        // Expensave fields
        gridRowCell.calendar = this.calendar;
        gridRowCell.expenseBalance = this.expenseBalances.filter((balance: ExpenseBalance) =>
            this.dateService.isSameDaySafe(date, balance.balanceAt)
        )[0];
        gridRowCell.expenses = this.expenses.filter((expense: Expense) => {
            const isSameDay = this.dateService.isSameDaySafe(date, expense.createdAt);
            if (isSameDay && !expense.confirmed) {
                gridRowCell.hasUnconfirmedExpenses = true;
            }

            return isSameDay;
        });

        // Events
        gridRowCell.select.subscribe((date: Date) => this.select.emit(date));
    }

    private patchExpenses(gridRowCell: CalendarCellInterface): void {
        gridRowCell.expenseBalance = this.expenseBalances.filter((balance: ExpenseBalance) =>
            this.dateService.isSameDaySafe(gridRowCell.date, balance.balanceAt)
        )[0];
        gridRowCell.expenses = this.expenses.filter((expense: Expense) =>
            this.dateService.isSameDaySafe(gridRowCell.date, expense.createdAt)
        );
        gridRowCell.hasUnconfirmedExpenses = gridRowCell.expenses.some((expense: Expense) => !expense.confirmed);
    }
}
