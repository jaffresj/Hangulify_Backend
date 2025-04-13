# Educational Platform - Backend

## Tech Stack
- **Language:** Java (Spring Boot)
- **Database:** MySQL / MariaDB
- **Authentication:** Spring Security with JWT
- **API:** RESTful
- **Notifications:** Built-in system for students and teachers

## Project Structure
```
src/
 ├── config/
 ├── controller/
 ├── logs/
 ├── middlewares/
 ├── models/
 ├── routes/
 ├── scripts/
 ├── templateMails/
 ├── uploads/
 └── utils/
```

## Authentication
- JWT-based session management
- Roles: `etudiant`, `admin`, `superAdmin`, `professeur`
