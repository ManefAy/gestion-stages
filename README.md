# DevTec — Système de Gestion des Stages

Full-stack web application that manages the internships of **DevTec**, a software company: project catalogue, online applications, **automatic selection of interns by score**, real acceptance emails, mentors, and internship agreements (_conventions_).

> Academic project — _Génie Logiciel_ (TP 2026), Licence en Informatique de Gestion, FSEGS (Sfax), 2026/2027. From the UML analysis (requirements, use case and class diagrams) to a secured React + Spring Boot application.

---

## Table of contents

1. [Features by actor](https://claude.ai/chat/91314bbe-972e-4917-b0cc-3090bb622081?artifact=b5470d78-bf1f-494c-a66d-a1ad90a5ba06#features-by-actor)
2. [Business rules](https://claude.ai/chat/91314bbe-972e-4917-b0cc-3090bb622081?artifact=b5470d78-bf1f-494c-a66d-a1ad90a5ba06#business-rules)
3. [Tech stack](https://claude.ai/chat/91314bbe-972e-4917-b0cc-3090bb622081?artifact=b5470d78-bf1f-494c-a66d-a1ad90a5ba06#tech-stack)
4. [Architecture](https://claude.ai/chat/91314bbe-972e-4917-b0cc-3090bb622081?artifact=b5470d78-bf1f-494c-a66d-a1ad90a5ba06#architecture)
5. [Security](https://claude.ai/chat/91314bbe-972e-4917-b0cc-3090bb622081?artifact=b5470d78-bf1f-494c-a66d-a1ad90a5ba06#security)
6. [Getting started](https://claude.ai/chat/91314bbe-972e-4917-b0cc-3090bb622081?artifact=b5470d78-bf1f-494c-a66d-a1ad90a5ba06#getting-started)
7. [Demo accounts and demo data](https://claude.ai/chat/91314bbe-972e-4917-b0cc-3090bb622081?artifact=b5470d78-bf1f-494c-a66d-a1ad90a5ba06#demo-accounts-and-demo-data)
8. [Suggested demo scenario](https://claude.ai/chat/91314bbe-972e-4917-b0cc-3090bb622081?artifact=b5470d78-bf1f-494c-a66d-a1ad90a5ba06#suggested-demo-scenario)
9. [REST API](https://claude.ai/chat/91314bbe-972e-4917-b0cc-3090bb622081?artifact=b5470d78-bf1f-494c-a66d-a1ad90a5ba06#rest-api)
10. [Tests](https://claude.ai/chat/91314bbe-972e-4917-b0cc-3090bb622081?artifact=b5470d78-bf1f-494c-a66d-a1ad90a5ba06#tests)
11. [Project structure](https://claude.ai/chat/91314bbe-972e-4917-b0cc-3090bb622081?artifact=b5470d78-bf1f-494c-a66d-a1ad90a5ba06#project-structure)
12. [From the UML analysis to the code](https://claude.ai/chat/91314bbe-972e-4917-b0cc-3090bb622081?artifact=b5470d78-bf1f-494c-a66d-a1ad90a5ba06#from-the-uml-analysis-to-the-code)
13. [Troubleshooting](https://claude.ai/chat/91314bbe-972e-4917-b0cc-3090bb622081?artifact=b5470d78-bf1f-494c-a66d-a1ad90a5ba06#troubleshooting)
14. [Limits and possible improvements](https://claude.ai/chat/91314bbe-972e-4917-b0cc-3090bb622081?artifact=b5470d78-bf1f-494c-a66d-a1ad90a5ba06#limits-and-possible-improvements)
15. [Author](https://claude.ai/chat/91314bbe-972e-4917-b0cc-3090bb622081?artifact=b5470d78-bf1f-494c-a66d-a1ad90a5ba06#author)

---

## Features by actor

Each actor of the use case diagram has its own pages (React) and its own API prefix (Spring Boot).

|Actor|Use cases|What the user can do|
|---|---|---|
|**Candidat** _(no account)_|Soumettre candidature|Browse the public catalogue (filters by level and skill), see the places of each project, apply before the deadline|
|**Service RH**|Gérer stagiaires|See the applications **ranked by score** with the calculation explained, **launch the automatic selection** after the deadline, send the **real acceptance emails**|
||Gérer mentors|Manage the mentors' personal information; a mentor who still supervises projects can't be deleted|
||Gérer conventions|Generate the conventions (number `NN-M-YYYY`), tick the 3 signatures, print them, cancel an unsigned one|
|**Mentor**|Gérer projets|Create and edit **his own** projects: dates, objectives, levels, weighted skills, tasks, **number of places** and **minimum score**. Tasks and skills come from **shared lists**, and new ones can be created|
|**Administrateur**|Gérer comptes|Create, edit, disable and delete the RH and mentor accounts, including linking an account to a mentor added by the RH|
|_Everyone with an account_|S'authentifier|Login with a JWT token; each role only sees, and can only call, its own use cases|

---

## Business rules

### Score of an application (`/score`, derived attribute)

```
If the candidate's level is not accepted by the project → score = 0
Otherwise: score = (sum of the weights of the required skills the candidate has)
                 / (sum of the weights of all the required skills) × 100
```

_Example:_ project with Mobile (3) + UI/UX (2) + API REST (1) = 6 points. A candidate with Mobile + UI/UX gets 5 / 6 = **83 %**. The score is **never stored**: it's calculated on every read, so it's always up to date when a mentor changes a weight.

### Automatic selection (done by the system, not the RH)

The RH only **launches** it, after the application deadline. For **each project**:

1. Rank the applications: **score** (highest first) → **earliest application** (date and time) → id.
2. Go down the ranking: a candidate is **accepted** if his level is accepted, his **score ≥ the project's minimum score**, and **places** are still free. Otherwise he's **refused**.

A place can stay **empty** if nobody reaches the minimum score. The result is **final**: the selection runs once, and statuses can't be changed by hand.

### Other rules

|Rule|Origin|
|---|---|
|Applications are refused after the deadline (`estOuverte()`)|Case study|
|At least one skill per application and per project, weights between 1 and 5|Multiplicity `1..*`, association class `CompetenceProjet`|
|A project can't start in the past; its end date must be after its start date|Business consistency|
|A mentor only manages **his own** projects|Role-based access|
|A mentor who supervises projects can't be deleted|Multiplicity `Mentor 1 — 0..* ProjetStage`|
|A project that already received applications can't be deleted|Multiplicity `Candidature 0..* — 1 ProjetStage`|
|One convention per accepted application, numbered `NN-M-YYYY` (sequential per session)|`Candidature 1 — 0..1 ConventionStage`, case study|
|A fully signed convention (3/3) can't be cancelled|Case study|
|An account belongs to exactly one RH agent **or** one mentor; its holder never changes|`{XOR, totalité}`|
|Unique logins; a disabled account can't log in|Security|

Every rule is checked by the **backend**, even when React already checks it: the frontend is a convenience, the backend is the law.

---

## Tech stack

|Layer|Technologies|
|---|---|
|**Frontend**|React (Vite), React Router, Lucide icons, plain CSS with design tokens|
|**Backend**|Java 17+, Spring Boot 4, Spring Web, Spring Data JPA (Hibernate), Bean Validation, Spring Security (OAuth2 Resource Server, JWT), Spring Mail, Lombok|
|**Database**|MySQL 8|
|**Emails**|Gmail SMTP (App Password)|
|**Tests**|JUnit 5, Spring Boot Test, Postman|
|**Tools**|Eclipse / STS, VS Code, MySQL Workbench, Git & GitHub|

---

## Architecture

```mermaid
flowchart LR
    U[Browser] --> R["React (Vite)<br/>port 5173"]
    R -- "HTTP / JSON<br/>Authorization: Bearer JWT" --> S["Spring Boot API<br/>port 8080"]
    S -- "JPA / Hibernate" --> D[("MySQL<br/>devtec_stages")]
    S -- "SMTP 587 (STARTTLS)" --> G["Gmail"]
```

The backend follows a **layered architecture**:

```
controller  → receives the HTTP request, validates the DTO (@Valid), returns a DTO
service     → business rules (score, selection, numbering, {XOR}...), @Transactional
repository  → Spring Data JPA (queries derived from method names)
entity      → JPA entities = the class diagram
dto         → JSON shapes sent to / received from React (no password ever leaves the server)
config      → security, CORS, session, demo data
exception   → business exceptions + a global handler (uniform JSON errors)
```

---

## Security

|Mechanism|Detail|
|---|---|
|**Passwords**|Hashed with **BCrypt** (one-way, salted, slow on purpose)|
|**Authentication**|`POST /api/auth/login` returns a **JWT** signed with HMAC-SHA256, valid 8 hours|
|**Authorization**|Rules per URL prefix = per actor: `/api/admin/**` → ADMIN, `/api/rh/**` → RH, `/api/mentor/**` → MENTOR, `/api/public/**` → everyone|
|**Identity**|The mentor's id is read from the **signed token**, never from the URL or the browser|
|**Errors**|`401` not authenticated / invalid or expired token, `403` wrong role, uniform JSON body|
|**CORS**|Only `http://localhost:5173` is allowed|
|**Secrets**|MySQL password, JWT key and Gmail App Password live in `application-local.properties`, **ignored by Git**|
|**Emails**|Names are HTML-escaped in the emails; a **test redirection** sends every email to the developer's address during development|

---

## Getting started

### Prerequisites

- **Java 17** or newer (`java -version`)
- **Node.js 20** or newer (`node -v`)
- **MySQL 8** running locally (MySQL Workbench recommended)
- A **Gmail** account with 2-Step Verification, to send the emails (optional: everything else works without it)

### 1. Clone the repository

```bash
git clone https://github.com/ManefAy/gestion-stages.git
cd gestion-stages
```

### 2. Create the database

In MySQL Workbench:

```sql
CREATE DATABASE devtec_stages;
```

The tables are created automatically at startup (`ddl-auto=update`), and the demo data is inserted when the database is empty.

### 3. Configure the backend secrets

Copy the template and fill it in:

```
backend/src/main/resources/application-local.properties.example
        → backend/src/main/resources/application-local.properties
```

```properties
# MySQL
spring.datasource.password=YOUR_MYSQL_PASSWORD

# JWT signing key: 32 random bytes in Base64 (see below)
app.jwt.secret=YOUR_BASE64_KEY

# Gmail (sending account + App Password, 16 characters without spaces)
spring.mail.username=your.address@gmail.com
spring.mail.password=your16charapppwd

# Development: every email goes to this address instead of the real candidate
app.mail.redirection-test=your.address@gmail.com
```

**Generate the JWT key** (PowerShell):

```powershell
$octets = New-Object byte[] 32
[System.Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($octets)
[Convert]::ToBase64String($octets)
```

**Gmail App Password:** https://myaccount.google.com/apppasswords → create one named _DevTec Stages_.

> ⚠️ `application-local.properties` is in `.gitignore`. Never commit it.

### 4. Set the application session

In `backend/src/main/resources/application.properties`:

```properties
stages.session.mois=1
stages.session.annee=2027
# Format YYYY-MM-DD, nothing else (no spaces, no quotes)
stages.session.date-limite=2027-01-15
```

- Deadline **in the future** → candidates can apply.
- Deadline **in the past** → the RH can launch the automatic selection.

### 5. Run the backend

From Eclipse / STS: **Run As → Spring Boot App** on `BackendApplication`, or from a terminal:

```bash
cd backend
./mvnw spring-boot:run        # Windows: mvnw.cmd spring-boot:run
```

Check: http://localhost:8080/api/ping → `{"status":"ok","application":"DevTec Stages"}`

### 6. Run the frontend

```bash
cd frontend
npm install
npm run dev
```

The file `frontend/.env` contains the API address:

```env
VITE_API_URL=http://localhost:8080/api
```

Open **http://localhost:5173**.

---

## Demo accounts and demo data

|Role|Login|Password|Note|
|---|---|---|---|
|Administrateur|`admin`|`admin123`|Manages the accounts|
|Service RH|`a.trabelsi`|`rh123`|Applications, mentors, conventions|
|Service RH|`n.belhaj`|`rh456`|**Disabled** account (login refused)|
|Mentor|`a.karray`|`mentor123`|Ahmed Karray, 2 projects|
|Mentor|`m.jlassi`|`mentor456`|Mariem Jlassi|
|Mentor|`y.ghorbel`|`mentor789`|Youssef Ghorbel|

The demo data (4 projects, 13 shared tasks, 9 applications **all pending**) is designed so that **one selection shows every rule**:

|Project (places / minimum)|Candidate|Score|Result|
|---|---|---|---|
|Application mobile (2 / 50 %)|Sirine Ben Salah|100|✅ Accepted|
||Nadia Gargouri|83|✅ Accepted — same score as Rania, **applied earlier**|
||Rania Chaabane|83|❌ Tie-break: no place left|
||Salma Hammami|0|❌ Level not accepted|
|Tableau de bord analytique (1 / 60 %)|Mohamed Ali Fakhfakh|100|✅ Accepted|
||Omar Bouzid|43|❌ Below the minimum score|
|Plateforme de gestion des tickets (2 / 70 %)|Wassim Elloumi|83|✅ Accepted|
||Ines Zouari|67|❌ Below 70 %, **even though a place stays free**|
|Refonte du portail client (1 / 50 %)|Aziz Sellami|100|✅ Accepted|

**Reset the demo data** (stop the backend first):

```sql
DROP DATABASE devtec_stages;
CREATE DATABASE devtec_stages;
```

Then restart the backend: the data is inserted again.

---

## Suggested demo scenario

1. **Candidat** (deadline in the future): open `/catalogue`, apply to a project, and see the refusal of a level the project doesn't accept.
2. Set the deadline **in the past** and restart the backend (don't reset the database).
3. **Service RH**: see the ranking and the score explanation, **launch the selection**, read the result per project and the reason for each refusal.
4. **Send the acceptance emails** and open Gmail: the emails arrive (redirected to the developer's address).
5. **Generate the conventions** (`01-1-2027` …), tick the signatures, print one.
6. **Mentor**: change the places or a weight of a project, create a new skill or task (it becomes available to everyone).
7. **Administrateur**: create an account, then log in with it.
8. **Security**: with Postman, call an RH URL without a token (`401`) or with a mentor token (`403`); change the role in the browser's localStorage, and the server still refuses.

---

## REST API

|Method|URL|Role|Description|
|---|---|---|---|
|`POST`|`/api/auth/login`|public|Login → `{ token, login, nom, role, mentorId }`|
|`GET`|`/api/auth/moi`|any|Who am I (from the token)|
|`GET`|`/api/public/session`|public|Deadline and whether applications are open|
|`GET`|`/api/public/projets` · `/projets/{id}`|public|Catalogue|
|`GET`|`/api/public/niveaux` · `/competences`|public|Reference lists|
|`POST`|`/api/public/candidatures`|public|Submit an application (`201`)|
|`GET`|`/api/rh/candidatures`|RH|Applications ranked, with score details|
|`POST`|`/api/rh/candidatures/selection`|RH|Launch the automatic selection|
|`POST`|`/api/rh/candidatures/emails-acceptation`|RH|Send the acceptance emails → `{ envoyes, echecs }`|
|`GET`|`/api/rh/conventions` · `/a-generer`|RH|Conventions, number still to generate|
|`POST`|`/api/rh/conventions/generer`|RH|Generate the missing conventions|
|`PATCH`|`/api/rh/conventions/{id}/signatures/{DIRECTEUR\|MENTOR\|STAGIAIRE}`|RH|Tick / untick a signature|
|`DELETE`|`/api/rh/conventions/{id}`|RH|Cancel an unsigned convention (`204`)|
|`GET` `POST` `PUT` `DELETE`|`/api/rh/mentors[/{id}]`|RH|Manage the mentors|
|`GET` `POST` `PUT` `DELETE`|`/api/admin/comptes[/{id}]`|ADMIN|Manage the accounts|
|`GET`|`/api/admin/comptes/mentors-sans-compte`|ADMIN|Mentors waiting for an account|
|`GET` `POST` `PUT` `DELETE`|`/api/mentor/projets[/{id}]`|MENTOR|Manage **his own** projects|
|`GET`|`/api/mentor/taches`|MENTOR|Shared list of tasks|

Every error returns the same JSON shape:

```json
{ "date": "…", "status": 400, "erreur": "Bad Request",
  "message": "Ce projet n'accepte pas le niveau Mastère.", "champs": {} }
```

---

## Tests

```bash
cd backend
./mvnw test        # Windows: mvnw.cmd test   (MySQL must be running)
```

|Test class|Type|What it checks|
|---|---|---|
|`ScoreCalculatorTest`|Unit (no Spring, no database)|The `/score` formula: 83 %, 100 %, level not accepted → 0|
|`RegleMetierServicesTest`|Integration (`@SpringBootTest` + rollback)|A mentor with projects can't be deleted; duplicate login refused; a new skill/task is created only once and shared|
|`SelectionServiceTest`|Integration, deadline forced in the past|Places, minimum score, tie-break by date; a second selection is refused|
|`SelectionAvantDateLimiteTest`|Integration, deadline forced in the future|The selection is refused before the deadline|

Integration tests are annotated `@Transactional`: every change is **rolled back**, so the demo data stays intact. Run them on fresh demo data (before launching a selection by hand).

---

## Project structure

```
gestion-stages/
├── backend/                          Spring Boot API
│   ├── pom.xml
│   └── src/
│       ├── main/java/tn/devtec/stages/
│       │   ├── config/               SecurityConfig, CorsConfig, SessionStage, DataInitializer
│       │   ├── controller/           One controller per use case / actor
│       │   ├── dto/                  Request / response records
│       │   ├── entity/               JPA entities (class diagram)
│       │   ├── exception/            Business exceptions + GestionnaireErreurs
│       │   ├── repository/           Spring Data JPA repositories
│       │   └── service/              Business rules (score, selection, emails, ...)
│       ├── main/resources/
│       │   ├── application.properties
│       │   └── application-local.properties.example
│       └── test/java/tn/devtec/stages/service/
├── frontend/                         React application (Vite)
│   ├── .env
│   └── src/
│       ├── api/                      API client (token, errors) + one file per actor
│       ├── components/               Button, Badge, Field, ConfirmDialog, ProjectCard, ...
│       ├── context/                  AuthProvider (logged-in user + token)
│       ├── data/                     Display helpers (dates, roles, convention text)
│       ├── hooks/                    useAuth, useChargement, useFormulaire
│       ├── layouts/                  AppLayout (sidebar per role)
│       └── pages/                    One page per use case
└── README.md
```

---

## From the UML analysis to the code

|UML|Implementation|
|---|---|
|Actors of the use case diagram|One API prefix + one React menu per actor, enforced by Spring Security|
|«include» _s'authentifier_|Every `/api/admin`, `/api/rh`, `/api/mentor` URL requires a valid JWT|
|`{XOR, totalité}` Compte – AgentRH / Mentor|Unique foreign keys + checks in `CompteService`|
|Association class `CompetenceProjet (poids)`|An entity with two `@ManyToOne` and a `UNIQUE(projet_id, competence_id)` constraint|
|Derived attribute `/score`|Calculated by `ScoreCalculator`, never stored|
|`«enumeration» StatutCandidature`|Java enum stored as text (`EnumType.STRING`)|
|Unique convention number `NN-M-YYYY`|Business identifier with a `UNIQUE` constraint, generated by `ConventionService`|

**Changes made for the new requirements** (to keep the diagrams consistent):

- `ProjetStage` gets `nombrePlaces` and `scoreMinimum` (set by the mentor).
- `Tâche` is no longer a composition of `ProjetStage`: it's a **shared** class (like `Compétence`), linked through `projet_tache(projet_id, tache_id, ordre)`.
- `Candidature.dateCandidature` stores the **time** too, to break ties fairly.
- Use cases: the RH **launches the selection**, the **System** decides, and an **email service** is a secondary actor.

---

## Troubleshooting

|Problem|Cause → fix|
|---|---|
|"Erreur interne du serveur." on the RH pages|Usually `stages.session.date-limite` isn't exactly `YYYY-MM-DD`. Check the STS console for the real error|
|`Could not resolve placeholder 'app.jwt.secret'`|`application-local.properties` is missing or incomplete (step 3)|
|`Illegal base64 character`|The JWT key was pasted with spaces or quotes|
|`No bean of type JavaMailSender`|`spring.mail.host` missing, or the file wasn't saved (Eclipse: save `.properties` files as **UTF-8**)|
|`AuthenticationFailedException 535-5.7.8`|Wrong Gmail App Password, spaces left in it, or the normal Gmail password used|
|`NoClassDefFoundError` after adding a dependency|Stop the app, **Maven → Update Project**, then launch again (a DevTools restart is not enough)|
|CORS error in the browser|Backend not restarted, or React not on port 5173|
|Login works but every page returns 401|Old session in the browser: log out or clear localStorage|

---

## Limits and possible improvements

- The JWT is stored in `localStorage` → an **httpOnly cookie** and a **refresh token** would be safer.
- No pagination on the lists; some lists make one query per item (**N+1**) → `JOIN FETCH` or aggregated queries.
- **Optimistic locking** (`@Version`) to handle two users editing the same record at the same time.
- Database migrations with **Flyway** instead of `ddl-auto=update`.
- Check the configuration at startup (**fail fast**), e.g. the deadline format.
- Sessions of internships managed in the database instead of the configuration file.
- Reassign a mentor's projects before deleting him; CV upload for candidates.
- Frontend tests (Vitest) and deployment with **Docker Compose** (MySQL + backend + frontend).

---

## Author

**Mohamed Manef Ayouni** — Licence en Informatique de Gestion, FSEGS (Sfax) GitHub: [@ManefAy](https://github.com/ManefAy)