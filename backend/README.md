# NMS Backend

Network Management System Backend built with Node.js, Express, Prisma, and MySQL.

## Features

- 🔐 **Authentication & Authorization**: JWT-based auth with role-based access control
- 🗄️ **Database**: MySQL with Prisma ORM
- 🔒 **Security**: Helmet, CORS, input validation with Zod
- 📝 **Logging**: Request logging and error handling
- 🚀 **TypeScript**: Full TypeScript support with strict mode

## Quick Start

### Prerequisites

- Node.js (v18 or higher)
- MySQL (v8.0 or higher)
- npm or yarn

### Installation

1. **Install dependencies**
   ```bash
   npm install
   ```

2. **Environment Setup**
   ```bash
   cp .env.example .env
   ```
   
   Update `.env` with your configuration:
   ```env
   DATABASE_URL="mysql://username:password@localhost:3306/nms_db"
   JWT_SECRET="your-super-secret-jwt-key-change-this-in-production"
   PORT=4000
   NODE_ENV="development"
   ALLOWED_ORIGINS="http://localhost:3000,http://localhost:5173"
   ```

3. **Database Setup**
   ```bash
   # Generate Prisma client
   npm run prisma:generate
   
   # Run database migrations
   npm run prisma:migrate
   ```

4. **Start Development Server**
   ```bash
   npm run dev
   ```

The server will be running at `http://localhost:4000`

### Production Setup

1. **Build the application**
   ```bash
   npm run build
   ```

2. **Deploy database migrations**
   ```bash
   npm run prisma:deploy
   ```

3. **Start the server**
   ```bash
   npm start
   ```

## API Endpoints

### Authentication

- `POST /api/auth/register` - Register a new user
- `POST /api/auth/login` - Login user
- `GET /api/auth/me` - Get current user (Protected)

### Health Check

- `GET /api/health` - Server health status
- `GET /` - API information

## API Usage Examples

### Register User
```bash
curl -X POST http://localhost:4000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "name": "John Doe",
    "email": "john@example.com",
    "password": "password123"
  }'
```

### Login
```bash
curl -X POST http://localhost:4000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "john@example.com",
    "password": "password123"
  }'
```

### Get Current User
```bash
curl -X GET http://localhost:4000/api/auth/me \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

## Database Schema

The application uses the following main entities:

- **User**: System users with role-based access
- **Node**: Network nodes to monitor
- **Log**: Node status logs and events
- **Settings**: Application configuration
- **SnmpMetric**: SNMP monitoring data

## Scripts

- `npm run dev` - Start development server with hot reload
- `npm run build` - Build for production
- `npm start` - Start production server
- `npm run prisma:generate` - Generate Prisma client
- `npm run prisma:migrate` - Run database migrations
- `npm run prisma:studio` - Open Prisma Studio

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `DATABASE_URL` | MySQL connection string | Required |
| `JWT_SECRET` | JWT signing secret | Required |
| `PORT` | Server port | 4000 |
| `NODE_ENV` | Environment mode | development |
| `ALLOWED_ORIGINS` | CORS allowed origins | http://localhost:3000 |
| `JWT_EXPIRES_IN` | JWT token expiration | 7d |

## Architecture

```
src/
├── config/          # Configuration files
├── controllers/     # Request handlers
├── middleware/      # Custom middleware
├── routes/          # API routes
├── services/        # Business logic
├── utils/           # Utility functions
├── jobs/            # Background jobs
├── app.ts           # Express application
└── server.ts        # Server entry point
```

## Security Features

- **JWT Authentication**: Secure token-based authentication
- **Password Hashing**: bcryptjs with salt rounds
- **Input Validation**: Zod schema validation
- **CORS Protection**: Configurable origin restrictions
- **Helmet**: Security headers
- **Rate Limiting**: API rate limiting (configurable)

## Error Handling

The application includes comprehensive error handling:

- Validation errors (400)
- Authentication errors (401)
- Authorization errors (403)
- Not found errors (404)
- Conflict errors (409)
- Server errors (500)

## Development

### Adding New Routes

1. Create controller in `src/controllers/`
2. Create service in `src/services/`
3. Add route in `src/routes/`
4. Update `src/routes/index.ts`

### Database Changes

1. Update `prisma/schema.prisma`
2. Run `npm run prisma:migrate`
3. Run `npm run prisma:generate`

## Testing

Currently, the backend is ready for integration. You can test the endpoints using:

- Postman
- curl
- Your frontend application
- Prisma Studio for database inspection

## Next Steps

This completes Part 1 of the NMS backend. You now have:

✅ Complete project structure
✅ Authentication system with JWT
✅ Database setup with Prisma
✅ Error handling and validation
✅ Security middleware
✅ Development environment ready

You can now:
1. Run `npm install` to install dependencies
2. Set up your `.env` file
3. Run database migrations
4. Start the development server
5. Test the authentication endpoints

The backend is ready for Part 2 where you'll add node management, monitoring, and SNMP functionality.
