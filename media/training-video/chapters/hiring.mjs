// Chapter: Hiring requisitions (manager asks, HR follows).
export default {
  id: "hiring", title: "Hiring requisitions", role: "manager", start: "/#/people/hiring/requests", target: 32,
  doc: {
    goal: "Raise a hiring request as a manager, and follow it as HR.",
    who: "Team manager raises and follows their own requests; HR and the General manager see all.",
    expect: ["My hiring requests lists the manager's requests with their state.", "HR sees Waiting on me, In review, Open positions, Closed and All."],
    avoid: ["The employee and IT see no hiring requests."],
  },
  steps: [
    { id: "intro", say: "A manager who needs a new person raises a hiring request. My hiring requests lists them, with where each one stands.",
      callout: "My hiring requests", zoom: "heading:My hiring requests", acts: [["target", "heading:My hiring requests"]] },
    { id: "state", say: "Filter by state: In review, or All.", callout: "Filter by state", zoom: ["button:In review", "button:All"],
      acts: [["hover", "button:In review"]] },
    { id: "hr", say: "HR sees every request. Filter by Waiting on me, In review, Open positions, Closed, or All.",
      callout: "HR: Waiting on me", zoom: ["button:Waiting on me", "button:All"],
      acts: [["role", "HR manager"], ["go", "#/people/hiring/requests"], ["click", "button:Waiting on me"]] },
    { id: "outro", say: "Next: Documents and letters.", callout: "Next: Documents", acts: [] },
  ],
};
