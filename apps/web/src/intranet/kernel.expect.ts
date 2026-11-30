/** What this module adds, read by kernel-registry.test.ts. */
export default {
  areas: [
    "me.net-news", "me.net-pages", "me.net-directory", "people.net-manage",
  ],
  sections: [
    "intranet",
  ],
  reducers: [
    "net-news-save", "net-news-publish", "net-news-unpublish",
    "net-news-read", "net-page-save", "net-page-restore", "net-phone",
  ],
  stateKeys: [
    "netNews", "netPages", "netHidePhone", "netSeq",
  ],
  slices: 1,
};
