# **Product Requirements Document (PRD)**

## **1. Overview**

The objective is to containerize this application into `Docker` containers.

---

## **2. Objectives**

- Enable users to run this application on `Docker`
- Enable users to run this application locally with `Docker Compose`

---

## **3. Tech Stack**

- Read `Section #3` in `instrucitons/PRD.md` to understand the tech stack of the application

---

## **4. Implementation Plan**

### **Step 1: Create a Dockerfile for the Next.js Application**

**Objective:** Define the build process for the Next.js frontend and Node.js backend.

**Tasks:**

- Create a `Dockerfile` in the root directory of the project.
- Use a multi-stage build to optimize the image size:
  - **Build Stage:** Install dependencies, build the Next.js application.
  - **Production Stage:** Copy the build output and necessary files, install only production dependencies, and set up the `start` command.
- Expose port `3000` (or the port Next.js runs on).
- Set environment variables for Next.js build (e.g., `NODE_ENV=production`).

**Implementation Details:**

- Use `node:18-alpine` or a similar lightweight Node.js image as the base.
- Ensure `npm ci` is used for consistent dependency installation.
- Copy `.env.local` or provide a mechanism for environment variables at runtime.

### **Step 2: Create a `docker-compose.yml` File**

**Objective:** Orchestrate the Next.js application and any future services (e.g., database) for local development.

**Tasks:**

- Create a `docker-compose.yml` file in the root directory.
- Define a service for the Next.js application:
  - Build context pointing to the application's root.
  - Port mapping (e.g., `3000:3000`).
  - Volume mounting for local development (optional, for hot-reloading).
  - Environment variables (e.g., `TWITTER_API_KEY`, `BLUESKY_USERNAME`, etc.).
- (Future) Define services for other components like Azure SQL Emulator or a local database if needed.

**Implementation Details:**

- Use `build: .` to refer to the Dockerfile in the current directory.
- Map necessary ports to access the application from the host machine.
- Consider using `.env` file for `docker-compose` to manage sensitive environment variables.

### **Step 3: Update `README.md` with Docker Instructions**

**Objective:** Provide clear instructions for users to run the application using Docker and Docker Compose.

**Tasks:**

- Add a new section in `README.md` titled "Running with Docker".
- Include instructions for building the Docker image.
- Provide commands to run the application using `docker run`.
- Provide commands to run the application using `docker compose up`.
- Explain how to configure environment variables when running with Docker.
- Mention any prerequisites for Docker (e.g., Docker Desktop installed).

**Implementation Details:**

- Clearly state the commands: `docker build -t all-socials .`, `docker run -p 3000:3000 all-socials`, `docker compose up --build`.
- Explain how to pass environment variables (e.g., using `-e` flag for `docker run` or `.env` file for `docker compose`).

### **Step 4: Test the Docker Setup**

**Objective:** Verify that the application runs correctly within Docker containers.

**Tasks:**

- Build the Docker image.
- Run the application using `docker run` and `docker compose up`.
- Access the application in a web browser (e.g., `http://localhost:3000`).
- Test core functionalities (rich text editor, character count, posting to platforms).
- Verify that environment variables are correctly picked up inside the container.

**Implementation Details:**

- Ensure all necessary dependencies are installed within the Docker image.
- Check container logs for any errors during startup or operation.
- Confirm that API calls to social media platforms work as expected from within the container.