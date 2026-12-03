export const en = {
  lang: "en",
  dir: "ltr",
  home: "/",
  meta: {
    title: "MubinFlow: payroll that shows its working",
    description:
      "HR and payroll for small and medium businesses in the UAE. Every " +
      "line on a payslip carries its calculation and the rule it rests " +
      "on. In development.",
  },
  skip: "Skip to content",
  nav: {
    label: "Main",
    payslip: "Payslip",
    file: "Salary file",
    status: "Status",
    cta: "Get in touch",
    other: "العربية",
    otherHref: "/ar/",
    otherLang: "ar",
  },
  hero: {
    title: "Payroll that shows its working",
    lede:
      "MubinFlow is HR and payroll for small and medium businesses in " +
      "the UAE. Every line on a payslip carries its calculation and the " +
      "rule it rests on.",
    cta: "Get in touch",
    link: "See a line worked out",
    status: "In development. No launch date has been set.",
  },
  slip: {
    title: "Payslip, June 2026",
    sample: "Sample data, computed by the MubinFlow engine",
    legend: "Choose a line to see how it was worked out",
    employee: "Employee",
    employeeValue: "Sample employee, full-time",
    period: "Period",
    periodValue: "1 to 30 June 2026",
    days: "Paid days",
    daysValue: "30 of 30",
    earnings: "Earnings",
    totals: "Totals",
    currency: "Amounts in UAE dirhams (AED)",
    lines: {
      "earn.basic": "Basic salary",
      "earn.allowance#housing": "Housing allowance",
      "earn.allowance#transport": "Transport allowance",
      "earn.overtime.normal": "Overtime, 2 hours",
      "earn.overtime.night": "Night overtime, 1 hour",
      "earn.gross": "Gross pay",
      "ded.total": "Deductions",
      "pay.net": "Net pay",
    },
  },
  working: {
    region: "How the chosen line was worked out",
    working: "Working",
    words: {
      proration: "Monthly amount × paid half-days ÷ half-days in the month",
      overtime:
        "Basic salary × overtime minutes × rate ÷ (days × hours × minutes)",
      sum: "The earnings lines, added",
      sumNone: "No deduction was entered for this month",
      difference: "Gross pay less deductions",
    },
    engine: "The engine's own sentence",
    rulesTitle: "Rules it used",
    noRules: "No rule applies. This line is arithmetic on the lines above.",
  },
  statusNames: {
    official: "official",
    secondary: "secondary",
    convention: "convention",
    hypothetical: "hypothetical",
    unsourced: "unsourced",
  },
  rules: {
    prorationBasis: "Part months are paid by calendar days",
    maxNormalHoursPerDay: "Normal working day: 8 hours",
    paidLeaveBase: "Paid leave is paid on the full wage",
    roundingMode: "Rounded once, to the nearest fils",
    overtimeUpliftBps: "Overtime: basic pay plus 25%",
    dailyDivisor: "A day's pay is the monthly figure divided by 30",
    shiftWorkersNightExcluded: "The night rate does not cover shift workers",
    overtimeMaxMinutesPerDay: "Overtime limit: 2 hours a day",
    nightOvertimeUpliftBps: "Night overtime: basic pay plus 50%",
    nightWindow: "Night hours: 22:00 to 04:00",
  },
  sources: {
    "Federal Decree-Law 33 of 2021, Article 19(1)-(5)":
      "Federal Decree-Law 33 of 2021, Article 19(1) to (5)",
    "Federal Decree-Law 33 of 2021, Article 17(1)":
      "Federal Decree-Law 33 of 2021, Article 17(1)",
    "Federal Decree-Law 33 of 2021, Article 1 (definitions)":
      "Federal Decree-Law 33 of 2021, Article 1 (definitions)",
    "engine convention, not law": "Engine convention, not law",
  },
  file: {
    title: "The same payslip, as your bank reads it",
    body1:
      "Salaries paid through the Wages Protection System (WPS) reach the " +
      "bank as a salary information file, or SIF. MubinFlow writes that " +
      "file from the payslips and checks any SIF before it is uploaded.",
    body2:
      "The file layout follows two UAE bank guides. It has not been " +
      "confirmed by MOHRE or by a bank test upload, and the checker says " +
      "so at the end of every report. MubinFlow prepares and checks the " +
      "file. It does not move money.",
    fileLabel: "Salary file",
    sample: "Sample data. The employer, person and account are fictional.",
    legend: "Choose a field of the employee line",
    field: "Field",
    fields: [
      ["Record type", "EDR marks an employee line. One per person paid."],
      ["Person ID", "The employee's ministry ID: 14 digits, padded with zeros."],
      ["Agent routing code", "Nine digits naming the bank that holds the account."],
      ["Account", "The employee's IBAN. The checker tests its check digits."],
      ["Pay start date", "First day of the pay period."],
      ["Pay end date", "Last day of the pay period."],
      ["Days in period", "June has 30."],
      ["Fixed pay", "Basic salary after deductions."],
      [
        "Variable pay",
        "Everything else, itemised on the EVP line: allowances 5,000.00 " +
          "and overtime 166.67.",
      ],
      ["Unpaid leave days", "None this month."],
    ],
    evp: "EVP line: the variable pay, itemised",
    scr: "SCR line: the employer, the month, the head count and the total",
    toggle: "Mistype one digit of the account",
    reportTitle: "What the checker says",
    reportNote: "",
    typoNote:
      "The default layout reports a failed IBAN check as a warning, " +
      "because bank sample files carry dummy accounts. In a file for a " +
      "real payment the same finding is an error.",
  },
  honesty: {
    title: "It says what it has not worked out",
    body:
      "Each statutory value sits in a dated rule pack with its source and " +
      "one of five statuses. A value with no source has no default: the " +
      "engine stops and asks for one.",
    statusesTitle: "The five statuses",
    statuses: {
      official: "Read from the law or an official publication.",
      secondary:
        "Taken from a secondary source, such as a bank's guide, and not " +
        "yet matched against the primary text.",
      convention:
        "Our own choice where the law gives no figure, such as dividing a " +
        "month by 30. Marked as not law.",
      hypothetical:
        "A what-if value, used only to preview a rule change. Always " +
        "labelled.",
      unsourced:
        "No source found. The engine refuses to run until someone " +
        "supplies a value.",
    },
    ncTitle: "Not computed on this payslip",
    ncBody:
      "The engine prints this list on every payslip. The sample above " +
      "carries {n} items. Five of them:",
    ncItems: [] as string[],
    ncAll: "All {n} items, as the engine prints them",
    ncAllNote: "",
  },
  build: {
    title: "Where the build stands",
    body:
      "MubinFlow is in development. No launch date or price has been " +
      "set. The state of each part in December 2026:",
    cols: ["Part", "State", "What it does"],
    rows: [
      [
        "End-of-service settlement",
        "Built and reviewed",
        "Gratuity and unused leave pay, with a line-by-line trace.",
      ],
      [
        "Monthly payslip",
        "Built and reviewed",
        "Part months, sick and maternity pay, overtime, rest-day work, " +
          "deduction limits and loans.",
      ],
      [
        "WPS salary file",
        "Built and reviewed",
        "Writes a SIF from payslips and checks any SIF. Layout from two " +
          "bank guides.",
      ],
      [
        "API and database",
        "Built; review fixes in progress",
        "Row-level security, sealed salary and bank fields, a " +
          "hash-chained audit log.",
      ],
      [
        "English and Arabic",
        "Built; Arabic awaits native review",
        "The engine explains every line in both languages.",
      ],
      [
        "Web app",
        "In development",
        "The screens staff and managers will use.",
      ],
    ],
  },
  contact: {
    title: "Get in touch",
    body:
      "Tell us about your company and what you need from payroll. We " +
      "reply by e-mail.",
    name: "Name",
    email: "E-mail",
    message: "Message",
    send: "Send message",
    privacy:
      "We use what you send only to reply to you. This site sets no " +
      "cookies and runs no trackers.",
    errors: {
      name: "Enter your name",
      email: "Enter your e-mail address",
      emailInvalid: "Enter an e-mail address such as name@company.ae",
      message: "Write a message",
      tooLong: "This is too long",
    },
    sending: "Sending",
    sent: "Message sent. We will reply by e-mail.",
    failed: "The message was not sent. Try again in a few minutes.",
    notConnected: "This form is not connected yet, so the message was not sent.",
  },
  footer: {
    made:
      "MubinFlow is made by QuotesDone Technologies, Dubai, United Arab " +
      "Emirates.",
    licence: "DET Dubai Trader Licence No. 1633275",
    sisters: "Also from QuotesDone Technologies",
    soon: "launching soon",
    company: "Company site",
    copyright: "© 2026 QuotesDone Technologies",
  },
};

export type Dict = typeof en;
