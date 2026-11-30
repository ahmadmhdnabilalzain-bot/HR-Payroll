// Chapter: Expenses and payables (employee claims, Finance officer seat, supplier bills).
export default {
  id: "expenses", title: "Expenses and payables", role: "employee", start: "/#/me/expenses", target: 46,
  doc: {
    goal: "Submit a claim, see who signs it, and follow supplier bills to payment.",
    who: "Employee claims; line manager and Finance sign; the Finance officer seat sees Expense claims and Supplier bills.",
    expect: ["My expenses offers New claim, Choose a file or Take a photo.", "Who signs what shows the expense chain and its limit.",
      "Supplier bills move through Draft, Waiting, Booked and Paid."],
    avoid: ["Document reading only reads text already in a PDF. Check every amount before you book a bill."],
  },
  steps: [
    { id: "intro", say: "An employee claims an expense from My expenses. Click New claim, or drop in a receipt with Choose a file or Take a photo.",
      callout: "My expenses: New claim", zoom: "button:New claim", acts: [["hover", "button:New claim"]] },
    { id: "chain", say: "Who signs a claim, and the amount above which another approver is needed, is set under Who signs what.",
      callout: "Who signs what", zoom: "heading:Who signs what",
      acts: [["role", "HR manager"], ["go", "#/setup/who-signs"], ["target", "heading:Who signs what"]] },
    { id: "finance", say: "The Finance officer sees all Expense claims.",
      callout: "Finance: Expense claims", zoom: "heading:Expense claims",
      acts: [["signin", "emp-026"], ["go", "#/pay-run/expenses"], ["target", "heading:Expense claims"]] },
    { id: "bills", say: "Supplier bills move from Draft to Waiting, Booked and Paid. Filter by status at the top.",
      callout: "Bill status", zoom: ["button:Draft", "button:Paid"], acts: [["go", "#/payables/bills"], ["target", "button:Draft"]] },
    { id: "read", say: "A bill can come from a document that was read. The reader only takes text already in a PDF, so check the amounts before you book.",
      callout: "Check the amounts", zoom: "text:From documents that were read", acts: [["target", "text:From documents that were read"]] },
    { id: "outro", say: "Next: Ledger and bookkeeping.", callout: "Next: Ledger", acts: [] },
  ],
};
