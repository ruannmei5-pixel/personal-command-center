# Feature Inventory — Release Candidate

| Feature | Expected user interaction | Verification |
|---|---|---|
| Overview | KPIs, widgets, navigation | Browser QA needed |
| Tasks & Projects | CRUD, status, dependencies, history | Browser + storage QA needed |
| Notes / Knowledge Base | Create/edit/search; sanitize display | Browser + import validation QA needed |
| Calendar | Events, recurring scheduling | Browser QA needed |
| Network Toolkit | IPv4/IPv6 & calculations | Unit + boundary QA needed |
| Topology Designer | edit/save/load/simulate/export | Browser + reload QA needed |
| Network Monitor | agent reachability, safe read UI | Agent environment QA needed |
| AI Assistant | auth, chat, history, knowledge approval, provider handling | Backend/real provider QA needed |
| Automation Center | review/rules/schedules/monitor/audit | Manual approval + browser QA needed |
| Account/Sync | sign-in/out, local/remote merge and conflicts | Disposable DB QA needed |
| PWA | install prompt, shell offline, update prompt | HTTPS / localhost production preview QA needed |

No entry in this table is a release PASS solely because the source file exists. Each interactive control must be tested on desktop and mobile widths, keyboard access, and both themes.
