// Chapter: closing.
export default {
  id: "outro", title: "Where to go next", role: "hr", start: "/", target: 16,
  doc: { goal: "Leave the viewer with the three habits.", who: "Everyone.", expect: ["Home tells you what needs you."], avoid: [] },
  steps: [
    { id: "close", say: "Start on Home, which tells you what needs you. Use Search and Ask to get anywhere. And watch the words on the buttons: Fix, Sign off, and Decide move the work along.",
      callout: "Fix, Sign off, Decide", zoom: "css:main h1", acts: [["target", "css:main h1"]] },
    { id: "end", say: "Sign in as each person in the demo, and try the same steps.", callout: "Try it as each person", acts: [] },
  ],
};
