# What good looks like

**Reviewed 2026-12-22.** A source marked † was opened that day; the others were last checked 2026-10-28.

Use this to build a project's own list. It isn't a list to run from top to bottom.

## Quality and safety

| Area | Applies to | Look for | Source |
|---|---|---|---|
| Access | anything with accounts or private data | The server checks who is asking and what they may see on every request. Sign-in slows down guessing. Sessions end on sign-out | [OWASP Top 10:2025](https://owasp.org/Top10/2025/) A01, A07 † |
| Input and errors | anything that takes input | Checked on the server. No input reaches SQL, a shell or HTML unescaped. Failures are handled, logged, and show users no internals | OWASP A05, A09, A10 † |
| Secrets and setup | everything | No keys in code, git history or the browser. Debug modes, default passwords and test data are off | OWASP A02, A04 † |
| Dependencies and builds | anything with packages | No known serious holes, a lockfile, trusted sources, a repeatable build | OWASP A03, A08 † |
| Secure delivery | sites and APIs | HTTPS everywhere with redirect and HSTS, tight cookies, a content security policy, no unwanted framing, narrow CORS | [MDN security guides](https://developer.mozilla.org/en-US/docs/Web/Security/Practical_implementation_guides) † |
| AI features | anything that calls a model | Outside text can't trigger actions. Model output is treated as untrusted. Least access, spending limits, a person approves what can't be undone | [OWASP Top 10 for LLMs](https://genai.owasp.org/llm-top-10/) † |
| Accessibility | anything with a screen | WCAG 2.2 AA: works by keyboard with visible focus, text alternatives, labelled fields, clear errors, contrast of 4.5:1 for normal text, targets of at least 24 px, no puzzle to sign in. Tools find only part of it, so try the main task by keyboard | [WCAG 2.2](https://www.w3.org/TR/WCAG22/) · [new in 2.2](https://www.w3.org/WAI/standards-guidelines/wcag/new-in-22/) † |
| Speed | sites | For 75% of visits: main content within 2.5 s, response within 200 ms, layout shift of 0.1 or less | [Web Vitals](https://web.dev/articles/vitals) † |
| Search and sharing | public pages | Pages return 200, aren't blocked and have real text. Each has its own title and description. A preview when shared. No broken links | [Google Search Essentials](https://developers.google.com/search/docs/essentials) † |
| Reliability | anything people depend on | Backups restored at least once. Known behaviour when a service it needs fails. Someone hears when it breaks. A tested way back. Room for launch day | [Google SRE launch checklist](https://sre.google/sre-book/launch-checklist/) † |
| Email delivery | anything that sends email | SPF and DKIM set up, DMARC in place, spam reports under 0.3% | [Gmail sender guidelines](https://support.google.com/a/answer/81126) † |
| Public code | open repos and packages | Licence, how to report a security problem, protected main branch, signed or repeatable releases | [OpenSSF Baseline](https://github.com/ossf/security-baseline) † |
| Automations | scheduled and unattended jobs | Safe to run twice, a dry run, a log, a limit on what one run can do, a way to stop it | working practice |
| Written content | posts, newsletters, video | Claims have sources, images and music are licensed, ads and sponsorships are labelled | [FTC endorsement guide](https://www.ftc.gov/business-guidance/resources/ftcs-endorsement-guides-what-people-are-asking) |

## Legal duties

| Area | Who it covers | What it asks for | Source |
|---|---|---|---|
| Personal data, EU and UK | Anyone offering goods or services to people there, or tracking them, at any size | A notice (what, why, legal basis, how long, who receives it, rights), deletion and export on request, agreements with processors. Possibly a local representative (Art. 27) | [GDPR](https://eur-lex.europa.eu/eli/reg/2016/679/oj) · [ICO](https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/) |
| Cookies and trackers | Sites with EU or UK visitors | Consent before storage that isn't essential. In the UK, analytics is exempt if clearly explained and easy to refuse | [ePrivacy](https://eur-lex.europa.eu/eli/dir/2002/58/oj) · [ICO](https://ico.org.uk/for-organisations/direct-marketing-and-privacy-and-electronic-communications/guidance-on-the-use-of-storage-and-access-technologies/what-are-the-exceptions/) |
| Privacy, California | Businesses with over $26,625,000 yearly revenue ($28,488,750 from 1 January 2027), or 100,000+ California consumers or households, or half their revenue from selling or sharing data | Notice at collection, opt-out links | [CPPA thresholds](https://cppa.ca.gov/regulations/cpi_adjustment.html) † |
| Privacy, other US states | Varies. Texas covers most businesses there except SBA small businesses, which still need consent to sell sensitive data | Look up the states that matter to this project | [Texas](https://www.texasattorneygeneral.gov/consumer-protection/file-consumer-complaint/consumer-privacy-rights/texas-data-privacy-and-security-act) |
| Accessibility | US businesses open to the public (ADA, no fixed technical standard). EU online shops and other listed services, except service firms under 10 staff and up to €2M | WCAG AA is the usual yardstick. The EU also asks for a statement | [ADA](https://www.ada.gov/resources/web-guidance/) † · [EU Act](https://eur-lex.europa.eu/eli/dir/2019/882/oj) |
| Children | US services aimed at under-13s or knowingly used by them. UK services under-18s are likely to use | A parent's verified consent, private by default | [COPPA](https://www.federalregister.gov/documents/2025/04/22/2025-05904/childrens-online-privacy-protection-rule) · [UK code](https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/childrens-information/childrens-code-guidance-and-resources/) |
| Marketing email | Any commercial email to the US; consent first for the EU and UK | Honest sender and subject, a postal address, an unsubscribe honoured within 10 business days. US fines reach $53,088 per email | [CAN-SPAM guide](https://www.ftc.gov/business-guidance/resources/can-spam-act-compliance-guide-business) |
| Card payments | Anyone taking cards | A provider's hosted checkout, so card numbers never reach you. Verified webhooks. The yearly self-assessment | [Stripe's PCI guide](https://docs.stripe.com/security/guide) |
| AI, EU | Providers and deployers of AI used there | Since 2 August 2026: say when people are talking to an AI, label deepfakes. Generated media also needs machine-readable marking, since 2 December 2026 for systems already on the market | [AI Act Art. 50](https://artificialintelligenceact.eu/article/50/) † · [timeline](https://artificialintelligenceact.eu/implementation-timeline/) † |
| Mobile apps | App Store and Google Play | Privacy labels that match the code and its SDKs, a policy link, account deletion in the app | [Apple](https://developer.apple.com/app-store/app-privacy-details/) · [Google](https://support.google.com/googleplay/android-developer/answer/10787469) |
| Licences | Anything using other people's work | Keep notices, and flag GPL or AGPL code inside closed products. EU commercial software must report exploited holes since 11 September 2026 | [Apache 2.0](https://www.apache.org/licenses/LICENSE-2.0) · [EU CRA](https://digital-strategy.ec.europa.eu/en/policies/cra-reporting) |

## Free tools

Prefer what's installed, and pin the version of anything new.

| For | Command | Sends out |
|---|---|---|
| Known holes in packages | `osv-scanner scan source -r .` · `npm audit --omit=dev` · `pip-audit` | package names and versions |
| Secrets, with git history | `gitleaks git . --redact` | nothing |
| Risky code patterns | `semgrep scan --config p/default --metrics=off` | nothing; downloads rules |
| Speed, accessibility, search | `npx lighthouse@13 <url> --no-enable-error-reporting` | nothing |
| Accessibility, deeper | `npx pa11y@10 --runner axe <url>` | nothing; downloads a browser |
| Site headers | [MDN HTTP Observatory](https://developer.mozilla.org/en-US/observatory) | the site's address |
| Licences | `npx license-checker-rseidelsohn@5 --summary` · `pip-licenses` | nothing |
