export type DateOnly = string;

export type DateRange = {
  start: DateOnly;
  end: DateOnly;
};

export type MonthGridCell = {
  date: DateOnly;
  isCurrentMonth: boolean;
};
