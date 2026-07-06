# Home Asset Management

Dockerized home asset management app with React, Express, MySQL, JWT login, image uploads, and disk cleanup for replaced or deleted product images.

## Services

- Frontend: React + Vite + Tailwind CSS on `http://localhost:5173`
- Backend: Express API on `http://localhost:4000`
- Database: MySQL 8.0 on `localhost:3306`

## Login

- Username / Email: `admin`
- Password: `12345678`

## Run

```bash
docker compose up --build
```

The backend stores uploaded images in the Docker volume `uploads_data` and serves them from `/uploads`.

## API

- `POST /api/auth/login`
- `GET /api/assets`
- `GET /api/assets/summary`
- `GET /api/assets/:id`
- `POST /api/assets` with `multipart/form-data`
- `PUT /api/assets/:id` with `multipart/form-data`
- `DELETE /api/assets/:id`
