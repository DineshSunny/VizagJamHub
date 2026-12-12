# Vizag Jam Hub development workflow

Use the CSCI 695 e-commerce project as a reference for how to build and run a website in GitHub Codespaces. Apply the workflow to Vizag Jam Hub with original screens, event data, and branding.

| Part | Tool used in the class project | How it could apply to Vizag Jam Hub |
| --- | --- | --- |
| Workspace | GitHub Codespaces | Edit the site, run terminal commands, and preview changes through forwarded ports. |
| Frontend | React, TypeScript, Vite, npm | Build an event listing, search, and event details. In the class project, run `npm ci` and `npm run dev` from `frontend/` and preview port 5173. |
| Backend | Java 21, Spring Boot, Maven | Add a REST API when the site needs shared event data. The class project serves it on port 8080. |
| Database | MySQL, Spring Data JPA, Hibernate | Store events and venues and retrieve them through the backend. |
| Local services | Docker Compose | Start the backend and database together with `docker compose up --build -d`. Use `docker compose ps` and `docker compose logs --tail=60 backend` to check startup. |
| Change tracking | Git and GitHub | Make one feature at a time on a branch. Run the project's build and lint commands and preview the change in Codespaces before publishing it. |

## First practice project

1. Build a searchable event listing in React using a few sample Vizag Jam Hub events. Show the date, venue, and ticket price, and link each card to an event details view.
2. Run the site in Codespaces and test search, event details, and an empty search result in the browser.
3. When event data needs to be shared or edited, add a read-only event API and connect the existing UI through a frontend service. Test that the API returns real database records and that the UI handles loading and errors.

During the class setup, MySQL passed its health check, Spring Boot connected to it, and the React storefront displayed products. Opening the backend root returned a 404 because that URL had no handler. The product cards alone did not establish where their data came from.

## Full class project tool inventory

| Tool or technology | Role in the e-commerce project |
| --- | --- |
| GitHub Codespaces and VS Code | Hosted development workspace, editor, terminal, and forwarded browser previews. |
| Git and GitHub | Local history and branches, shared repository, and pull requests. |
| Jira | Team sprint planning, feature assignments, and bug tracking. |
| React and React DOM | Build storefront components and render them in the browser. |
| TypeScript and type definitions | Check frontend data shapes and code at build time. |
| Node.js and npm | Run the frontend tooling and install versions recorded in the lockfile. |
| Vite and its React plugin | Run the frontend development server and create the production bundle. |
| Oxlint | Check frontend code, including React Hooks rules, through `npm run lint`. |
| Java 21 and Eclipse Temurin | Compile the backend with a Java development kit and run it with a Java runtime in Docker. |
| Spring Boot and embedded Tomcat | Start the Java web server and handle HTTP requests on port 8080. |
| REST API | Define the HTTP interface between the frontend and backend when endpoints are implemented. |
| Maven and Maven Wrapper | Resolve Java dependencies, run tests, and package the backend JAR. |
| Spring Data JPA and Hibernate | Provide repository interfaces and map Java entities to database records. Startup initialized JPA and found zero application repositories in the checked backend. |
| MySQL Connector/J and HikariCP | Connect Java to MySQL and manage a pool of reusable database connections. |
| MySQL 8.4 | Store relational data. The class project ran it in a container with a persistent volume. |
| Docker | Build the backend image from its Dockerfile and run it alongside the MySQL image. |
| Docker Compose | Define the services, network, ports, environment settings, health check, and database volume in one configuration. Docker Desktop is listed as an option for running Docker on a personal computer. |
| Railway | Hosting platform named in the project roadmap. Deployment was not verified in the Codespaces run. |
| Claude Code | Possible developer-side coding assistant. The shared session lock file is the only evidence reviewed, so its role in development is unverified. |

For Vizag Jam Hub, the workflow can grow in the same order you practiced. Use Codespaces and Vite to preview the event listing, bring up the API and database with Docker Compose when you need persistent data, and evaluate Railway when you want a hosted preview.
