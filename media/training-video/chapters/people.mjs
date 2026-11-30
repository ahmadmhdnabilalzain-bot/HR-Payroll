// Chapter: People and profile (HR manager).
export default {
  id: "people", title: "People and profile", role: "hr", start: "/#/people", target: 40,
  doc: {
    goal: "Find a person, read their record, and see the structure.",
    who: "HR manager, General manager, IT manager (masked amounts). Managers see their own team.",
    expect: ["Everyone lists the staff; a click opens one profile.", "The profile groups open items, pay, time off, reporting line, employment and documents.",
      "The organisation chart expands by team and filters by department, place and grade."],
    avoid: ["Add employee in the demo starts the joining steps; it is not connected to a live system."],
  },
  steps: [
    { id: "intro", say: "People holds everyone in the company. Everyone lists the staff, and one click opens a person.",
      callout: "People, Everyone", acts: [] },
    { id: "open", say: "Click a name to open the profile.", callout: "Click a name", zoom: "click",
      acts: [["click", "link:Jose Reyes"]] },
    { id: "profile", say: "A profile gathers one person in one place: open items, pay, time off, reporting line, employment and documents.",
      callout: "One person, one page", acts: [["scroll", 520], ["wait", 800], ["scroll", 520]] },
    { id: "more", say: "More actions holds what you can do for this person.", callout: "More actions",
      zoom: "click", acts: [["go", "#/people/emp-017"], ["click", "button:More actions"]] },
    { id: "org", say: "The organisation chart shows who reports to whom. Expand a team, or filter by department, place and grade.",
      callout: "Expand, then filter", zoom: "button:Expand all",
      acts: [["key", "Escape"], ["go", "#/people/team/org"], ["hold", 0.5], ["click", "button:Expand all"]] },
    { id: "new", say: "To add someone, use Add employee. It starts the joining steps, and the list shows what is still to do for each new joiner.",
      callout: "Add employee", zoom: "heading:New employee", acts: [["go", "#/people/more"], ["target", "heading:New employee"]] },
    { id: "outro", say: "Next: Time and attendance.", callout: "Next: Time", acts: [] },
  ],
};
