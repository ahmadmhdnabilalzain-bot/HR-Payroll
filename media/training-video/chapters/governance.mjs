// Chapter: Governance, who signs what and the audit trail.
export default {
  id: "governance", title: "Governance: who signs what, audit trail", role: "hr", start: "/#/setup/who-signs", target: 46,
  doc: {
    goal: "See who signs each kind of decision, and read what changed.",
    who: "HR manager and General manager; auditor and compliance seats read the audit trail.",
    expect: ["Who signs what shows the chain for pay runs, hiring requests and leave salary in advance.", "The audit trail lists what changed, filterable by Pay, People and Setup.",
      "Check the chain tests that the record has not been altered."],
    avoid: ["The audit trail is a record of actions in this system; this guide makes no claim about legal standing."],
  },
  steps: [
    { id: "intro", say: "Governance answers two questions: who signs what, and what changed.", callout: "Who signs, what changed", acts: [] },
    { id: "who", say: "Who signs what sets the chain for a pay run, for a hiring request, and the limits for leave salary in advance.",
      callout: "Who signs what", zoom: "heading:Who signs off a payment run", acts: [["target", "heading:Who signs off a payment run"]] },
    { id: "apart", say: "A person who prepares a pay run cannot also sign it off. Two people are always involved.",
      callout: "Prepare and sign: two people", acts: [["go", "#/pay-run/approve"], ["target", "heading:Sign off the pay run"]] },
    { id: "trail", say: "The audit trail lists what changed, and who changed it. Filter by Pay, People, or Setup.",
      callout: "Audit trail", zoom: ["button:All", "button:Setup"], acts: [["go", "#/reports/audit"], ["hover", "button:Pay"]] },
    { id: "chain", say: "Check the chain tests that no entry has been altered since it was written.", callout: "Check the chain",
      zoom: "button:Check the chain", acts: [["click", "button:Check the chain"], ["wait", 900]] },
    { id: "outro", say: "Next: Hide amounts, Arabic, and the phone.", callout: "Next: Comfort", acts: [] },
  ],
};
