// Chapter: Hide amounts and Arabic (desktop). The phone has its own chapter.
export default {
  id: "comfort", title: "Hide amounts and Arabic", role: "hr", start: "/", target: 32,
  doc: {
    goal: "Work in public or in Arabic without leaking or losing anything.",
    who: "Everyone.",
    expect: ["Hide amounts masks money on screen, in PDFs, in exports and in document reading.", "The Arabic switch flips the page to right-to-left.", "The page says that the Arabic has not been reviewed by a native speaker."],
    avoid: ["Do not rely on the Arabic wording yet: it is checked by an automated method only."],
  },
  steps: [
    { id: "intro", say: "Two switches in the top bar help you work anywhere. First, Hide amounts.", callout: "Top bar switches", acts: [] },
    { id: "hide", say: "Click Hide amounts. Money is masked on screen, and in PDFs and exports too. Click Show amounts to bring it back.",
      callout: "Hide amounts", zoom: "css:main", acts: [["click", "button:Hide amounts"], ["wait", 800], ["hold", 0.7], ["click", "button:Show amounts"]] },
    { id: "arabic", say: "The Arabic switch changes the language and flips the layout to right to left.", callout: "Arabic",
      zoom: "css:main", acts: [["click", "button:العربية"], ["wait", 1200]] },
    { id: "review", say: "Be aware: the Arabic text is checked by an automated method, and has not been reviewed by a native speaker. Switch back to English the same way.",
      callout: "Arabic not yet reviewed", acts: [["click", "button:English"], ["wait", 800]] },
    { id: "outro", say: "Next: the phone.", callout: "Next: Phone", acts: [] },
  ],
};
