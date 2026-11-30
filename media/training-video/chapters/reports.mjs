// Chapter: Reports and Why this number.
export default {
  id: "reports", title: "Reports and Why this number", role: "hr", start: "/#/reports/variance", target: 38,
  doc: {
    goal: "Open a report, read a figure's working, and take the data out.",
    who: "HR manager and General manager; Finance seats for the money reports.",
    expect: ["Figures with a dotted rule are buttons: each opens its working.", "Reports download as PDF or a spreadsheet; amounts are masked when hidden or for IT."],
    avoid: ["Reports show this month's demo data only."],
  },
  steps: [
    { id: "intro", say: "Reports come straight from this month's data. This is Variance against last month.", callout: "Reports: Variance",
      zoom: "heading:Variance against last month", acts: [["target", "heading:Variance against last month"]] },
    { id: "why", say: "Every figure here is a button. Click one to see how it is worked out.", callout: "Click a figure",
      zoom: "dialog:", acts: [["click", "button:How this is worked out"], ["wait", 700], ["hold"], ["key", "Escape"]] },
    { id: "out", say: "Download as a PDF, or as a spreadsheet, or print it.", callout: "Download or print",
      zoom: ["button:Download PDF", "button:Print"], acts: [["hover", "button:Download PDF"]] },
    { id: "all", say: "All reports lists every report by group. Ask for reports finds one from your words.",
      callout: "All reports", acts: [["go", "#/reports"]] },
    { id: "outro", say: "Next: Hiring requisitions.", callout: "Next: Hiring", acts: [] },
  ],
};
