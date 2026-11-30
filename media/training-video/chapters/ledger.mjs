// Chapter: Ledger and bookkeeping (Finance officer seat).
export default {
  id: "ledger", title: "Ledger and bookkeeping", role: "emp-026", start: "/#/ledger/journals", target: 40,
  doc: {
    goal: "Read the journals, the trial balance and the periods.",
    who: "Finance officer and accountant seats; HR and the General manager.",
    expect: ["Journals shows entries and what posts next.", "The trial balance and chart of accounts download as PDF or a spreadsheet.", "Periods and close shows month locks and what was decided."],
    avoid: ["Nothing is connected to an outside accounting package in the demo: the settings show what would be sent."],
  },
  steps: [
    { id: "intro", say: "Signed in as the Finance officer, open Journals. It shows the entries, and what posts next.", callout: "Journals",
      zoom: "heading:What posts next", acts: [["target", "heading:What posts next"]] },
    { id: "accounts", say: "The chart of accounts lists every account a journal can use.", callout: "Chart of accounts",
      acts: [["go", "#/ledger/accounts"]] },
    { id: "matrix", say: "The posting matrix says which accounts each kind of event posts to, so you can see why an entry looks as it does.",
      callout: "Posting matrix", acts: [["go", "#/ledger/matrix"]] },
    { id: "trial", say: "The trial balance sums every account. Download it as a PDF or a spreadsheet.", callout: "Trial balance",
      zoom: "button:Download PDF", acts: [["go", "#/ledger/trial"], ["hover", "button:Download PDF"]] },
    { id: "periods", say: "Periods and close shows the month locks, and what was decided about each close.", callout: "Periods and close",
      zoom: "heading:Month locks", acts: [["go", "#/ledger/periods"], ["target", "heading:Month locks"]] },
    { id: "outro", say: "Next: Reports, and Why this number.", callout: "Next: Reports", acts: [] },
  ],
};
