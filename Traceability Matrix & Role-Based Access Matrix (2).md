4.6. Traceability Matrix 

A Requirements Traceability Matrix (RTM) is an end-to-end tracking table that connects every functional requirement ( FR-01 – FR-20 ) directly to its governing use case, business rules ( BR ) and non-functional constraints ( NFR ), frontend page, backend PHP endpoint, database tables, and verification test case. This ensures complete alignment across design, implementation, and testing so no feature is overlooked. 

Quick Reference Guide for Reviewers & Team Members 

Req ID & Feature: Identifies the exact capability being delivered (matching Section 2.2.3 Functional Requirements). 

Use Case & Rules: Links the feature to its behavioral use case (Section 2.2.5) and governing rules (Section 2.2.2 BR-01 – BR-18 & Section 2.2.4 NFR-01 – NFR-18 ). 

Frontend Page: Specifies the user interface file location inside the project directory structure (Section 4.3.2). 

Backend Endpoint (PHP): Specifies the server-side PHP API route handling validation, session checks, and database operations (Section 4.4.1). 

Database Table(s): Lists the normalized snake\_case MySQL tables read from or updated during execution (Sections 3.1, 3.2 & 4.3.4). 

Test ID & Status: Maps each requirement to its Chapter 5 verification test case and current execution status ( Planned prior to test sign-off). 

| Req  ID | Feature /  Requirement | Use Case &  Rules | Frontend Page  | Backend  Endpoint  (PHP) | Database  Table(s) | Test ID  &  Status |
| ----- | ----- | ----- | ----- | :---- | :---- | ----- |
| FR  01 | User Registration (Registered User / Creator & Promoter) | Register; BR  01, NFR-03,  NFR-10 | pages/authent ication  pages/registe r.html | api/auth/re gister.php | users ,  roles ,  user\_role s | TC-01  (Planne d) |
| FR  02 | Pre-configured Staff & Administrative  Access | Login; BR-01,  BR-02, NFR-10 | pages/authent ication  pages/staff  login.html | api/auth/st aff\_login.p hp | users ,  roles ,  user\_role s | TC-02  (Planne d) |
| FR  03 | System User  Authentication  (Login & Role  Session) | Login; BR-02,  NFR-03, NFR 10 | pages/authent ication  pages/login.h tml | api/auth/lo gin.php | users ,  roles ,  user\_role s | TC-03  (Planne d) |
| FR  04 | Password Recovery  | Recover  Password; BR 03, NFR-03 | pages/authent ication  pages/recover \-  password.html | api/auth/re cover\_passw ord.php | users  | TC-04  (Planne d) |

RightGuide — Traceability & Role-Based Access Matrix Page 1 of 6

| Req ID  | Feature /  Requirement | Use Case & Rules | Frontend  Page | Backend  Endpoint  (PHP) | Database  Table(s) | Test ID &  Status |
| :---- | ----- | :---- | ----- | ----- | ----- | :---- |
| FR-05  | On-Demand Guest  Authenticatio n  ( guestToke n ) | Guest  Authenticatio n; BR-06,  NFR-09 | index.htm  l ,  pages/res  ources  pages/brow se.html | api/auth/  guest\_toke n.php | guest\_ide  ntifiers | TC-05  (Planned) |
| FR-06  | Dynamic  Resource  Browsing  (Languages, Free/Paid) | Browse; BR  04, BR-18,  NFR-01,  NFR-08 | index.htm  l ,  pages/res  ources  pages/brow se.html | api/resou  rces/list. php | resources  ,  learning\_  topics ,  resource\_  categorie  s | TC-06  (Planned) |
| FR-07  | Smart  Resource  Search &  Duplicate  Voting  Prompt | Search  Resource;  BR-05, BR  17, NFR-01 | pages/res  ources  pages/sear ch.html | api/resou  rces/searc h.php | resources  ,  recommend  ations | TC-07  (Planned) |
| FR-08  | Dual-Track  Resource  Recommenda tion (Guest & Creator) | Recommend; BR-06, BR  08, BR-17,  BR-18 | pages/res  ources  pages/reco mmend.htm  l | api/resou  rces/recom mend.php | recommend  ations ,  resources  ,  guest\_ide  ntifiers ,  users | TC-08  (Planned) |
| FR-09  | Community  Voting (1 Vote per User or  guestToke  n ) | Vote; BR-06, BR-07, NFR 05, NFR-09 | pages/res  ources  pages/brow se.html | api/votes  /cast\_vote .php | votes ,  resources  , users ,  guest\_ide  ntifiers | TC-09  (Planned) |
| FR-10  | New  Programming Language &  Topic  Request | Request Title; BR-09, NFR 12 | pages/res  ources  pages/requ est  topic.htm  l | api/resou  rces/reque st\_topic.p hp | topic\_req  uests ,  learning\_  topics ,  users | TC-10  (Planned) |

RightGuide — Traceability & Role-Based Access Matrix Page 2 of 6

| Req ID  | Feature /  Requirement | Use Case & Rules | Frontend  Page | Backend  Endpoint  (PHP) | Database  Table(s) | Test ID &  Status |
| :---- | ----- | :---- | ----- | ----- | ----- | :---- |
| FR-11  | Static Page  Navigation & Public  Announceme nts | View Static  Pages; BR  04, NFR-08,  NFR-14 | pages/sta  tic  pages/abou t.html ,  help.html  ,  contact.h  tml ,  index.htm  l | api/notif  ications/a nnouncemen ts.php | announcem  ents | TC-11  (Planned) |

| Req ID  | Feature /  Requirement | Use Case & Rules | Frontend  Page | Backend  Endpoint  (PHP) | Database  Table(s) | Test ID &  Status |
| :---- | ----- | :---- | ----- | ----- | ----- | :---- |
| FR-12  | Referrals,  Points  Management & 20-Point  Rewards | Refer User,  Manage  Points; BR  10, BR-17,  NFR-09 | pages/con  troller  pages/crea tor  dashboard. html | api/refer  rals/submi t\_referral .php ,  api/promo  tions/poin ts\_status. php | users ,  user\_refe  rrals ,  recommend  ations ,  point\_tra  nsactions , reward\_re  demptions | TC-12  (Planned) |
| FR-13  | Promotion  Submission  (Bank  Transfer or  20+ Points) | Promote; BR 11, BR-16,  BR-18, NFR 15 | pages/con  troller  pages/prom ote.html | api/promo  tions/crea te\_request .php | promotion  \_requests , payment\_e  vidences ,  reward\_re  demptions , resources | TC-13  (Planned) |
| FR-14  | Real-Time  Promotion  Tracking &  Support  Ticketing | Track  Promotion,  Submit  Support  Ticket; BR-11, BR-12, NFR 04 | pages/con  troller  pages/prom otions  status.htm l ,  pages/con  troller  pages/supp ort.html | api/promo  tions/trac k.php ,  api/suppo  rt/create\_ ticket.ph  p | promotion  \_requests , promotion  \_placement s ,  support\_t  ickets ,  promotion  \_complaint s | TC-14  (Planned) |

RightGuide — Traceability & Role-Based Access Matrix Page 3 of 6

| Req ID  | Feature /  Requirement | Use Case & Rules | Frontend  Page | Backend  Endpoint  (PHP) | Database  Table(s) | Test ID &  Status |
| :---- | ----- | :---- | ----- | ----- | ----- | :---- |
| FR-15  | Manual Bank Transfer  Verification & Ticket  Resolution | Verify  Payment &  Tickets; BR  11, BR-12,  BR-16, NFR 15, NFR-16 | pages/con  troller  pages/supp ort  dashboard. html | api/suppo  rt/verify\_ payment.ph p ,  api/suppo  rt/resolve \_ticket.ph p | payment\_e  vidences ,  payment\_v  erificatio ns ,  promotion  \_requests , support\_t  ickets ,  promotion  \_complaint s | TC-15  (Planned) |
| FR-16  | Content  Moderation & Manual  Referral  Approval | Manage  Content; BR 13, BR-16,  BR-17, BR  18, NFR-18 | pages/con  troller  pages/admi n  dashboard. html | api/admin  /moderate\_ resource.p hp ,  api/admin  /approve\_r eferral.ph p | resources  ,  recommend  ations ,  user\_refe  rrals ,  users ,  point\_tra  nsactions | TC-16  (Planned) |

| Req ID  | Feature /  Requirement | Use Case & Rules | Frontend  Page | Backend  Endpoint  (PHP) | Database  Table(s) | Test ID &  Status |
| :---- | ----- | :---- | ----- | ----- | ----- | :---- |
| FR-17  | Duplicate  URL  Grouping &  Combined  Counts | Organize  Recommenda tions; BR-05, BR-13, BR  17, NFR-09,  NFR-18 | pages/con  troller  pages/admi n  dashboard. html | api/admin  /grouped\_r ecommendat ions.php | recommend  ations ,  resources | TC-17  (Planned) |
| FR-18  | Announceme nt & Featured Placement  Management | Announceme nt, Manage  Content; BR 13, NFR-18 | pages/con  troller  pages/admi n  dashboard. html | api/admin  /manage\_an nouncement s.php ,  api/admin  /manage\_pl acements.p hp | announcem  ents ,  promotion  \_placement s ,  resources | TC-18  (Planned) |
| FR-19  | Internal  Dashboard  Notifications | Notify; BR-14, NFR-17,  NFR-18 | pages/con  troller  pages/ (All Role  Dashboards) | api/notif  ications/l ist.php ,  api/notif  ications/m ark\_read.p | notificat  ions ,  users | TC-19  (Planned) |

RightGuide — Traceability & Role-Based Access Matrix Page 4 of 6

| Req ID  | Feature /  Requirement | Use Case & Rules | Frontend  Page | Backend  Endpoint  (PHP) | Database  Table(s) | Test ID &  Status |
| :---- | ----- | :---- | ----- | ----- | ----- | :---- |
| FR-20  | System  Owner  Analytics &  Financial  Reporting | Report; BR  15, NFR-10,  NFR-18 | pages/con  troller  pages/owne r  dashboard. html | api/analy  tics/owner \_report.ph p | promotion  \_requests , users ,  resources  , votes ,  point\_tra  nsactions | TC-20  (Planned) |

4.6.1. Role-Based Access Matrix 

The Role-Based Access Matrix defines exact CRUD (Create, Read, Update, Delete) permissions across all six RightGuide user roles. Public visitors browse freely without logging in and receive an automatic on-demand guestToken strictly when voting or submitting a link. Registered Users/Creators and Promoters register publicly with a username and password, whereas Customer Support Agents, Administrators, and the System Owner access dedicated workspaces via pre configured staff credentials. 

Permission Key: C \= Create (submit or register) • R \= Read (browse or view) • U \= Update (edit, approve, verify, or mark read) • D \= Delete (remove or reject) • − \= No Access (restricted) 

| System Module / Feature  | Guest  User | Registered User /  Creator | Promoter  | Customer Support  Agent | Administr ator | System  Owner |
| :---- | ----- | :---: | ----- | ----- | :---: | :---: |
| Public Browsing & Static Pages (About, Help, Contact) | R  | R  | R  | R  | R  | R |
| Smart Search & Duplicate Lookup | R  | R  | R  | R  | R  | R |
| Community Voting (1 vote per resource) | C, R  (via  guestTo  ken ) | C, R  | C, R  | R  | R  | R |
| Resource  Recommendations  (Websites & YouTube) | C, R  ( guestTo ken , 0 pts) | C, R  (earns points) | C, R  | R  | C, R, U, D  | R |
| New Language / Topic  Requests | −  | C, R  | C, R  | R  | R, U  | R |
| Referrals & Contributor Points (20-pt reward rule) | −  (no point  rewards) | C, R  (earn &  redeem 20+  pts) | R  | R  | R, U  (approve  referrals) | R |

RightGuide — Traceability & Role-Based Access Matrix Page 5 of 6

| System  Module /  Feature | Guest User  | Registered  User /  Creator | Promoter  | Customer  Support  Agent | Administrato r | System  Owner |
| ----- | :---: | :---: | ----- | :---: | :---: | :---: |
| Promotion  Requests & Bank Proof  Upload | −  | C, R  (20+ pts or paid) | C, R  | R  | R  | R |
| Bank  Transfer  Payment  Verification | −  | −  | −  | R, U  (Verify / Reject) | R  | R |
| Support  Tickets &  Complaints | −  | C, R  | C, R  | R, U  (resolve tickets) | R  | R |
| Content  Moderation  & Duplicate Grouping | −  | −  | −  | −  | C, R, U, D  | R |
| Platform  Announcem ents &  Featured  Placements | R  (view public) | R  (view public) | R  (view public) | R  (view public) | C, R, U, D  | R |
| Internal  Dashboard  Notifications | −  | R, U  (mark read) | R, U  (mark read) | R, U  (mark read) | C, R, U  | R, U |
| Platform &  Financial  Analytics  Reports | −  | −  | −  | −  | −  | R  (exclusive  access) |

RightGuide — Traceability & Role-Based Access Matrix Page 6 of 6