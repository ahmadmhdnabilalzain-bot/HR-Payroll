// Chapter: the phone. Recorded at a 390x844 phone viewport, placed on the 1920x1080 canvas by compose.mjs.
export default {
  id: "phone", title: "On a phone", role: "employee", start: "/", viewport: [390, 844], target: 24,
  doc: {
    goal: "Use MubinFlow on a phone.",
    who: "Employees and managers on the move.",
    expect: ["The layout becomes one column.", "Log attendance is a full page with one button."],
    avoid: ["The demo has a phone layout, not a separate native app."],
  },
  steps: [
    { id: "intro", say: "On a phone, the same pages become one column. This is Home for an employee.", callout: "One column", acts: [] },
    { id: "clock", say: "Log attendance is a page with a single button, so a clock-in takes seconds.", callout: "Log attendance",
      acts: [["go", "#/me/clock"]] },
    { id: "outro", say: "The same sign-in and the same rules apply.", callout: "Same rules on a phone", acts: [["go", "#/home"]] },
  ],
};
