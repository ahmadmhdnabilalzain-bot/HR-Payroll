// Chapter: Warnings (HR). The rules suggest; HR decides. In the demo all three rules are Off.
export default {
  id: "warnings", title: "Warnings", role: "hr", start: "/#/warnings", target: 30,
  doc: {
    goal: "Read the rules in force and understand how a warning is suggested and decided.",
    who: "HR manager and General manager. An employee sees their own warnings under My warnings.",
    expect: ["Rules in force lists three attendance rules, each On or Off; in the demo all are Off.", "When a rule is on, it suggests a warning letter. HR decides each one: sign off, book or decline. Nothing is sent or applied by itself.", "Cases is the record."],
    avoid: ["A suggestion is not a warning until HR decides it.", "The demo has no cases yet, so the lists are empty."],
  },
  steps: [
    { id: "intro", say: "Warnings has three parts: the rules in force, what the attendance rules suggest, and the cases.",
      callout: "Rules, suggestions, cases", zoom: "heading:Rules in force", acts: [["target", "heading:Rules in force"]] },
    { id: "rules", say: "There are three attendance rules: late arrival, absence without a justification, and hours below the standard day. In this demo all three are off. You turn one on in the rules and wording page, with your own thresholds.",
      callout: "Three rules, all off here", zoom: "heading:Rules in force", acts: [["target", "heading:Rules in force"]] },
    { id: "suggest", say: "A rule that is on reads attendance and suggests a warning letter. HR decides every one: sign off, book, or decline. Nothing is sent or applied by itself.",
      callout: "HR decides every one", zoom: "heading:Suggested by the attendance rules", acts: [["target", "heading:Suggested by the attendance rules"]] },
    { id: "cases", say: "Cases is the record of what was decided. An employee sees their own under My warnings.", callout: "Cases",
      zoom: "heading:Cases", acts: [["target", "heading:Cases"]] },
    { id: "outro", say: "Next: Governance.", callout: "Next: Governance", acts: [] },
  ],
};
