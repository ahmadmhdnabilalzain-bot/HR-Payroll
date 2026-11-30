// NEEDS NATIVE REVIEW: the Arabic text is authored by Claude.
/**
 * SEC-020: the in-house mapping of common vendor-questionnaire
 * requirement areas to what the product does. It is a mapping and an
 * in-house review by the build team, not an independent one. It is not
 * a certification and nothing here says an authority or a bank has
 * accepted it. Evidence paths are repo-relative and must exist on disk
 * for the two "built" statuses (tests/unit/security-review-data.test.ts).
 */
export type ReviewStatus =
  | "built-and-tested"
  | "built-deployment-sets-value"
  | "deployment-only"
  | "not-built"
  | "planned";

export const STATUSES: readonly ReviewStatus[] = ["built-and-tested",
  "built-deployment-sets-value", "deployment-only", "not-built", "planned"];

export interface Lang { en: string; ar: string }

export interface ReviewRow {
  id: string;
  area: Lang;
  does: Lang;
  /** Repo-relative paths: code, tests, docs. */
  evidence: readonly string[];
  status: ReviewStatus;
}

export const STATUS_LABEL: Record<ReviewStatus, Lang> = {
  "built-and-tested": { en: "Built and tested",
    ar: "مبني ومختبر" },
  "built-deployment-sets-value": { en: "Built, the deployment sets the value",
    ar: "مبني، والنشر يحدد القيمة" },
  "deployment-only": { en: "Deployment only", ar: "عند النشر فقط" },
  "not-built": { en: "Not built", ar: "غير مبني" },
  planned: { en: "Planned, not claimed", ar: "مخطط له، وغير مُدّعى" },
};

export const DISCLAIMER: Lang = {
  en: "This is an in-house review and a mapping. It is not a " +
    "certification and no authority or bank has accepted it. " +
    "Independent testing is planned.",
  ar: "هذه مراجعة داخلية وجدول مطابقة. وليست شهادة، ولم تقبلها أي جهة " +
    "رقابية أو أي بنك. الاختبار المستقل مخطط له.",
};

const A = "packages/api/";
const W = "apps/web/";

export const ROWS: readonly ReviewRow[] = [
  { id: "identity", status: "built-and-tested",
    area: { en: "Identity and access", ar: "الهوية والوصول" },
    does: { en: "People sign in with a password of at least 12 " +
      "characters, hashed with scrypt; common and own-detail passwords " +
      "are refused; five wrong tries lock the account for 15 minutes; " +
      "Google or Microsoft sign-in is optional and tied to the company " +
      "domain.",
    ar: "يسجّل الأشخاص الدخول بكلمة مرور لا تقل عن 12 حرفاً مخزّنة " +
      "بتجزئة scrypt؛ تُرفض كلمات المرور الشائعة والمشتقة من بيانات " +
      "الشخص؛ خمس محاولات خاطئة تقفل الحساب 15 دقيقة؛ الدخول عبر " +
      "Google أو Microsoft اختياري ومربوط بنطاق الشركة." },
    evidence: [A + "src/auth/password.ts", A + "src/auth/password-policy.ts",
      A + "src/auth/login.ts", A + "src/sso/service.ts",
      A + "tests/auth.test.ts", A + "tests/sso.test.ts",
      A + "tests/auth-throttle.test.ts"] },
  { id: "mfa", status: "built-and-tested",
    area: { en: "Multi-factor sign-in", ar: "التحقق متعدد العوامل" },
    does: { en: "A time-based code (TOTP) is the second step; each code " +
      "works once; routes marked for it refuse a session without a " +
      "code; money and access routes need a code from the last 15 " +
      "minutes; recovery codes exist. Enrolment is not forced on every " +
      "account (see the review findings).",
    ar: "الخطوة الثانية رمز زمني (TOTP) يُقبل مرة واحدة؛ المسارات " +
      "المعلّمة ترفض الجلسة بلا رمز؛ مسارات المال والوصول تتطلب رمزاً " +
      "من آخر 15 دقيقة؛ توجد رموز استرداد. التسجيل ليس إلزامياً لكل " +
      "حساب (انظر نتائج المراجعة)." },
    evidence: [A + "src/auth/totp.ts", A + "src/auth/guard.ts",
      A + "src/auth/step-up.ts", A + "tests/totp.test.ts",
      A + "tests/second-step.test.ts", A + "tests/owner-step-up.test.ts",
      A + "tests/account-recovery.test.ts",
      W + "src/second-step/rules.ts",
      W + "tests/unit/second-step-rules.test.ts"] },
  { id: "session", status: "built-and-tested",
    area: { en: "Session management", ar: "إدارة الجلسات" },
    does: { en: "On the server a session lasts 8 hours from sign-in, only " +
      "a hash of its token is stored, and sign-out ends it at once. " +
      "The browser demo signs out after 10 minutes without activity. " +
      "The server has no idle timeout of its own.",
    ar: "في الخادم تدوم الجلسة 8 ساعات من الدخول، ويُخزَّن فقط " +
      "تجزئة الرمز، وتنهيها عملية الخروج فوراً. النسخة التجريبية في " +
      "المتصفح تسجّل الخروج بعد 10 دقائق بلا نشاط. ليس للخادم مهلة " +
      "خمول خاصة به." },
    evidence: [A + "src/auth/session.ts", W + "src/session/machine.ts",
      W + "tests/unit/session-machine.test.ts",
      A + "tests/revocation.test.ts"] },
  { id: "least-privilege", status: "built-and-tested",
    area: { en: "Least privilege and separation of duties",
      ar: "أقل صلاحية وفصل المهام" },
    does: { en: "Every route checks the caller's role on the server; " +
      "named seats open only their own pages; a request that needs a " +
      "second person cannot be decided by its maker; API keys start " +
      "with no access; the IT manager sees no pay.",
    ar: "كل مسار يتحقق من دور المستخدم في الخادم؛ المقاعد المسماة تفتح " +
      "صفحاتها فقط؛ الطلب الذي يحتاج شخصاً ثانياً لا يقرره صاحبه؛ " +
      "مفاتيح الواجهة تبدأ بلا صلاحيات؛ مدير تقنية المعلومات لا يرى " +
      "الرواتب." },
    evidence: [A + "src/auth/guard.ts", A + "src/approvals/assert-decidable.ts",
      A + "tests/assert-decidable.test.ts", A + "tests/apikeys.test.ts",
      W + "src/nav/seats.ts", W + "tests/unit/seat-matrix.test.ts",
      W + "tests/unit/mask-leaks.test.ts"] },
  { id: "transit", status: "deployment-only",
    area: { en: "Encryption in transit", ar: "التشفير أثناء النقل" },
    does: { en: "The API sends a strict-transport header and refuses " +
      "unsafe settings, but TLS itself is not shipped: the operator " +
      "puts a TLS proxy in front. The link to the database inside the " +
      "compose network is not encrypted.",
    ar: "ترسل الواجهة ترويسة النقل الآمن وترفض الإعدادات غير الآمنة، " +
      "لكن TLS نفسه غير مرفق: يضع المشغّل وكيل TLS أمامها. الاتصال " +
      "بقاعدة البيانات داخل شبكة compose غير مشفّر." },
    evidence: [A + "src/http/security-headers.ts",
      A + "tests/security-headers.test.ts", "docs/ops/runbook.md",
      "docs/ops/security-checklist.md"] },
  { id: "rest-fields", status: "built-and-tested",
    area: { en: "Encryption at rest: sensitive fields and files",
      ar: "التشفير في التخزين: الحقول والملفات الحساسة" },
    does: { en: "Salaries, bank numbers, ID numbers, payslips, bank " +
      "files, sign-in secrets and stored files are sealed with " +
      "AES-256-GCM under a key for each company, bound to the row so a " +
      "value cannot be moved.",
    ar: "الرواتب وأرقام الحسابات وأرقام الهوية وقسائم الرواتب وملفات " +
      "البنك وأسرار الدخول والملفات المخزنة مغلقة بتشفير AES-256-GCM " +
      "بمفتاح لكل شركة ومربوطة بالسجل فلا يمكن نقل قيمة." },
    evidence: [A + "src/crypto/keyring.ts", A + "tests/keyring.test.ts",
      A + "tests/keyring-bytes.test.ts", A + "tests/employee-crypto.test.ts"] },
  { id: "rest-storage", status: "deployment-only",
    area: { en: "Encryption at rest: disks and backups",
      ar: "التشفير في التخزين: الأقراص والنسخ الاحتياطية" },
    does: { en: "Disk encryption and encrypted backup copies are the " +
      "host's job. The product writes dumps in clear and does not " +
      "encrypt or move them off the host.",
    ar: "تشفير الأقراص والنسخ الاحتياطية من مسؤولية الاستضافة. المنتج " +
      "يكتب النسخ دون تشفير ولا ينقلها خارج الخادم." },
    evidence: ["docs/ops/runbook.md", "docs/ops/security-checklist.md"] },
  { id: "keys", status: "built-deployment-sets-value",
    area: { en: "Key management", ar: "إدارة المفاتيح" },
    does: { en: "A master key wraps each company's data key; a rotation " +
      "job re-wraps them and the previous keys are listed during " +
      "rotation. Where the master key is held (a secret manager, an " +
      "environment variable) is the deployment's choice; no hardware " +
      "module or cloud key service is built in.",
    ar: "مفتاح رئيسي يغلّف مفتاح بيانات كل شركة؛ مهمة تدوير تعيد " +
      "التغليف وتُدرج المفاتيح السابقة أثناء التدوير. مكان حفظ المفتاح " +
      "الرئيسي (مدير أسرار أو متغير بيئة) قرار النشر؛ لا توجد وحدة " +
      "عتادية أو خدمة مفاتيح سحابية مدمجة." },
    evidence: [A + "src/crypto/keyring.ts", A + "src/crypto/rotate.ts",
      A + "tests/master-key-rotation.test.ts", "deploy/check-env.mjs",
      "deploy/check-env.test.mjs", "docs/ops/runbook.md",
      "docs/ops/tenant-isolation-and-keys.md"] },
  { id: "tenant", status: "built-and-tested",
    area: { en: "Tenant isolation", ar: "عزل الشركات" },
    does: { en: "Row-level security is on and forced for every table " +
      "that holds company data; the API's database login is not a " +
      "superuser and the API refuses to start if it is; a build test " +
      "fails when a new table forgets the rule.",
    ar: "أمان مستوى الصف مفعّل وإلزامي لكل جدول يحوي بيانات شركة؛ " +
      "حساب قاعدة البيانات للواجهة ليس مشرفاً عاماً وترفض الواجهة " +
      "العمل إن كان كذلك؛ اختبار البناء يفشل إذا نسي جدول جديد القاعدة." },
    evidence: ["packages/api/migrations/001_tenancy.sql",
      A + "src/db/role-check.ts", A + "src/db/tenant.ts",
      A + "tests/rls-coverage.test.ts", A + "tests/rls-catalog.test.ts",
      A + "tests/tenant-isolation.test.ts", A + "tests/leak.test.ts",
      A + "tests/tenant-isolation-proof.test.ts",
      "docs/ops/tenant-isolation-and-keys.md"] },
  { id: "audit", status: "built-and-tested",
    area: { en: "Audit logging and tamper evidence",
      ar: "سجل التدقيق وكشف العبث" },
    does: { en: "Every company has an append-only trail where each line " +
      "carries the hash of the one before; the database refuses edits " +
      "and deletes; a check recomputes the chain over HTTP or as an " +
      "operator tool. The newest hash is not kept outside the database.",
    ar: "لكل شركة سجل إضافة فقط يحمل كل سطر فيه تجزئة السطر السابق؛ " +
      "قاعدة البيانات ترفض التعديل والحذف؛ فحص يعيد حساب السلسلة عبر " +
      "HTTP أو كأداة للمشغّل. أحدث تجزئة لا تُحفظ خارج قاعدة البيانات." },
    evidence: [A + "src/audit/audit.ts", A + "src/audit/canonical.ts",
      "packages/api/migrations/002_audit.sql", "deploy/verify-audit-chain.ts",
      A + "tests/audit.test.ts", A + "tests/audit-routes.test.ts",
      W + "tests/unit/audit-coverage.test.ts"] },
  { id: "logging", status: "built-deployment-sets-value",
    area: { en: "Logging and monitoring", ar: "التسجيل والمراقبة" },
    does: { en: "One JSON line per request with fixed keys and no " +
      "bodies, headers or tokens; error reporting is switched on by a " +
      "setting; the runbook lists signals and thresholds. Alert rules " +
      "and log shipping are the deployment's to set up.",
    ar: "سطر JSON لكل طلب بمفاتيح ثابتة بلا محتوى أو ترويسات أو رموز؛ " +
      "الإبلاغ عن الأخطاء يُفعَّل بإعداد؛ يسرد دليل التشغيل الإشارات " +
      "والحدود. قواعد التنبيه وشحن السجلات من مهام النشر." },
    evidence: [A + "src/http/log.ts", A + "tests/redact.test.ts",
      A + "tests/monitor-api.test.ts", "packages/monitor/src/index.ts",
      "docs/ops/monitoring-runbook.md"] },
  { id: "abuse", status: "built-and-tested",
    area: { en: "Abuse limits and request size",
      ar: "حدود الإساءة وحجم الطلب" },
    does: { en: "Sign-in, sign-up and invite attempts are limited per " +
      "address and per account in the database, so limits survive " +
      "restarts and several instances; signed-in routes have per-user " +
      "limits; bodies over 1 MiB are refused. No edge firewall is " +
      "included.",
    ar: "محاولات الدخول والتسجيل والدعوة محدودة لكل عنوان وحساب في " +
      "قاعدة البيانات فتبقى الحدود بعد إعادة التشغيل وعبر عدة نسخ؛ " +
      "للمسارات حدود لكل مستخدم؛ الطلبات فوق 1 ميبي بايت تُرفض. لا " +
      "يوجد جدار حماية طرفي." },
    evidence: [A + "src/http/auth-throttle.ts", A + "src/http/rate-limit.ts",
      A + "src/http/body-limit.ts", A + "tests/auth-throttle.test.ts",
      A + "tests/throttle-shared.test.ts",
      A + "tests/hardening-controls.test.ts",
      "docs/ops/server-hardening.md"] },
  { id: "uploads", status: "built-and-tested",
    area: { en: "Uploads and files", ar: "الرفع والملفات" },
    does: { en: "Uploads are checked by their real type, size and daily " +
      "quota; photos lose their location and camera data before " +
      "storage. There is no virus scan: a PDF may carry active content " +
      "for the reader that opens it.",
    ar: "تُفحص الملفات المرفوعة بنوعها الحقيقي وحجمها وحصتها اليومية؛ " +
      "تفقد الصور بيانات الموقع والكاميرا قبل التخزين. لا يوجد فحص " +
      "فيروسات: قد يحمل ملف PDF محتوى نشطاً لقارئه." },
    evidence: [A + "src/files/files.ts", A + "src/files/strip-metadata.ts",
      A + "tests/strip-metadata.test.ts", A + "tests/files.test.ts",
      A + "tests/r6-uploads.test.ts", W + "src/photo-privacy/strip.ts",
      W + "tests/unit/photo-privacy-strip.test.ts"] },
  { id: "dependencies", status: "built-and-tested",
    area: { en: "Dependency pinning", ar: "تثبيت الاعتماديات" },
    does: { en: "Dependencies are pinned to exact versions, installs use " +
      "the frozen lockfile, CI actions are pinned to commits and the " +
      "base image to a digest; a test fails on a loose tag.",
    ar: "الاعتماديات مثبّتة على إصدارات دقيقة، والتثبيت يستخدم ملف " +
      "القفل، وإجراءات CI مثبّتة على إيداعات والصورة الأساسية على " +
      "بصمة؛ اختبار يفشل عند وجود وسم مرن." },
    evidence: ["scripts/hygiene.test.mjs", ".github/workflows/ci.yml",
      "deploy/Dockerfile"] },
  { id: "vulnerability", status: "not-built",
    area: { en: "Vulnerability scanning", ar: "فحص الثغرات" },
    does: { en: "No dependency audit, image scan, SBOM or secret " +
      "scanning runs in CI, and the database image is pinned by tag, " +
      "not digest.",
    ar: "لا يعمل في CI تدقيق للاعتماديات أو فحص للصور أو قائمة مكوّنات " +
      "أو بحث عن الأسرار، وصورة قاعدة البيانات مثبّتة بوسم لا ببصمة." },
    evidence: [".github/workflows/ci.yml", "deploy/docker-compose.yml"] },
  { id: "sdlc", status: "built-and-tested",
    area: { en: "Secure development", ar: "التطوير الآمن" },
    does: { en: "Type checks, line limits and the unit, real-database " +
      "and browser suites run in CI; a written in-house security " +
      "review of the build exists and its fixes are tracked; secrets " +
      "stay out of the repository and the example settings file is " +
      "refused by the start check.",
    ar: "فحوص الأنواع وحدود الأسطر واختبارات الوحدة وقاعدة البيانات " +
      "الحقيقية والمتصفح تعمل في CI؛ توجد مراجعة أمنية داخلية مكتوبة " +
      "وتُتابع إصلاحاتها؛ الأسرار خارج المستودع وملف الإعدادات المثال " +
      "يرفضه فحص التشغيل." },
    evidence: [".github/workflows/ci.yml", "docs/engineering-standards.md",
      "docs/verification/2026-11-29-security-review.md",
      "deploy/check-env.test.mjs", "docs/ops/developer-guide.md"] },
  { id: "backup", status: "deployment-only",
    area: { en: "Backup and recovery", ar: "النسخ الاحتياطي والاستعادة" },
    does: { en: "A read-only backup role, the dump commands and a " +
      "restore test (including an audit chain check) are written down " +
      "and were run once on a test stack. Scheduling, off-host copies, " +
      "encryption and retention are the operator's.",
    ar: "دور نسخ احتياطي للقراءة فقط وأوامر النسخ واختبار استعادة " +
      "(مع فحص سلسلة التدقيق) مكتوبة وجُرّبت مرة على بيئة اختبار. الجدولة " +
      "والنسخ خارج الخادم والتشفير والاحتفاظ من مهام المشغّل." },
    evidence: ["docs/ops/runbook.md", "deploy/init-roles.sql"] },
  { id: "continuity", status: "not-built",
    area: { en: "Business continuity", ar: "استمرارية الأعمال" },
    does: { en: "The reference deployment is one host. No failover, " +
      "second site or stated recovery time exists.",
    ar: "النشر المرجعي على خادم واحد. لا يوجد تحويل تلقائي ولا موقع " +
      "ثانٍ ولا زمن استعادة محدد." },
    evidence: ["docs/ops/runbook.md", "deploy/docker-compose.yml"] },
  { id: "incident", status: "deployment-only",
    area: { en: "Incident response", ar: "الاستجابة للحوادث" },
    does: { en: "The runbook has steps for a suspected company-data leak " +
      "and for a broken audit chain. There is no on-call rota, " +
      "customer notice template or breach-notification procedure; " +
      "the runbook says to involve counsel.",
    ar: "يتضمن دليل التشغيل خطوات لاشتباه تسرّب بيانات شركة ولكسر " +
      "سلسلة التدقيق. لا يوجد جدول مناوبة ولا نموذج إشعار للعملاء ولا " +
      "إجراء إبلاغ عن الخرق؛ يوصي الدليل بإشراك المستشار القانوني." },
    evidence: ["docs/ops/runbook.md", "docs/ops/monitoring-runbook.md"] },
  { id: "residency", status: "built-deployment-sets-value",
    area: { en: "Data residency and retention", ar: "موقع البيانات والاحتفاظ" },
    does: { en: "A page records where the company says its data should " +
      "live, and retention periods per kind of data are settable. " +
      "Where data really sits is decided by where the deployment is " +
      "run; the setting does not move it.",
    ar: "صفحة تسجّل المكان الذي تقول الشركة إن بياناتها يجب أن تكون " +
      "فيه، وفترات الاحتفاظ لكل نوع بيانات قابلة للضبط. مكان البيانات " +
      "الفعلي يحدده مكان تشغيل النشر؛ الإعداد لا ينقلها." },
    evidence: [W + "src/setup/access/Data.tsx",
      W + "src/setup/privacy/state.ts",
      W + "tests/unit/privacy-state.test.ts",
      W + "src/residency/ResidencyView.tsx",
      W + "tests/unit/residency.test.ts",
      "docs/ops/hosting-and-residency.md"] },
  { id: "privacy", status: "built-and-tested",
    area: { en: "Privacy and data subject requests",
      ar: "الخصوصية وطلبات أصحاب البيانات" },
    does: { en: "A register of personal data kept and why, requests to " +
      "see, correct or remove data with due dates and a recorded " +
      "answer, and a retention run signed off by a person. Whether a " +
      "removal request can always be honoured is still an open " +
      "question for the owner's legal ruling.",
    ar: "سجل للبيانات الشخصية المحفوظة وسببها، وطلبات الاطلاع أو " +
      "التصحيح أو الحذف بمواعيد استحقاق وإجابة مسجلة، وتشغيل احتفاظ " +
      "يوقّعه شخص. إمكانية تلبية كل طلب حذف ما زالت مسألة مفتوحة " +
      "لحكم المالك القانوني." },
    evidence: [W + "src/setup/privacy/Register.tsx",
      W + "src/setup/privacy/Requests.tsx",
      W + "tests/unit/privacy-state.test.ts", W + "e2e/privacy.spec.ts"] },
  { id: "subprocessors", status: "not-built",
    area: { en: "Third parties and subprocessors",
      ar: "الأطراف الثالثة ومعالجو البيانات" },
    does: { en: "Optional outside services (email delivery, WhatsApp " +
      "messages, Google and Microsoft sign-in, error reporting) are " +
      "each switched on by settings and are all off by default. No " +
      "published list of them for customers exists yet.",
    ar: "الخدمات الخارجية الاختيارية (إرسال البريد ورسائل واتساب " +
      "ودخول Google وMicrosoft والإبلاغ عن الأخطاء) تُفعَّل كلٌّ " +
      "بإعداد وهي معطلة افتراضياً. لا توجد بعد قائمة منشورة بها " +
      "للعملاء." },
    evidence: ["deploy/docker-compose.yml",
      A + "src/config-channels.ts"] },
  { id: "change", status: "built-and-tested",
    area: { en: "Change management", ar: "إدارة التغيير" },
    does: { en: "Database changes are numbered migrations run by a " +
      "separate owner role; the runbook has an upgrade procedure with " +
      "a backup first; company rule changes are previewed before they " +
      "apply and kept as versions.",
    ar: "تغييرات قاعدة البيانات ترحيلات مرقّمة بدور مالك منفصل؛ دليل " +
      "التشغيل فيه إجراء ترقية مع نسخة احتياطية أولاً؛ تغييرات قواعد " +
      "الشركة تُعاين قبل التطبيق وتُحفظ كإصدارات." },
    evidence: [A + "src/db/migrate.ts", A + "tests/migrate.test.ts",
      "docs/ops/runbook.md", "packages/tenant/src/versions.ts",
      W + "src/setup/rule-change/RuleChange.tsx",
      W + "src/config-versions/ConfigVersionsView.tsx",
      W + "tests/unit/config-versions.test.ts"] },
  { id: "pentest", status: "planned",
    area: { en: "Penetration testing", ar: "اختبار الاختراق" },
    does: { en: "No outside penetration test has been done. Independent " +
      "testing is planned and nothing is claimed about it.",
    ar: "لم يُجرَ أي اختبار اختراق خارجي. الاختبار المستقل مخطط له ولا " +
      "يُدّعى شيء بشأنه." },
    evidence: ["docs/ops/security-checklist.md"] },
  { id: "independent", status: "planned",
    area: { en: "Independent assurance", ar: "الضمان المستقل" },
    does: { en: "There is no independent certification. It is planned " +
      "and not claimed, and this mapping is not one.",
    ar: "لا توجد شهادة مستقلة. هي مخطط لها وغير مُدّعاة، وهذا الجدول " +
      "ليس واحدة منها." },
    evidence: [] },
];

export function countByStatus(
  rows: readonly ReviewRow[] = ROWS,
): Record<ReviewStatus, number> {
  const out = {} as Record<ReviewStatus, number>;
  for (const s of STATUSES) out[s] = rows.filter((r) => r.status === s).length;
  return out;
}
