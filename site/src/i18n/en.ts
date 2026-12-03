export const en = {
  lang: "en",
  dir: "ltr",
  home: "/",
  meta: {
    title: "MubinFlow: HR, payroll and finance for UAE businesses",
    description:
      "HR, payroll, finance and operations software for small and medium " +
      "businesses in the UAE. Every figure it computes shows its " +
      "working. In development.",
  },
  skip: "Skip to content",
  nav: {
    label: "Main",
    modules: "Modules",
    payslip: "Worked example",
    status: "Status",
    cta: "Get in touch",
    other: "العربية",
    otherHref: "/ar/",
    otherLang: "ar",
  },
  hero: {
    title: "People, pay and the books in one system",
    lede:
      "MubinFlow is HR, payroll, finance and operations software for " +
      "small and medium businesses in the UAE. Its {n} modules share one " +
      "set of records, and every figure it computes shows its working.",
    cta: "Get in touch",
    link: "See a payslip worked out",
    status: "In development. No launch date has been set.",
  },
  modules: {
    title: "What MubinFlow does",
    body:
      "{n} modules in five groups. They share one set of records, so a " +
      "leave day reaches the payslip and a payslip reaches the ledger " +
      "without being typed twice. Each state below is the state of the " +
      "build today.",
    indexLabel: "Modules",
    groups: {
      people: "People",
      pay: "Pay",
      finance: "Finance",
      commercial: "Sales and supply",
      platform: "Platform",
    },
    groupNotes: {
      people: "From the first interview to the last working day.",
      pay: "What people are paid, and how it reaches the bank.",
      finance: "The company's books, bills and tax worksheets.",
      commercial: "Customers, stock, suppliers and billable work.",
      platform: "What every module leans on.",
    },
    items: {
      people: {
        name: "People and records",
        state: "Built",
        text:
          "One record per employee: profile, employment and pay terms, " +
          "history, and the company they belonged to on any date. Emirati " +
          "records and Emiratisation headcount sit beside it.",
        detail:
          "Emirates ID numbers are masked on screen, and a red flag marks " +
          "anyone with no payment account.",
      },
      documents: {
        name: "Documents and letters",
        state: "Built",
        text:
          "Employee documents with expiry dates, a company library, and " +
          "letters from templates with mail merge and signing.",
        detail: "A list per employee shows which required documents are missing.",
      },
      leave: {
        name: "Leave and attendance",
        state: "Built; live device readers not yet connected",
        text:
          "Leave balances, requests and decisions. Clock-in from web, phone " +
          "or kiosk. Shifts, rotations, part-day leave and time off earned " +
          "from extra days worked.",
        detail:
          "Work-from-home tracking takes no screenshots and logs no " +
          "keystrokes. The employee sees their own data and can pause it.",
      },
      hiring: {
        name: "Hiring",
        state: "Built",
        text:
          "Requisitions, a pipeline board, interviews with scorecards, " +
          "offers, job postings and a public careers page.",
        detail:
          "An accepted offer becomes an employee record with onboarding " +
          "tasks and probation dates already worked out.",
      },
      exits: {
        name: "Leaving and end of service",
        state: "Built",
        text:
          "Resignation requests with a decision chain, clearance tasks, " +
          "exit letters and the final settlement.",
        detail:
          "Gratuity and unused leave pay come with a line-by-line trace, " +
          "and anything not computed is listed on the settlement.",
      },
      performance: {
        name: "Performance and learning",
        state: "Objectives built; the rest runs in the demo only",
        text:
          "Objectives and key results with check-ins, 360 feedback, " +
          "anonymous engagement surveys, and a course catalogue with " +
          "certificates.",
        detail: "Objectives link into one alignment tree.",
      },
      payroll: {
        name: "Payroll",
        state: "Built",
        text:
          "A pay run in four steps with a sign-off chain. Part months, " +
          "overtime, loans, bonuses, one-off payments, corrections and " +
          "extra runs.",
        detail:
          "Every payslip line carries its calculation and the rule behind " +
          "it. There is a worked example further down this page.",
      },
      salaryfile: {
        name: "Salary file and payment",
        state: "Salary file built; direct bank payment planned",
        text:
          "Writes the WPS salary information file (SIF) from the pay run " +
          "and checks any SIF before it is uploaded to the bank.",
        detail:
          "The checker tests every IBAN's check digits and names the " +
          "layout it followed.",
      },
      expenses: {
        name: "Expenses and benefits",
        state: "Expenses built; air tickets run in the demo only",
        text:
          "Expense claims with receipts, limits per role, and approval " +
          "chains by amount. Air ticket entitlements and claims.",
        detail:
          "An approved claim is repaid with the next pay run, outside " +
          "gross pay and outside the salary file.",
      },
      books: {
        name: "Books and ledger",
        state: "Ledger built; the rest runs in the demo only",
        text:
          "Chart of accounts, journals, financial statements and month-end " +
          "for a small company, across more than one legal entity.",
        detail:
          "Budgets with over-budget alerts, fixed assets with depreciation, " +
          "and a time-limited seat for an outside accountant.",
      },
      payables: {
        name: "Payables and banking",
        state: "Payables built; reconciliation in the demo; bank feeds partly",
        text:
          "Supplier bills, credit notes and a payment file. Bank " +
          "reconciliation against statement lines.",
        detail: "A pay run posts its own journal to the ledger.",
      },
      tax: {
        name: "Tax",
        state: "Runs in the demo only; e-invoicing partly built",
        text:
          "Prepares the VAT 201 figures and a corporate tax worksheet from " +
          "the books, and checks invoices for e-invoicing readiness.",
        detail: "It prepares worksheets. Filing stays with you or your accountant.",
      },
      sales: {
        name: "Sales and CRM",
        state: "CRM built; invoicing runs in the demo only",
        text:
          "Leads, companies, contacts, opportunities and a pipeline. " +
          "Quotations, sales invoices and receivables.",
        detail:
          "A credit note waits for a second person, and a receipt is " +
          "reversed, never deleted.",
      },
      inventory: {
        name: "Inventory",
        state: "Runs in the demo only",
        text: "Items, stock levels, valuation and every movement in or out.",
        detail:
          "Stock by location, transfers between places, counts with " +
          "variances, and a low-stock list.",
      },
      procurement: {
        name: "Procurement",
        state: "Runs in the demo only",
        text:
          "Purchase requisitions, supplier quotes, purchase orders and " +
          "goods receipts.",
        detail:
          "Order, receipt and bill are matched three ways before the bill " +
          "passes to payables.",
      },
      projects: {
        name: "Projects and services",
        state: "Runs in the demo only",
        text:
          "Project and timesheet billing at client rates. Site crews with " +
          "their papers. Temp-worker schedules, timesheets and invoices.",
        detail: "Logged hours become draft invoices at each client's rate.",
      },
      requests: {
        name: "Requests, tasks and messages",
        state: "Built; intranet runs in the demo only",
        text:
          "Request templates that say who signs what, tasks and notes, " +
          "direct messages, company news and an intranet.",
        detail: "A decision is recorded as sign off, book or decline.",
      },
      reports: {
        name: "Reports",
        state: "Runs in the demo only",
        text:
          "A report library and a report builder, reports sent to named " +
          "people on a schedule, and what-if views of pay and workforce cost.",
        detail: "Pay amounts can be hidden everywhere with one switch.",
      },
      access: {
        name: "Access, audit and privacy",
        state: "Built",
        text:
          "Roles per seat, a second-step code before sensitive actions, " +
          "and an audit trail of who did what.",
        detail:
          "Salary and bank fields are sealed in the database, and the " +
          "audit log is hash-chained so a later edit shows.",
      },
      integrations: {
        name: "Integrations and import",
        state: "Built; outside providers not yet connected",
        text:
          "Two-way Google and Outlook calendar sync, single sign-on, " +
          "webhooks, API keys and an open API.",
        detail:
          "People and opening balances come in from a file, and an import " +
          "can be rolled back.",
      },
      operations: {
        name: "Assets, fleet and PRO",
        state: "Runs in the demo only",
        text:
          "Company cars with traffic fines and reminders, IT requests and " +
          "equipment, and PRO cases with government letters.",
        detail:
          "A PRO case is followed step by step, with its government " +
          "letters attached.",
      },
      mobile: {
        name: "Phone app",
        state: "Partly built; store release later",
        text:
          "Today, leave, payslips, papers and expiries, approvals, tasks " +
          "and messages on the phone.",
        detail: "Anything the app cannot do yet opens on the web.",
      },
      assistant: {
        name: "Assistant",
        state: "Partly built; runs on a demo model",
        text:
          "Answers questions from the company's own records and rules, " +
          "and reads receipts.",
        detail: "Personal data is masked before a question leaves, and each use is audited.",
      },
    },
    plannedTitle: "Planned, not built: ",
    planned:
      "shipping, logistics, manufacturing and service modules; direct " +
      "bank payment; live attendance readers; iOS and Android store apps.",
  },
  proof: {
    title: "It shows its working",
    body:
      "Take one payslip. Every line carries its calculation and the rule " +
      "it rests on, and the same engine works out gratuity, leave and " +
      "the salary file. Choose a line.",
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
        "Built as a demo on sample data",
        "The screens for every module above. Not yet running for a " +
          "customer.",
      ],
      [
        "Phone app",
        "Partly built",
        "Leave, payslips, approvals and tasks. Store release comes later.",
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
