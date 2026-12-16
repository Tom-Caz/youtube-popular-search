/// <reference lib="es2021.intl" />

export interface DateRange {
  start: string;
  end: string;
}

function localDay(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function dateRangeLabel(range: DateRange): string {
  const formatter = new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
  return formatter.formatRange(new Date(range.start + "T00:00"), new Date(range.end + "T00:00"));
}

export function buildDatePicker(
  initial: DateRange | undefined,
  apply: (range: DateRange) => void,
  cancel: () => void
): HTMLFormElement {
  const now = new Date();
  const today = localDay(now);
  const year = now.getFullYear() - 1;
  const lastYear = { start: `${year}-01-01`, end: `${year}-12-31` };
  function pastYears(count: number): DateRange {
    const start = new Date(now);
    start.setFullYear(now.getFullYear() - count);
    // Feb 29 rolls forward to March 1 in a non-leap year.
    if (start.getMonth() !== now.getMonth()) start.setDate(0);
    return { start: localDay(start), end: today };
  }

  const form = document.createElement("form");
  form.className = "ytps-dates";
  const title = document.createElement("h3");
  title.textContent = "Custom date range";
  form.appendChild(title);

  function button(label: string, action: () => void) {
    const el = document.createElement("button");
    el.type = "button";
    el.textContent = label;
    el.addEventListener("click", action);
    return el;
  }

  const shortcuts = document.createElement("div");
  form.appendChild(shortcuts);
  const fields = document.createElement("div");
  form.appendChild(fields);
  function field(name: string) {
    const label = document.createElement("label");
    label.textContent = name;
    const input = document.createElement("input");
    input.type = "date";
    input.name = name.toLowerCase();
    input.required = true;
    input.max = today;
    label.appendChild(input);
    fields.appendChild(label);
    return input;
  }
  const start = field("From");
  const end = field("Through");
  const choices = [
    { label: "Last year", range: lastYear },
    { label: "Last 2 years", range: pastYears(2) },
    { label: "Last 3 years", range: pastYears(3) },
  ];
  const error = document.createElement("p");
  error.setAttribute("role", "alert");
  form.appendChild(error);
  const actions = document.createElement("div");
  const submit = document.createElement("button");
  submit.type = "submit";
  submit.textContent = "Apply";
  actions.append(button("Cancel", cancel), submit);
  form.appendChild(actions);

  function update() {
    choices.forEach(({ range }, i) => {
      const active = range.start === start.value && range.end === end.value;
      shortcuts.children[i].setAttribute("aria-pressed", String(active));
    });
    const reversed = start.value && end.value && start.value > end.value;
    const future = start.value > today || end.value > today;
    error.textContent = future
      ? "Choose dates no later than today."
      : reversed
      ? "The end date must be on or after the start date."
      : "";
    submit.disabled = !!error.textContent || !start.validity.valid || !end.validity.valid;
  }
  function fill(range: DateRange) {
    start.value = range.start;
    end.value = range.end;
    update();
  }
  choices.forEach(({ label, range }) => shortcuts.appendChild(button(label, () => fill(range))));
  fill(initial ?? lastYear);
  form.addEventListener("input", update);
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    update();
    if (!submit.disabled) apply({ start: start.value, end: end.value });
  });
  return form;
}
