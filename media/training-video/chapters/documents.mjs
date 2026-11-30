// Chapter: Documents and letters (HR).
export default {
  id: "documents", title: "Documents and letters", role: "hr", start: "/#/people/papers/letters", target: 36,
  doc: {
    goal: "Issue letters, watch expiring papers, and check a letter's code.",
    who: "HR manager and General manager; PRO and office seats for papers.",
    expect: ["Letters is filtered To do, Issued and All.", "Documents expiring is ordered by urgency.", "Check a letter confirms a letter against its code."],
    avoid: ["Letter templates are previews in the demo: nothing is sent."],
  },
  steps: [
    { id: "intro", say: "Letters lists what HR has issued and what is still to do. Filter by To do, Issued, or All.",
      callout: "Letters", zoom: ["button:To do", "button:All"], acts: [["target", "button:To do"]] },
    { id: "todo", say: "Click To do to see the letters waiting on you.", callout: "To do", zoom: "click", acts: [["click", "button:To do"]] },
    { id: "expiring", say: "Documents expiring lists passports, visas, cards and licences by urgency, expired first.",
      callout: "Documents expiring", zoom: "css:main h1", acts: [["go", "#/people/papers/expiring"], ["target", "css:main h1"]] },
    { id: "check", say: "Check a letter checks a letter against the code printed on it.", callout: "Check a letter",
      acts: [["go", "#/people/verify/check"]] },
    { id: "outro", say: "Next: Warnings.", callout: "Next: Warnings", acts: [] },
  ],
};
